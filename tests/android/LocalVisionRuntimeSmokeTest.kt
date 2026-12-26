package com.novaref.vision

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.SystemClock
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.objectdetector.ObjectDetector
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Runtime smoke test for the exact model asset packaged into the generated Android app.
 * Uses only an in-memory synthetic bitmap; it never opens user media or performs network I/O.
 * An empty detection list is valid: this test checks runtime/model execution, not model accuracy.
 */
@RunWith(AndroidJUnit4::class)
class LocalVisionRuntimeSmokeTest {
  @Test
  fun packagedModelExecutesOnSyntheticBitmap() {
    val context = InstrumentationRegistry.getInstrumentation().targetContext
    context.assets.open("efficientdet_lite0_int8.tflite").use { asset ->
      assertTrue("Packaged model asset must be non-empty", asset.read() >= 0)
    }

    val detector = ObjectDetector.createFromOptions(
      context,
      ObjectDetector.ObjectDetectorOptions.builder()
        .setBaseOptions(
          BaseOptions.builder()
            .setModelAssetPath("efficientdet_lite0_int8.tflite")
            .build()
        )
        .setScoreThreshold(0.35f)
        .setMaxResults(30)
        .build()
    )

    val bitmap = Bitmap.createBitmap(320, 320, Bitmap.Config.ARGB_8888)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    Canvas(bitmap).apply {
      drawColor(Color.rgb(34, 92, 54))
      paint.color = Color.WHITE
      drawRect(35f, 35f, 285f, 285f, paint)
      paint.color = Color.rgb(25, 65, 180)
      drawRect(100f, 70f, 220f, 270f, paint)
      paint.color = Color.rgb(230, 180, 25)
      drawCircle(160f, 45f, 18f, paint)
    }
    val image = BitmapImageBuilder(bitmap).build()
    try {
      val startedAt = SystemClock.elapsedRealtime()
      val result = detector.detect(image)
      val elapsedMs = SystemClock.elapsedRealtime() - startedAt
      assertNotNull("MediaPipe must return a result object", result)
      assertTrue("Inference duration must be non-negative", elapsedMs >= 0L)
      // Detection count and labels are intentionally not asserted: synthetic shapes
      // are not a labeled accuracy benchmark and may legitimately produce no detections.
    } finally {
      image.close()
      bitmap.recycle()
      detector.close()
    }
  }
}
