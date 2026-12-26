# FootAndBall — Android conversion proof-of-concept contract

Status: design and source inspection only. No checkpoint has been downloaded, deserialized, converted, or integrated.

## Pinned upstream source

- Repository: https://github.com/jac99/FootAndBall
- Immutable source revision: `01261092a93de55026745e532a2e12188ad86801`
- Revision date: 2023-07-05
- Code license: MIT (upstream LICENSE)
- Paper: Komorowski et al., VISAPP 2020, DOI 10.5220/0008916000470056
- Pretrained checkpoint: `models/model_20201019_1416_final.pth`
- Checkpoint size observed in Git tree: 825,503 bytes
- Checkpoint SHA-256: NOT VERIFIED. A Git blob SHA is not a SHA-256 checksum of the downloaded artifact.

## Source inspection findings

The upstream model factory builds `fb1` using:
- A small VGG-like convolutional backbone and FPN.
- Two detection heads: ball confidence at 1/4 resolution; player confidence and box regression at 1/16 resolution.
- Eval mode returns three dense tensors after softmax and layout permutation.
- Detect mode additionally uses custom PyTorch NMS, sorting, indexing and Python list/dict assembly.

For export, use `eval` mode and export only the three tensor outputs. Do NOT export the `detect` branch. Its Python control flow and custom NMS should remain separate deterministic post-processing code, independently unit-tested on Android.

## Selected first POC route: ONNX Runtime Android

Reason: the existing model is PyTorch and has custom post-processing. ONNX Runtime has a documented Android package and CPU execution path; this is the least speculative first export route. Do not add a runtime dependency to the production app until the artifact passes parity and device tests.

Official deployment docs:
- https://onnxruntime.ai/docs/tutorials/mobile/
- https://onnxruntime.ai/docs/build/android.html

NNAPI is not the default accelerator choice: Android documentation marks NNAPI deprecated. Start with CPU, then benchmark supported XNNPACK/other execution providers against the same test corpus. Never assume acceleration is faster on every phone.

LiteRT Torch is a valid alternative research path, but its PyTorch converter is documented as Beta; do not switch the POC until it demonstrates equivalent output parity and Android support:
- https://github.com/google-ai-edge/litert-torch

## Fixed export contract (first test shape)

Input:
- NCHW float32, batch 1, channels 3, height 368, width 640.
- RGB color order.
- Aspect-preserving letterbox; preserve exact scale and padding for inverse coordinate mapping.
- ImageNet normalization: mean [0.485, 0.456, 0.406], std [0.229, 0.224, 0.225].
- Both dimensions divisible by 16.

Outputs (eval mode):
1. `player_bbox`: [1, 23, 40, 4]
2. `player_confidence`: [1, 23, 40, 2]
3. `ball_confidence`: [1, 92, 160, 2]

These dimensions follow the upstream network's 1/16 player and 1/4 ball heads. Export must verify actual tensor shapes; if upstream output differs, fail rather than silently reshape.

## Conversion gates

1. Pin exact checkpoint bytes and compute SHA-256 after download; never treat Git object IDs as file SHA-256.
2. Checkpoint is untrusted pickle input. Review it and load only a plain state_dict using `torch.load(..., weights_only=True)` in a disposable, no-secrets environment. Fail closed if safe loading is unsupported or the object is not a tensor-only state dict. Do not use unrestricted pickle loading.
3. Instantiate only the pinned upstream architecture; load state dict with `strict=True`.
4. Run PyTorch eval inference on fixed, rights-cleared test tensors and save all three outputs.
5. Export static ONNX graph; inspect graph inputs/outputs/operators; reject unexpected custom ops.
6. Run ONNX Runtime on the same test tensors and compare each output with PyTorch using declared absolute/relative tolerances. Store max/mean error and pass/fail.
7. Run deterministic post-processing parity tests against upstream Python detector on test tensors, including letterbox inversion and boundary cases.
8. Integrate ONNX Runtime Android only in an isolated experiment build; verify airplane-mode operation and no media/network egress.
9. Benchmark cold/warm p50/p95 inference latency, peak RAM, thermal/battery impact, frame drops and crash rate on representative low/mid Android hardware.
10. Evaluate on match-separated, rights-cleared held-out broadcast and phone footage. Report ball and player metrics separately.

## Privacy and product boundaries

- No NOVA REF user video, frame, or derived evidence may be sent to remote conversion, inference, telemetry, or evaluation services.
- No runtime model download. If ever approved, model assets must be bundled or installed through a user-controlled offline artifact path with integrity checks.
- This is only ball/player perception. It cannot infer referee identity, offside geometry, contact, handball, foul, DOGSO, penalty, goal validity, or any IFAB decision.
- The current generic EfficientDet-Lite0 detector remains unchanged and observation-only until this POC is independently validated.
- Do not expose this candidate as production-ready or use it to make legal/referee decisions.

## Current result

`POC_DESIGN_COMPLETE_CONVERSION_NOT_RUN`

Blockers: checkpoint rights unresolved, no verified checkpoint SHA-256, no safe checkpoint inspection, no ONNX artifact, no parity evidence, and no Android device measurements.
