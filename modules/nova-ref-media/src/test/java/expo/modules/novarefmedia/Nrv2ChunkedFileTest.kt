package expo.modules.novarefmedia

import java.io.ByteArrayInputStream
import java.io.File
import java.nio.file.Files
import java.security.MessageDigest
import javax.crypto.spec.SecretKeySpec
import org.junit.Assert.*
import org.junit.Test

class Nrv2ChunkedFileTest {
  private val key = SecretKeySpec(ByteArray(32) { (it + 1).toByte() }, "AES")
  private val assetId = "123e4567-e89b-12d3-a456-426614174000"

  private fun digest(bytes: ByteArray): String =
    MessageDigest.getInstance("SHA-256").digest(bytes).joinToString("") { "%02x".format(it) }

  private fun tempFile(): File = Files.createTempDirectory("nrv2-test").toFile().resolve("evidence.nrv")

  @Test fun roundTripsMultipleChunksAndSupportsRandomAccess() {
    val original = ByteArray(Nrv2ChunkedFile.DEFAULT_CHUNK_SIZE * 2 + 731) { (it % 251).toByte() }
    val file = tempFile()
    val meta = Nrv2ChunkedFile.encrypt(ByteArrayInputStream(original), file, assetId, key)
    assertEquals(original.size.toLong(), meta.plaintextBytes)
    assertEquals(3, meta.chunkCount)
    assertEquals(digest(original), meta.sha256)
    val first = Nrv2ChunkedFile.decryptChunk(file, assetId, key, 0)
    val middle = Nrv2ChunkedFile.decryptChunk(file, assetId, key, 1)
    val last = Nrv2ChunkedFile.decryptChunk(file, assetId, key, 2)
    try {
      assertArrayEquals(original.copyOfRange(0, first.size), first)
      assertArrayEquals(original.copyOfRange(first.size, first.size + middle.size), middle)
      assertArrayEquals(original.copyOfRange(first.size + middle.size, original.size), last)
      assertEquals(digest(original), Nrv2ChunkedFile.verify(file, assetId, key, digest(original)).sha256)
    } finally {
      first.fill(0); middle.fill(0); last.fill(0); file.delete()
    }
  }

  @Test fun tamperedChunkIsNeverReturnedAsPlaintext() {
    val original = ByteArray(200_000) { 0x5A.toByte() }
    val file = tempFile()
    Nrv2ChunkedFile.encrypt(ByteArrayInputStream(original), file, assetId, key, 64 * 1024)
    java.io.RandomAccessFile(file, "rw").use { raf ->
      raf.seek(21L + 12L + 10L)
      val value = raf.readByte()
      raf.seek(21L + 12L + 10L)
      raf.writeByte(value.toInt() xor 0x01)
    }
    try {
      Nrv2ChunkedFile.decryptChunk(file, assetId, key, 0)
      fail("Tampered GCM record must fail authentication")
    } catch (_: javax.crypto.AEADBadTagException) {
      // Expected: doFinal rejects the record before returning plaintext.
    } finally {
      file.delete()
    }
  }

  @Test fun rejectsTruncatedAndInvalidContainer() {
    val file = tempFile()
    file.writeBytes(byteArrayOf(0x4E, 0x52, 0x56))
    try {
      Nrv2ChunkedFile.readHeader(file)
      fail("Truncated header must be rejected")
    } catch (_: IllegalArgumentException) {
      // Expected.
    } finally {
      file.delete()
    }
  }

  @Test fun rejectsWrongAssetIdentity() {
    val original = ByteArray(90_000) { it.toByte() }
    val file = tempFile()
    Nrv2ChunkedFile.encrypt(ByteArrayInputStream(original), file, assetId, key, 64 * 1024)
    try {
      Nrv2ChunkedFile.decryptChunk(file, "123e4567-e89b-12d3-a456-426614174001", key, 0)
      fail("Asset identity is part of authenticated associated data")
    } catch (_: javax.crypto.AEADBadTagException) {
      // Expected.
    } finally {
      file.delete()
    }
  }
}
