# First-use recognition preparation — v0.3.16

- Full unit suite: 584 tests, 582 passed, 0 failed, 2 Claude-CLI availability skips. CLI validation is also rerun separately with the installed Claude CLI on PATH.
- First-use/browser/API/capture regression suite: 22 passed, 0 failed. Covers setup failure and retry before microphone permissions, cancellation, same-origin restrictions, shared jobs, computer-audio dependencies, existing capture behavior and worker-owned fields.
- Python model download tests: 4 passed. Covers SHA-256 rejection, actual byte progress, retaining completed files on failure, retrying only missing files and explicit multilingual model setup.
- Real Chinese and English model loads: both passed offline using the existing local model cache.
- Isolated first-use environment: created a fresh Python venv with real uv/package installation, reused three verified large model files, downloaded the missing Paraformer token file from its configured upstream, and passed the final offline recognition check. No production meeting data was used or changed. This is not a claim that every large model was downloaded again.
- Preparation UI reviewed in light/dark themes at 390px and 1280px. Retry controls use workbench styling; preparation never pretends recording has begun.
- Windows CI runs the new controller and browser retry tests before installer smoke tests and artifact upload.
- The installer remains small; first use needs connectivity and sufficient disk space. If preparation cannot finish, recording stays stopped and the user can retry. Cached verified models are reused for later offline starts.

The existing floating-panel integration failure previously reproduced on v0.3.14 is outside this change. The entire integration suite is not claimed to pass.
