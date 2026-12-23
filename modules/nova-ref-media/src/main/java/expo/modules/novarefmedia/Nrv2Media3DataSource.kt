package expo.modules.novarefmedia

import android.net.Uri
import androidx.media3.common.C
import androidx.media3.datasource.DataSource
import androidx.media3.datasource.DataSpec
import androidx.media3.datasource.TransferListener
import java.io.EOFException
import java.io.IOException
import java.util.Collections
import javax.crypto.SecretKey

/**
 * Random-access Media3 source for NRV v2 assets.
 *
 * Only a single authenticated chunk is held in memory. A chunk is returned to Media3
 * only after AES-GCM doFinal() verifies its authentication tag. No plaintext disk cache.
 */
internal class Nrv2Media3DataSource(
  private val file: java.io.File,
  private val assetId: String,
  private val key: SecretKey
) : DataSource {
  private var uri: Uri? = null
  private var position = 0L
  private var bytesRemaining = C.LENGTH_UNSET.toLong()
  private var metadata: Nrv2ChunkedFile.MetadataHeader? = null
  private var cachedChunkIndex = -1
  private var cachedChunk: ByteArray? = null
  private var opened = false

  override fun addTransferListener(transferListener: TransferListener) {
    // The source is local and does not expose transfer statistics containing evidence data.
  }

  @Throws(IOException::class)
  override fun open(dataSpec: DataSpec): Long {
    check(!opened) { "NRV2 DataSource is already open" }
    val header = try {
      Nrv2ChunkedFile.readHeader(file)
    } catch (error: Exception) {
      throw IOException("Encrypted evidence header is invalid", error)
    }
    if (dataSpec.position < 0 || dataSpec.position > header.plaintextBytes) {
      throw EOFException("Requested evidence position is outside the asset")
    }
    if (dataSpec.position == header.plaintextBytes && dataSpec.length != 0L) {
      throw EOFException("Requested evidence position is at end of asset")
    }
    uri = dataSpec.uri
    position = dataSpec.position
    metadata = header
    bytesRemaining = if (dataSpec.length == C.LENGTH_UNSET.toLong()) {
      header.plaintextBytes - position
    } else {
      minOf(dataSpec.length, header.plaintextBytes - position)
    }
    opened = true
    return bytesRemaining
  }

  @Throws(IOException::class)
  override fun read(buffer: ByteArray, offset: Int, length: Int): Int {
    require(offset >= 0 && length >= 0 && offset + length <= buffer.size) { "Invalid read buffer range" }
    if (!opened) throw IOException("NRV2 DataSource is not open")
    if (length == 0) return 0
    if (bytesRemaining == 0L) return C.RESULT_END_OF_INPUT

    val header = metadata ?: throw IOException("NRV2 metadata is unavailable")
    val chunkIndex = (position / header.chunkSize).toInt()
    val chunkOffset = (position % header.chunkSize).toInt()
    val chunk = try {
      getAuthenticatedChunk(chunkIndex)
    } catch (error: Exception) {
      throw IOException("Encrypted evidence chunk authentication failed", error)
    }
    if (chunkOffset >= chunk.size) throw EOFException("Encrypted evidence chunk is truncated")
    val count = minOf(length, chunk.size - chunkOffset, bytesRemaining.coerceAtMost(Int.MAX_VALUE.toLong()).toInt())
    if (count <= 0) return C.RESULT_END_OF_INPUT
    System.arraycopy(chunk, chunkOffset, buffer, offset, count)
    position += count
    bytesRemaining -= count
    return count
  }

  private fun getAuthenticatedChunk(index: Int): ByteArray {
    if (cachedChunkIndex == index && cachedChunk != null) return cachedChunk!!
    cachedChunk?.fill(0)
    cachedChunk = Nrv2ChunkedFile.decryptChunk(file, assetId, key, index)
    cachedChunkIndex = index
    return cachedChunk!!
  }

  override fun getUri(): Uri? = uri

  override fun getResponseHeaders(): Map<String, List<String>> = Collections.emptyMap()

  @Throws(IOException::class)
  override fun close() {
    cachedChunk?.fill(0)
    cachedChunk = null
    cachedChunkIndex = -1
    metadata = null
    uri = null
    position = 0L
    bytesRemaining = C.LENGTH_UNSET.toLong()
    opened = false
  }
}
