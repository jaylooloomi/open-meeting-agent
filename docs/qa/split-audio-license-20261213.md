# Split audio, listen-only and commercial notice integration

Date: 2026-12-13 (Asia/Taipei). Base: `d258014`.

## Scope

- Selectively port participant audio changes into the current account-selection, join-muted and manual microphone workflow. Do not merge the older workflow branch wholesale.
- Meet records existing outgoing WebRTC audio separately from remote playback, preserving `audio.wav` for playback. Align and silence-pad source files. Do not request a separate microphone for Meet capture.
- Preserve manual start/pause/resume. Restore missing capture hooks after reload and stop both capture lanes on finalization.
- Snapshot `--listen-only` / `OPENMEETING_LISTEN_ONLY=1` per meeting. Deny meeting device permissions and enforce muted devices. Teams listener capture opens only the playback endpoint, including when no physical microphone exists.
- Preserve current Meet camera restrictions, playback defaults, existing Teams capture and first-use model preparation.
- Document Antigravity's portable Skill + local CLI setup without claiming a native installer integration or unattended background provider.
- Integrate the commercial notice license independently. Preserve previously published MIT releases through v0.3.17 and the exact legacy text; update distribution metadata and package both texts.

## Verification

| Check | Result |
| --- | --- |
| Complete Node unit suite | 596 passed, 0 failed, 0 skipped. |
| Complete integration suite | 86 passed, 0 failed, 11 existing opt-in/environment skips (97 total). |
| First-use audio preparation, backend and meeting panel QA | 28 passed. |
| Python capture lanes, live ASR contracts, language routing and setup | 26 passed, 1 existing optional skip. |
| GitHub Markdown render with actual GitHub CSS | All three README entry points passed at 1280px and 390px; six inline badges, images loaded, local links valid, no horizontal overflow or console errors. |
| Antigravity portable setup | Generated the workspace Skill in an isolated directory; PowerShell bridge successfully ran the production CLI `doctor`. |
| Original data and worktrees | Installed meeting file hashes unchanged; three original dirty worktree statuses unchanged. No existing tests deleted. |

The real Chrome fixture uses distinct 440Hz outgoing and 880Hz playback tones. It verifies frequency isolation in captured packets and saved WAVs, matching lane/mix durations and valid headers, no additional device requests, silence when muted and cleanup when sender tracks change. Full mock sessions verify entry mute, participant microphone choices, listener enforcement, manual recording controls and worker lifecycle.

## Existing QA failures reproduced on the untouched base

`test/qa/integrity.test.js` has three failing self-checks on both the unmodified base and this integration:

1. Its historical production fingerprint inventory predates existing `main` changes (including `integrations/skill/openmeeting/agents/openai.yaml`). Only fingerprints for this task's authorized changes were updated.
2. Its ban on CSS locator calls conflicts with selectors already present in existing browser tests.
3. Its console-guard self-test expects the obsolete phrase `Zero console`; the current guard correctly throws `No unexpected console/page errors permitted`.

These tests were retained. They are not counted as passed, disabled or weakened. An isolated archive of the unmodified base reproduced all three failures. Separately, the existing panel-session test waited for obsolete UI wording; it now checks the current `未記錄` text **and** persisted recording-disabled state, retains all original assertions, and additionally exercises participant and listener recording.

## Limits

No external meeting was joined, no physical microphone was opened and no installed application/data directory was replaced. The skipped hardware/model/video tests are not evidence of successful physical device capture. Antigravity-driven real meetings and real participant acceptance tests remain unverified. No installer or GitHub Release is produced by this integration; previously published releases are unchanged.

## Follow-up

The three historical QA self-check failures above were subsequently repaired without deleting or relaxing their checks. See [the QA integrity repair report](integrity-repair-20261213.md) for provenance, semantic locator changes and negative-control validation.
