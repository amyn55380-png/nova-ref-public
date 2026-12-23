package expo.modules.novarefmedia

import android.content.Context
import android.net.Uri
import androidx.media3.common.MediaItem
import androidx.media3.common.util.UnstableApi
import androidx.media3.datasource.DataSource
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.exoplayer.source.ProgressiveMediaSource
import androidx.media3.ui.PlayerView
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView

@UnstableApi
internal class NovaRefEncryptedVideoView(
  context: Context,
  appContext: AppContext
) : ExpoView(context, appContext) {
  private val videoView = PlayerView(context)
  private var player: ExoPlayer? = null
  private var loadedAssetId: String? = null

  init {
    videoView.useController = true
    videoView.keepScreenOn = true
    addView(videoView, android.widget.FrameLayout.LayoutParams(android.widget.FrameLayout.LayoutParams.MATCH_PARENT, android.widget.FrameLayout.LayoutParams.MATCH_PARENT))
  }

  fun setAssetId(assetId: String?) {
    if (assetId.isNullOrBlank()) {
      releasePlayer()
      return
    }
    if (loadedAssetId == assetId && player != null) return
    releasePlayer()
    try {
      val (file, _) = Nrv2KeyProvider.resolveAsset(context, assetId)
      val key = Nrv2KeyProvider.getOrCreate(context)
      val dataSourceFactory = DataSource.Factory {
        Nrv2Media3DataSource(file, assetId, key)
      }
      val mediaSource = ProgressiveMediaSource.Factory(dataSourceFactory)
        .createMediaSource(MediaItem.fromUri(Uri.parse("nrv2://$assetId")))
      val nextPlayer = ExoPlayer.Builder(context).build()
      player = nextPlayer
      loadedAssetId = assetId
      videoView.player = nextPlayer
      nextPlayer.setMediaSource(mediaSource)
      nextPlayer.prepare()
      nextPlayer.playWhenReady = false
    } catch (error: Exception) {
      releasePlayer()
      throw IllegalStateException("Could not open authenticated encrypted evidence", error)
    }
  }

  private fun releasePlayer() {
    videoView.player = null
    player?.release()
    player = null
    loadedAssetId = null
  }

  override fun onDetachedFromWindow() {
    releasePlayer()
    super.onDetachedFromWindow()
  }
}
