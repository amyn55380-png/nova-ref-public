package expo.modules.novarefmedia

import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.io.RandomAccessFile
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.security.MessageDigest
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * NRV v2 authenticated chunk container.
 *
 * Each independently authenticated record is: 12-byte nonce || ciphertext || 16-byte GCM tag.
 * No plaintext is written to disk. Callers must wipe returned plaintext arrays after use.
 */
internal object Nrv2ChunkedFile {
  private const val MAGIC = 0x4E525632 // "NRV2"
  private const val VERSION = 2
  const val DEFAULT_CHUNK_SIZE = 1024 * 1024
  private const val NONCE_BYTES = 12
  private const val TAG_BYTES = 16
  private const val HEADER_BYTES = 4 + 1 + 4 + 8 + 4
  private const val MAX_ASSET_BYTES = 2L * 1024L * 1024L * 1024L
  private const val MIN_CHUNK_SIZE = 64 * 1024
  private const val MAX_CHUNK_SIZE = 4 * 1024 * 1024

  data class Metadata(
    val assetId: String,
    val plaintextBytes: Long,
    val chunkSize: Int,
    val chunkCount: Int,
    val sha256: String
  )

  private data class Header(val chunkSize: Int, val plaintextBytes: Long, val chunkCount: Int)

  fun encrypt(
    source: InputStream,
    destination: File,
    assetId: String,
    key: SecretKey,
    chunkSize: Int = DEFAULT_CHUNK_SIZE
  ): Metadata {
    require(chunkSize in MIN_CHUNK_SIZE..MAX_CHUNK_SIZE) { "Unsupported NRV v2 chunk size" }
    val uuid = UUID.fromString(assetId)
    val staging = File(destination.parentFile, destination.name + ".part")
    require(!destination.exists() && !staging.exists()) { "NRV v2 destination already exists" }
    val digest = MessageDigest.getInstance("SHA-256")
    var total = 0L
    var count = 0
    try {
      BufferedInputStream(source).use { input ->
        BufferedOutputStream(FileOutputStream(staging)).use { output ->
          // Reserve the fixed-size header; rewrite it after the total length is known.
          output.write(ByteArray(HEADER_BYTES))
          val plain = ByteArray(chunkSize)
          while (true) {
            val used = readChunk(input, plain)
            if (used == 0) break
            total += used
            require(total <= MAX_ASSET_BYTES) { "Video exceeds the 2 GiB local limit" }
            digest.update(plain, 0, used)
            val cipher = Cipher.getInstance("AES/GCM/NoPadding")
            // Let Android Keystore generate the nonce; explicit caller-supplied IVs are forbidden
            // by the key's randomized-encryption policy.
            cipher.init(Cipher.ENCRYPT_MODE, key)
            val nonce = cipher.iv
            require(nonce != null && nonce.size == NONCE_BYTES) { "Android Keystore returned an invalid GCM nonce" }
            cipher.updateAAD(aad(uuid, count, used, total = -1L, chunkSize = chunkSize))
            // Total size is not yet known while streaming. Authenticate immutable per-record
            // metadata only; the completed header is authenticated by the manifest SHA check.
            val encrypted = cipher.doFinal(plain, 0, used)
            output.write(nonce)
            output.write(encrypted)
            nonce.fill(0)
            encrypted.fill(0)
            plain.fill(0)
            count++
          }
          require(total > 0L) { "Empty files are not valid video evidence" }
          output.flush()
        }
      }
      RandomAccessFile(staging, "rw").use { file ->
        file.seek(0)
        file.writeInt(MAGIC)
        file.writeByte(VERSION)
        file.writeInt(chunkSize)
        file.writeLong(total)
        file.writeInt(count)
        file.fd.sync()
      }
      if (!staging.renameTo(destination)) throw IllegalStateException("Could not atomically finalize NRV v2 evidence")
      return Metadata(assetId, total, chunkSize, count, digest.digest().toHex())
    } catch (error: Exception) {
      staging.delete()
      destination.delete()
      throw error
    }
  }

  fun readHeader(file: File): MetadataHeader {
    require(file.isFile && file.length() >= HEADER_BYTES) { "NRV v2 file is missing or truncated" }
    RandomAccessFile(file, "r").use { input ->
      require(input.readInt() == MAGIC) { "Invalid NRV v2 magic" }
      require(input.readUnsignedByte() == VERSION) { "Unsupported NRV container version" }
      val chunkSize = input.readInt()
      val total = input.readLong()
      val count = input.readInt()
      require(chunkSize in MIN_CHUNK_SIZE..MAX_CHUNK_SIZE) { "Invalid NRV v2 chunk size" }
      require(total in 1..MAX_ASSET_BYTES) { "Invalid NRV v2 plaintext length" }
      val expectedCount = ((total + chunkSize - 1) / chunkSize).toInt()
      require(count == expectedCount && count > 0) { "Invalid NRV v2 chunk count" }
      val expectedLength = HEADER_BYTES.toLong() + total + count.toLong() * (NONCE_BYTES + TAG_BYTES)
      require(file.length() == expectedLength) { "NRV v2 file length does not match its authenticated layout" }
      return MetadataHeader(total, chunkSize, count)
    }
  }

  data class MetadataHeader(val plaintextBytes: Long, val chunkSize: Int, val chunkCount: Int)

  /** Returns one fully authenticated chunk. The caller owns and must wipe the returned array. */
  fun decryptChunk(file: File, assetId: String, key: SecretKey, chunkIndex: Int): ByteArray {
    val header = readHeader(file)
    require(chunkIndex in 0 until header.chunkCount) { "NRV v2 chunk index out of range" }
    val uuid = UUID.fromString(assetId)
    val plainLength = minOf(header.chunkSize.toLong(), header.plaintextBytes - chunkIndex.toLong() * header.chunkSize).toInt()
    val recordLength = NONCE_BYTES + plainLength + TAG_BYTES
    val offset = HEADER_BYTES.toLong() + chunkIndex.toLong() * (header.chunkSize + NONCE_BYTES + TAG_BYTES)
    val record = ByteArray(recordLength)
    RandomAccessFile(file, "r").use { input ->
      input.seek(offset)
      input.readFully(record)
    }
    val nonce = record.copyOfRange(0, NONCE_BYTES)
    val encrypted = record.copyOfRange(NONCE_BYTES, record.size)
    try {
      val cipher = Cipher.getInstance("AES/GCM/NoPadding")
      cipher.init(Cipher.DECRYPT_MODE, key, GCMParameterSpec(128, nonce))
      cipher.updateAAD(aad(uuid, chunkIndex, plainLength, total = -1L, chunkSize = header.chunkSize))
      return cipher.doFinal(encrypted) // No plaintext is returned until this chunk's tag verifies.
    } finally {
      nonce.fill(0)
      encrypted.fill(0)
      record.fill(0)
    }
  }

  fun verify(file: File, assetId: String, key: SecretKey, expectedSha256: String): Metadata {
    val header = readHeader(file)
    val digest = MessageDigest.getInstance("SHA-256")
    var bytes = 0L
    for (index in 0 until header.chunkCount) {
      val plain = decryptChunk(file, assetId, key, index)
      try {
        digest.update(plain)
        bytes += plain.size
      } finally {
        plain.fill(0)
      }
    }
    val actual = digest.digest().toHex()
    require(bytes == header.plaintextBytes && MessageDigest.isEqual(
      actual.toByteArray(Charsets.US_ASCII), expectedSha256.toByteArray(Charsets.US_ASCII)
    )) { "NRV v2 integrity verification failed" }
    return Metadata(assetId, bytes, header.chunkSize, header.chunkCount, actual)
  }

  private fun readChunk(input: InputStream, buffer: ByteArray): Int {
    var used = 0
    while (used < buffer.size) {
      val count = input.read(buffer, used, buffer.size - used)
      if (count < 0) break
      if (count == 0) continue
      used += count
    }
    return used
  }

  private fun aad(uuid: UUID, index: Int, plaintextLength: Int, total: Long, chunkSize: Int): ByteArray =
    ByteBuffer.allocate(1 + 16 + 4 + 4 + 8 + 4).order(ByteOrder.BIG_ENDIAN)
      .put(VERSION.toByte())
      .putLong(uuid.mostSignificantBits)
      .putLong(uuid.leastSignificantBits)
      .putInt(index)
      .putInt(plaintextLength)
      .putLong(total)
      .putInt(chunkSize)
      .array()

  private fun ByteArray.toHex(): String = joinToString("") { "%02x".format(it) }
}
