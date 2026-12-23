package expo.modules.novarefmedia

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.io.File
import java.security.KeyStore
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey

internal object Nrv2KeyProvider {
  private const val KEY_ALIAS_V2 = "nova_ref_evidence_aes_gcm_v2"

  fun getOrCreate(context: Context): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val existing = store.getKey(KEY_ALIAS_V2, null)
    if (existing is SecretKey) return existing
    val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    generator.init(KeyGenParameterSpec.Builder(KEY_ALIAS_V2,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT)
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .setRandomizedEncryptionRequired(true)
      .build())
    return generator.generateKey()
  }

  fun resolveAsset(context: Context, assetId: String): Pair<File, Nrv2ChunkedFile.MetadataHeader> {
    require(assetId.matches(Regex("[a-f0-9-]{36}"))) { "Invalid evidence identifier" }
    val directory = File(context.filesDir, "nova-ref-evidence-v1")
    val manifestFile = File(directory, "manifest.json")
    require(manifestFile.isFile) { "Evidence manifest is unavailable" }
    val manifest = org.json.JSONArray(manifestFile.readText(Charsets.UTF_8))
    var metadata: org.json.JSONObject? = null
    for (index in 0 until manifest.length()) {
      val candidate = manifest.getJSONObject(index)
      if (candidate.optString("id") == assetId) {
        metadata = candidate
        break
      }
    }
    val item = metadata ?: throw IllegalArgumentException("Evidence asset was not found")
    require(item.optInt("formatVersion", 1) == 2) { "Only NRV v2 assets support encrypted playback" }
    require(item.optString("fileName") == "$assetId.nrv2") { "Invalid encrypted evidence file reference" }
    val file = File(directory, "$assetId.nrv2")
    val header = Nrv2ChunkedFile.readHeader(file)
    require(header.plaintextBytes == item.getLong("sizeBytes") &&
      header.chunkSize == item.getInt("chunkSize") &&
      header.chunkCount == item.getInt("chunkCount")) { "Encrypted evidence metadata does not match its manifest" }
    return file to header
  }
}
