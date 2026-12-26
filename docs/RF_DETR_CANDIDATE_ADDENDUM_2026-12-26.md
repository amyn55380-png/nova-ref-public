# Addendum — RF-DETR checkpoint clarification (2026-12-26)

This addendum corrects and narrows the wording in the initial candidate review.

## Verified distinction

- RF-DETR now documents downloadable COCO-pretrained checkpoints for object detection, instance segmentation, and a preview keypoint task. The RF-DETR Nano, Small, Medium, and Large detection variants and the documented Seg/Keypoint variants are listed as Apache-2.0; Atto/Femto/Pico/XL/2XL detection variants use the Roboflow Platform Model License.
- The Roboflow soccer example still states that its RF-DETR port is experimental/in progress and that its soccer demo cannot yet load RF-DETR weights; it currently runs YOLO models. It separately provides notebooks/datasets for training soccer-specific player, ball, and pitch-keypoint tasks.
- Therefore, the correct conclusion is **not** that RF-DETR has no pretrained checkpoints at all. It is that the reviewed public material does not establish a ready-to-use, validated, permissively licensed *soccer-specialized checkpoint set* that can be directly integrated into NOVA REF's Android runtime.
- COCO-pretrained weights are generic and do not establish football-domain performance, referee identity reliability, event recognition, or law-decision accuracy.
- The existence of a training notebook or a dataset download link does not itself establish the dataset's license, redistribution rights, or suitability for commercial training. Those must be verified per exact dataset/version.

## Candidate status

| Component | Status for NOVA REF |
|---|---|
| RF-DETR package and Apache-2.0 Nano–Large detector weights | Research candidate; verify exact release, model file, notices, export and mobile runtime before adoption |
| RF-DETR COCO pretrained weights | Generic baseline only; not football validation |
| Roboflow soccer demo YOLO weights | Not admitted; AGPL-3.0 in the demo |
| Soccer-specific RF-DETR player/ball/pitch checkpoints | Not yet established as ready-to-integrate from the reviewed demo |
| Referee decision/event model | No candidate admitted |

## Sources checked

- RF-DETR pretrained checkpoint documentation: https://rfdetr.roboflow.com/latest/learn/pretrained/
- RF-DETR repository and component licensing: https://github.com/roboflow/rf-detr
- Roboflow soccer example and its current experimental-port note: https://github.com/roboflow/sports/blob/main/examples/soccer/README.md
- Roboflow current licensing matrix: https://roboflow.com/licensing

No model weights were downloaded or executed as part of this review. No user media was accessed or transmitted.
