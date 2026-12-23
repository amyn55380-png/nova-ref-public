package expo.modules.novarefmedia

import android.net.Uri
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileOutputStream
import java.security.KeyStore
import java.security.MessageDigest
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.CipherOutputStream
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.Mac

/** App-private encrypted evidence vault. Source URIs are never persisted or logged. */
class NovaRefMediaModule : Module() {
  companion object {
    private const val KEY_ALIAS = "nova_ref_evidence_aes_gcm_v1"
    private const val KEY_ALIAS_V2 = "nova_ref_evidence_aes_gcm_v2"
    private const val VAULT_DIR = "nova-ref-evidence-v1"
    private const val MANIFEST = "manifest.json"
    private const val LEDGER_FILE = "evidence-ledger.json"
    private const val LEDGER_KEY_ALIAS = "nova_ref_evidence_ledger_hmac_v1"
    private const val NONCE_BYTES = 12
    private const val MAX_ASSET_BYTES = 2L * 1024L * 1024L * 1024L
    private const val BUFFER_SIZE = 64 * 1024
  }

  override fun definition() = ModuleDefinition {
    Name("NovaRefMedia")
    View(NovaRefEncryptedVideoView::class) {
      Name("NovaRefEncryptedVideoView")
      Prop("assetId") { view: NovaRefEncryptedVideoView, assetId: String? ->
        view.setAssetId(assetId)
      }
    }
    AsyncFunction("importVideo") { sourceUri: String, caseId: String -> importVideo(sourceUri, caseId) }
    AsyncFunction("listAssets") { caseId: String -> listAssets(caseId) }
    AsyncFunction("deleteAsset") { assetId: String -> deleteAsset(assetId) }
    AsyncFunction("verifyAsset") { assetId: String -> verifyAsset(assetId) }
    AsyncFunction("createCase") { caseId: String, title: String, incidentType: String, createdAt: Double -> createCase(caseId, title, incidentType, createdAt.toLong()) }
    AsyncFunction("appendLedgerEvent") { caseId: String, eventType: String, payloadJson: String -> appendLedgerEvent(caseId, eventType, payloadJson) }
    AsyncFunction("listCases") { listCases() }
    AsyncFunction("listLedgerEvents") { caseId: String -> listLedgerEvents(caseId) }
    AsyncFunction("verifyLedger") { verifyLedger() }
    AsyncFunction("getVaultStatus") {
      mapOf("storage" to "app-private", "encryption" to "AES-256-GCM",
        "keyProtection" to "Android Keystore", "networkTransfer" to "never", "ready" to true)
    }
  }

  private fun context() = appContext.reactContext
    ?: throw IllegalStateException("Android application context unavailable")

  private fun vaultDir(): File {
    val dir = File(context().filesDir, VAULT_DIR)
    if (!dir.exists() && !dir.mkdirs()) throw IllegalStateException("Could not create private evidence directory")
    return dir
  }


  /**
   * Append-only case event ledger. Each event is HMAC-authenticated with a
   * non-exportable Android Keystore key and linked to the previous event hash.
   * This detects edits/reordering/deletion inside the current ledger file.
   * It is not a hardware monotonic counter and cannot prove that an attacker
   * did not restore an older whole-file backup.
   */
  private fun ledgerFile() = File(vaultDir(), LEDGER_FILE)

  private fun getOrCreateLedgerKey(): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val existing = store.getKey(LEDGER_KEY_ALIAS, null)
    if (existing is SecretKey) return existing
    if (ledgerFile().exists() && ledgerFile().length() > 2L) {
      throw IllegalStateException("Ledger key is unavailable; refusing to replace it or append unverifiable history")
    }
    val generator = KeyGenerator.getInstance("HmacSHA256", "AndroidKeyStore")
    generator.init(KeyGenParameterSpec.Builder(LEDGER_KEY_ALIAS,
      KeyProperties.PURPOSE_SIGN or KeyProperties.PURPOSE_VERIFY)
      .setDigests(KeyProperties.DIGEST_SHA256)
      .build())
    return generator.generateKey()
  }

  private fun readLedger(): org.json.JSONArray {
    val file = ledgerFile()
    if (!file.exists()) return org.json.JSONArray()
    if (file.length() > 16L * 1024L * 1024L) throw IllegalStateException("Evidence ledger exceeds the safe read limit")
    return try { org.json.JSONArray(file.readText(Charsets.UTF_8)) }
    catch (_: Exception) { throw IllegalStateException("Evidence ledger is damaged; refusing unsafe recovery") }
  }

  private fun writeLedgerAtomically(ledger: org.json.JSONArray) {
    val serialized = ledger.toString().toByteArray(Charsets.UTF_8)
    require(serialized.size <= 16L * 1024L * 1024L) { "Evidence ledger exceeds the safe write limit" }
    val temp = File(vaultDir(), "$LEDGER_FILE.tmp")
    FileOutputStream(temp).use { stream ->
      stream.write(serialized)
      stream.fd.sync()
    }
    if (!temp.renameTo(ledgerFile())) {
      temp.delete()
      throw IllegalStateException("Could not atomically commit evidence ledger")
    }
  }

  private fun ledgerMac(key: SecretKey, message: String): String {
    val mac = Mac.getInstance("HmacSHA256")
    mac.init(key)
    return mac.doFinal(message.toByteArray(Charsets.UTF_8)).joinToString("") { "%02x".format(it) }
  }

  private fun ledgerSha256(message: String): String =
    MessageDigest.getInstance("SHA-256").digest(message.toByteArray(Charsets.UTF_8))
      .joinToString("") { "%02x".format(it) }

  private fun signingField(value: String): String = "${value.toByteArray(Charsets.UTF_8).size}:$value"

  private fun eventSigningPayload(sequence: Long, caseId: String, eventType: String,
    timestamp: Long, payload: String, previousHash: String): String =
    listOf(sequence.toString(), caseId, eventType, timestamp.toString(), payload, previousHash)
      .joinToString("") { signingField(it) }

  private fun verifyLedgerInternal(ledger: org.json.JSONArray, key: SecretKey): Map<String, Any> {
    var previousHash = "0".repeat(64)
    for (i in 0 until ledger.length()) {
      val event = ledger.getJSONObject(i)
      val sequence = event.optLong("sequence", -1L)
      val caseId = event.optString("caseId")
      val eventType = event.optString("eventType")
      val timestamp = event.optLong("timestamp", -1L)
      val payload = event.optString("payloadJson")
      val recordedPrevious = event.optString("previousHash")
      val signingPayload = eventSigningPayload(sequence, caseId, eventType, timestamp, payload, previousHash)
      val expectedHash = ledgerSha256(signingPayload)
      val expectedMac = ledgerMac(key, signingPayload)
      if (sequence != i.toLong() || caseId.isBlank() || eventType.isBlank() ||
        timestamp < 0L || recordedPrevious != previousHash ||
        !MessageDigest.isEqual(expectedHash.toByteArray(Charsets.US_ASCII),
          event.optString("eventHash").toByteArray(Charsets.US_ASCII)) ||
        !MessageDigest.isEqual(expectedMac.toByteArray(Charsets.US_ASCII),
          event.optString("hmac").toByteArray(Charsets.US_ASCII))) {
        throw IllegalStateException("Evidence ledger integrity check failed at event $i")
      }
      try { org.json.JSONObject(payload) }
      catch (_: Exception) { throw IllegalStateException("Evidence ledger payload is invalid at event $i") }
      previousHash = expectedHash
    }
    return mapOf("verified" to true, "eventCount" to ledger.length(), "headHash" to previousHash)
  }

  private fun verifyLedger(): Map<String, Any> {
    val ledger = readLedger()
    if (ledger.length() == 0) return mapOf("verified" to true, "eventCount" to 0, "headHash" to "0".repeat(64))
    return verifyLedgerInternal(ledger, getOrCreateLedgerKey())
  }

  @Synchronized
  private fun appendLedgerEvent(caseId: String, eventType: String, payloadJson: String): Map<String, Any> {
    require(caseId.isNotBlank() && caseId.length <= 128) { "Invalid case identifier" }
    require(eventType.matches(Regex("[A-Z][A-Z0-9_]{1,63}"))) { "Invalid ledger event type" }
    require(payloadJson.length <= 262144) { "Ledger event payload is too large" }
    val ledger = readLedger()
    require(ledger.length() < 10000) { "Local evidence ledger reached its safe event limit" }
    require(ledgerFile().length() <= 16L * 1024L * 1024L) { "Local evidence ledger reached its safe storage limit" }
    val payload = org.json.JSONObject(payloadJson).toString()
    val key = getOrCreateLedgerKey()
    verifyLedgerInternal(ledger, key)
    var caseExists = false
    for (i in 0 until ledger.length()) {
      if (ledger.getJSONObject(i).optString("caseId") == caseId &&
        ledger.getJSONObject(i).optString("eventType") == "CASE_CREATED") caseExists = true
    }
    require(caseExists || eventType == "CASE_CREATED") { "Case must be created before appending evidence events" }
    if (eventType == "CASE_CREATED") {
      require(!caseExists) { "Case identifier already exists" }
    }
    val sequence = ledger.length().toLong()
    val timestamp = System.currentTimeMillis()
    val previousHash = if (sequence == 0L) "0".repeat(64) else ledger.getJSONObject(ledger.length() - 1).getString("eventHash")
    val signingPayload = eventSigningPayload(sequence, caseId, eventType, timestamp, payload, previousHash)
    val eventHash = ledgerSha256(signingPayload)
    val event = org.json.JSONObject()
      .put("sequence", sequence).put("caseId", caseId).put("eventType", eventType)
      .put("timestamp", timestamp).put("payloadJson", payload)
      .put("previousHash", previousHash).put("eventHash", eventHash)
      .put("hmac", ledgerMac(key, signingPayload))
    ledger.put(event)
    writeLedgerAtomically(ledger)
    return mapOf("sequence" to sequence, "eventHash" to eventHash, "timestamp" to timestamp)
  }

  @Synchronized
  private fun createCase(caseId: String, title: String, incidentType: String, createdAt: Long): Map<String, Any> {
    require(title.isNotBlank() && title.length <= 240) { "Invalid case title" }
    require(createdAt >= 0L) { "Invalid case creation timestamp" }
    require(incidentType in setOf("penalty", "handball", "offside", "red_card", "foul", "goal_review", "var", "misconduct", "other")) {
      "Unsupported incident type"
    }
    val result = appendLedgerEvent(caseId, "CASE_CREATED",
      org.json.JSONObject().put("title", title.trim()).put("incidentType", incidentType)
        .put("createdAt", createdAt).put("privacyMode", "local_only").toString())
    return mapOf("caseId" to caseId, "title" to title.trim(), "incidentType" to incidentType,
      "createdAt" to createdAt, "ledgerSequence" to result["sequence"]!!)
  }

  private fun listCases(): List<Map<String, Any>> {
    val ledger = readLedger()
    if (ledger.length() == 0) return emptyList()
    verifyLedgerInternal(ledger, getOrCreateLedgerKey())
    val cases = linkedMapOf<String, MutableMap<String, Any>>()
    for (i in 0 until ledger.length()) {
      val event = ledger.getJSONObject(i)
      val caseId = event.getString("caseId")
      val type = event.getString("eventType")
      val payload = org.json.JSONObject(event.getString("payloadJson"))
      val item = cases.getOrPut(caseId) { mutableMapOf("caseId" to caseId, "eventCount" to 0) }
      item["eventCount"] = (item["eventCount"] as Int) + 1
      if (type == "CASE_CREATED") {
        item["title"] = payload.optString("title")
        item["incidentType"] = payload.optString("incidentType")
        item["createdAt"] = payload.optLong("createdAt")
        item["privacyMode"] = "local_only"
      }
      item["updatedAt"] = event.optLong("timestamp")
      item["lastEventType"] = type
    }
    return cases.values.toList()
  }

  private fun listLedgerEvents(caseId: String): List<Map<String, Any>> {
    require(caseId.isNotBlank()) { "Invalid case identifier" }
    val ledger = readLedger()
    if (ledger.length() == 0) return emptyList()
    verifyLedgerInternal(ledger, getOrCreateLedgerKey())
    val output = mutableListOf<Map<String, Any>>()
    for (i in 0 until ledger.length()) {
      val event = ledger.getJSONObject(i)
      if (event.optString("caseId") != caseId) continue
      output.add(mapOf("sequence" to event.getLong("sequence"), "caseId" to caseId,
        "eventType" to event.getString("eventType"), "timestamp" to event.getLong("timestamp"),
        "payloadJson" to event.getString("payloadJson"), "eventHash" to event.getString("eventHash"),
        "previousHash" to event.getString("previousHash")))
    }
    return output
  }

  private fun getOrCreateKey(): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val existing = store.getKey(KEY_ALIAS, null)
    if (existing is SecretKey) return existing
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    generator.init(KeyGenParameterSpec.Builder(KEY_ALIAS,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .setRandomizedEncryptionRequired(true)
      .build())
    return generator.generateKey()
  }

  private fun getOrCreateV2Key(): SecretKey = Nrv2KeyProvider.getOrCreate(context())

  private fun readManifest(): org.json.JSONArray {
    val file = File(vaultDir(), MANIFEST)
    if (!file.exists()) return org.json.JSONArray()
    return try { org.json.JSONArray(file.readText(Charsets.UTF_8)) }
    catch (_: Exception) { throw IllegalStateException("Evidence manifest is damaged; refusing unsafe recovery") }
  }

  private fun writeManifestAtomically(manifest: org.json.JSONArray) {
    val dir = vaultDir()
    val temp = File(dir, "$MANIFEST.tmp")
    val target = File(dir, MANIFEST)
    FileOutputStream(temp).use { stream ->
      stream.write(manifest.toString().toByteArray(Charsets.UTF_8))
      stream.fd.sync()
    }
    // On Android/Linux rename replaces the existing target atomically on the same filesystem.
    if (!temp.renameTo(target)) { temp.delete(); throw IllegalStateException("Could not atomically commit evidence manifest") }
  }

  private fun importVideo(sourceUri: String, caseId: String): Map<String, Any> {
    require(caseId.isNotBlank() && caseId.length <= 128) { "Invalid case identifier" }
    val uri = Uri.parse(sourceUri)
    require(uri.scheme == "content" || uri.scheme == "file") { "Only local Android URIs are accepted" }
    val resolver = context().contentResolver
    val mime = resolver.getType(uri) ?: throw IllegalArgumentException("Video MIME type could not be verified")
    require(mime.startsWith("video/")) { "Selected evidence is not a video" }
    val input = resolver.openInputStream(uri) ?: throw IllegalArgumentException("Video cannot be opened locally")
    val id = UUID.randomUUID().toString()
    val finalFile = File(vaultDir(), "$id.nrv2")
    try {
      val metadata = Nrv2ChunkedFile.encrypt(input, finalFile, id, getOrCreateV2Key())
      val manifest = readManifest()
      manifest.put(org.json.JSONObject()
        .put("id", id).put("caseId", caseId).put("fileName", finalFile.name)
        .put("mimeType", mime).put("sizeBytes", metadata.plaintextBytes).put("sha256", metadata.sha256)
        .put("encrypted", true).put("encryption", "AES-256-GCM-CHUNKED")
        .put("formatVersion", 2).put("chunkSize", metadata.chunkSize)
        .put("chunkCount", metadata.chunkCount).put("keyAlias", KEY_ALIAS_V2)
        .put("importedAt", System.currentTimeMillis()))
      writeManifestAtomically(manifest)
      return mapOf("id" to id, "caseId" to caseId, "mimeType" to mime,
        "sizeBytes" to metadata.plaintextBytes, "sha256" to metadata.sha256,
        "encryptedAtRest" to true, "storedLocally" to true)
    } catch (error: Exception) {
      finalFile.delete()
      throw error
    }
  }

  private fun listAssets(caseId: String): List<Map<String, Any>> {
    val manifest = readManifest()
    val output = mutableListOf<Map<String, Any>>()
    for (i in 0 until manifest.length()) {
      val item = manifest.getJSONObject(i)
      if (caseId.isNotBlank() && item.optString("caseId") != caseId) continue
      val file = File(vaultDir(), item.getString("fileName"))
      if (!file.isFile || file.length() <= NONCE_BYTES) continue
      output.add(mapOf("id" to item.getString("id"), "caseId" to item.getString("caseId"),
        "mimeType" to item.getString("mimeType"), "sizeBytes" to item.getLong("sizeBytes"),
        "sha256" to item.getString("sha256"), "encryptedAtRest" to item.getBoolean("encrypted"),
        "importedAt" to item.getLong("importedAt")))
    }
    return output
  }

  /** Decrypts only in memory, verifies the GCM tag and source SHA-256, and never writes plaintext. */
  private fun verifyAsset(assetId: String): Map<String, Any> {
    require(assetId.matches(Regex("[a-f0-9-]{36}"))) { "Invalid evidence identifier" }
    val manifest = readManifest()
    var item: org.json.JSONObject? = null
    for (i in 0 until manifest.length()) {
      val candidate = manifest.getJSONObject(i)
      if (candidate.optString("id") == assetId) { item = candidate; break }
    }
    val metadata = item ?: throw IllegalArgumentException("Evidence asset was not found")
    if (metadata.optInt("formatVersion", 1) == 2) {
      val expectedV2FileName = "$assetId.nrv2"
      require(metadata.optString("fileName") == expectedV2FileName) { "Invalid NRV v2 evidence file reference" }
      val encryptedV2File = File(vaultDir(), expectedV2FileName)
      val verified = Nrv2ChunkedFile.verify(encryptedV2File, assetId, getOrCreateV2Key(), metadata.getString("sha256"))
      require(verified.plaintextBytes == metadata.getLong("sizeBytes")) { "NRV v2 manifest size mismatch" }
      require(verified.chunkSize == metadata.getInt("chunkSize") && verified.chunkCount == metadata.getInt("chunkCount")) {
        "NRV v2 manifest layout mismatch"
      }
      return mapOf("assetId" to assetId, "verified" to true,
        "verifiedBytes" to verified.plaintextBytes, "sha256" to verified.sha256, "integrity" to "valid")
    }

    val expectedFileName = "$assetId.nrv"
    require(metadata.optString("fileName") == expectedFileName) { "Invalid evidence file reference" }
    val encryptedFile = File(vaultDir(), expectedFileName)
    require(encryptedFile.isFile && encryptedFile.length() > NONCE_BYTES) { "Encrypted evidence file is missing or truncated" }

    val digest = MessageDigest.getInstance("SHA-256")
    var verifiedBytes = 0L
    encryptedFile.inputStream().buffered().use { input ->
      val nonce = ByteArray(NONCE_BYTES)
      var nonceOffset = 0
      while (nonceOffset < nonce.size) {
        val count = input.read(nonce, nonceOffset, nonce.size - nonceOffset)
        if (count < 0) throw IllegalStateException("Encrypted evidence nonce is truncated")
        nonceOffset += count
      }
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.DECRYPT_MODE, getOrCreateKey(), javax.crypto.spec.GCMParameterSpec(128, nonce))
      // Process ciphertext incrementally, but call doFinal explicitly so a bad GCM tag
      // cannot be mistaken for a clean end-of-stream by a stream wrapper.
      val buffer = ByteArray(BUFFER_SIZE)
      while (true) {
        val count = input.read(buffer)
        if (count < 0) break
        val plaintext = cipher.update(buffer, 0, count)
        if (plaintext != null && plaintext.isNotEmpty()) {
          digest.update(plaintext)
          verifiedBytes += plaintext.size
          plaintext.fill(0)
        }
      }
      val finalPlaintext = cipher.doFinal() // Authenticates the GCM tag; throws on tampering.
      if (finalPlaintext.isNotEmpty()) {
        digest.update(finalPlaintext)
        verifiedBytes += finalPlaintext.size
        finalPlaintext.fill(0)
      }
    }
    val actualSha = digest.digest().joinToString("") { "%02x".format(it) }
    val expectedSha = metadata.getString("sha256")
    val expectedSize = metadata.getLong("sizeBytes")
    val valid = verifiedBytes == expectedSize && MessageDigest.isEqual(
      actualSha.toByteArray(Charsets.US_ASCII),
      expectedSha.toByteArray(Charsets.US_ASCII)
    )
    return mapOf("assetId" to assetId, "verified" to valid,
      "verifiedBytes" to verifiedBytes, "sha256" to actualSha,
      "integrity" to if (valid) "valid" else "mismatch")
  }

  private fun deleteAsset(assetId: String): Boolean {
    require(assetId.matches(Regex("[a-f0-9-]{36}"))) { "Invalid evidence identifier" }
    val manifest = readManifest()
    val kept = org.json.JSONArray()
    var found = false
    for (i in 0 until manifest.length()) {
      val item = manifest.getJSONObject(i)
      if (item.optString("id") == assetId) {
        found = true
        val name = item.getString("fileName")
        val expectedName = if (item.optInt("formatVersion", 1) == 2) "$assetId.nrv2" else "$assetId.nrv"
        require(name == expectedName) { "Invalid evidence file reference" }
        val file = File(vaultDir(), name)
        if (file.exists() && !file.delete()) throw IllegalStateException("Could not delete encrypted evidence")
      } else kept.put(item)
    }
    if (found) writeManifestAtomically(kept)
    return found
  }
}
