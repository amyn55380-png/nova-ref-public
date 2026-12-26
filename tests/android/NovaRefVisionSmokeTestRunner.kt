package com.novaref.vision

import android.app.Application
import android.content.Context
import androidx.test.runner.AndroidJUnitRunner

/**
 * Keeps the instrumentation process independent from NOVA REF's React Native
 * Application startup. The smoke test exercises the packaged MediaPipe model only.
 */
class NovaRefVisionSmokeTestRunner : AndroidJUnitRunner() {
  override fun newApplication(
    cl: ClassLoader,
    className: String,
    context: Context
  ): Application = super.newApplication(cl, Application::class.java.name, context)
}
