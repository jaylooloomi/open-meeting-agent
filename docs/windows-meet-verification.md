# Windows Meet verification record

Scope: isolated checkout of `jaylooloomi/open-meeting-agent`, branch `codex/windows-meet-locale-audio`, baseline `v0.3.18` / `7feff7b6328437eac0042bf8d9d57cbf7b6a5fbd`. The subsequent release preparation updates the package to 0.3.19; the implementation and offline results below are unchanged. The original checkout, meeting recordings, account preferences and Windows audio settings were not changed.

## Separate changes

1. Interface: commit `284997c` adds default zh-TW and English compatibility, preserves supported explicit URL `hl`, and adapts control discovery. Caption recognition and transcript display remain independent.
2. Playback: normal participation defaults to audible browser playback; explicit `OPENMEETING_MUTE=1` remains silent. Listen-only retains its silent default; `OPENMEETING_MUTE=0` enables its playback. Foreground CLI and detached worker resolve the final meeting mode before choosing mute behavior, including a mode saved in status and a WMI environment snapshot. Low-level Chrome launch now has the same audible default.

## Offline evidence

Final local results: 630/630 unit tests passed; 20/20 in-call UI tests, 8/8 Chrome launch tests, 6/6 participant/audio tests and 2/2 selected session tests passed (36 related integration tests total). No failures, skips or cancellations in these runs. The complete integration suite was not run. Language was committed and verified before the separate playback change.

Run from this checkout with Node >=22 and installed Chrome:

```powershell
node --test --test-concurrency=1 'test/unit/**/*.test.js'
node --test --test-concurrency=1 test/integration/incall.test.js
node --test test/integration/chrome-launch.test.js
node --test --test-concurrency=1 test/integration/participant-devices.test.js
node --test --test-concurrency=1 --test-name-pattern='happy: joins silently|joins muted and permits manual' test/integration/session.test.js
```

- Both interface languages: fixture join, initial microphone/camera mute, manual microphone activation, caption toggle/capture, leave, and caption language selection through direct controls and settings fallback.
- Windows CIM queries of actual launched Chrome child process command lines: normal and MUTE=0 omit `--mute-audio`; MUTE=1 and default listen-only include it; language flags are zh-TW / en-US as configured. These use fresh disposable profiles and about:blank, not a Google account.
- Synthetic 440/880 Hz outgoing and remote audio remain separated with browser playback enabled or muted. Muting the outgoing track yields silent local capture; recording does not request an additional microphone or duplicate tracks.
- Full local mock sessions retain user microphone choices, enforce listener restrictions, save audio and the expected transcript. A caption is evidence of caption capture only, not of physical speaker output.
- CLI-to-worker tests cover participant/listener modes, MUTE unset/0/1, inherited environment and WMI managed environment snapshots, including stale machine environment values.

## Required live acceptance — NOT RUN

No authorized blank meeting, test account session or independently controlled second endpoint was supplied for this task. No real Google Meet call, actual Windows speaker output, real microphone transmission, role-dependent behavior or live production DOM compatibility has been verified. The host-only theory remains unproven.

Use the same Windows product CLI launch path throughout, with a separate second endpoint. In a temporary test process, use `OPENMEETING_UI_LANG=zh-TW` or `en-US`, and normal mode with MUTE unset (or explicit `0`). Do not change system volume, output devices or account language. Keep the actual launch path and Chrome child command line with each result.

| Interface | Windows role | Product CLI | Ordinary Chrome control |
| --- | --- | --- | --- |
| zh-TW | Host | Pending | Pending |
| zh-TW | Joiner | Pending | Pending |
| en-US | Host | Pending | Pending |
| en-US | Joiner | Pending | Pending |

For every cell: verify interface language, join, leave, initial microphone off and manual unmute, captions off/on, recognition language selection and transcript capture. Windows says a unique phrase (e.g. A: blue umbrella); the second endpoint must confirm hearing it. The second endpoint says a different phrase (B: red notebook); Windows must confirm actually hearing it through its output. Check both phrases in captions/transcript separately and retain the observations. Repeat with host/joiner roles exchanged. An ordinary Chrome result is a separate control, never a substitute for the product result. Record failures and unknowns rather than inferring a pass from captions or audio file peaks.
