# NOVA REF Android Vision Module

This local Expo module runs MediaPipe Tasks Vision ObjectDetector on Android. It loads the pinned EfficientDet-Lite0 INT8 model from the APK assets and analyzes saved local frame URIs only.

## Model

- Artifact: `efficientdet_lite0_int8.tflite`
- Source: https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/int8/1/efficientdet_lite0.tflite (Google-hosted artifact; model card: https://huggingface.co/litert-community/MediaPipe-ObjectDetector-EfficientDet-Lite0)
- License declared by model publisher: Apache-2.0
- SHA-256: `0720bf247bd76e6594ea28fa9c6f7c5242be774818997dbbeffc4da460c723bb`
- Input: 320×320 RGB
- Labels: COCO generic object classes

The model is **not a football-refereeing decision model**. Its outputs are generic object detections and must not be described as offside, foul, handball, penalty, goal, DOGSO, or disciplinary decisions.

## Build-time model asset

The Android build workflow downloads the fixed artifact into `android/src/main/assets` and verifies the SHA-256 before Gradle packaging. The app does not download models at runtime. If the asset is absent, the native module reports `MODEL_NOT_INSTALLED`.

## Privacy

The module accepts only local `file://` and `content://` frame URIs. It performs no HTTP, Supabase, Gemini, analytics, or cloud calls. The image bytes are read locally, hashed, decoded, inferred, and released. Inference is serialized off the JavaScript thread.

## Result provenance

Every frame result carries the model ID, timestamp and timestamp basis, SHA-256 of the exact input frame bytes, dimensions, inference duration, and normalized bounding boxes. A result is a perception observation only, not a referee decision.
