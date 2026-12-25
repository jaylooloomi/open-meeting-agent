# Open Meeting Agent · 安裝與首次試用 / Guided setup

給本機 Agent 的操作清單。用使用者的語言，一次只帶一個步驟。先驗證既有安裝，遇到權限或登入需求時停下來讓使用者操作。加入會議或錄音前須另行確認。

Use the user's language. Execute the steps you can locally. Report observed results, warnings and the next action. An installation request does not authorize joining a meeting, recording or sending meeting text to a provider.

## 1. Check before installing · 先檢查

For a writable local terminal, the setup request authorizes installing the current integration. Carry out the work rather than just listing commands. Never change machine security settings. If GitHub's HTML is inaccessible, read this file from the verified checkout or the official raw GitHub URL. Use an existing checkout when its package name and source match.

Check the active workspace and configured skill directory before looking at other installs. For Codex, an explicit `CODEX_HOME` replaces the default `~/.codex`. A separate desktop installation alone does not establish that the current agent has a working integration. A remote terminal or read-only sandbox is not a successful install.

- Identify the current host (Codex, Claude Code or Antigravity). Ask only if unclear. Verify local Windows x64 10/11 and Chrome. A remote sandbox cannot install onto the user's PC. Offer [Windows installer](https://github.com/jaylooloomi/open-meeting-agent/releases/latest) if local setup is unavailable.
- Look for the existing openmeeting skill or plugin. Use its documented CLI bridge to run `doctor` first. If healthy, skip installation. If broken, repair only the reported issue. Preserve meeting data, profiles, settings and existing checkout changes. Never force an overwrite.
- For a new source installation check Node.js 22+, npm, Git and, for Claude Code, the signed-in `claude` CLI. Explain missing prerequisites and any required permissions before proceeding. Offer the installer if source prerequisites are unavailable.

## 2. Install one integration · 只安裝目前的整合

Reuse a verified checkout, or clone the official repository into a permanent user-writable location. Run from its root. Keep it in place after setup.

```powershell
git clone https://github.com/jaylooloomi/open-meeting-agent.git
cd open-meeting-agent
npm install
```

Choose **one** row. Preview with `--dry-run` appended to the command, then run without it. Explain that first-time audio setup downloads a local recognition environment and models. If the user defers it, append `--skip-audio` and report audio as pending.

| Host | Command | Activate |
| --- | --- | --- |
| Codex | `npm run setup -- --target codex` | Open a new local chat. |
| Claude Code | `npm run setup -- --target claude` | Reload plugins or restart Claude Code. |
| Antigravity | `npm run setup -- --target codex --skills-dir ./.agents/skills` | Open this checkout as the workspace and start a new local chat. The codex target installs the portable skill. |

## 3. Verify and resume · 驗證與續接

On Windows use `npm.cmd` if PowerShell blocks the npm script. If Node is missing from PATH, check the standard Node installation directory. When multiple skills exist, verify the intended installation by checking its runtime.json paths before running anything. Keep the same OPENMEETING_HOME across checks if configured.

If script execution is restricted, leave the execution policy unchanged. For a trusted installation, use the absolute nodePath from runtime.json to run bin/openmeeting.js under its repoRoot with the doctor argument. Report the CLI result separately and flag the blocked skill bridge for the user.

Use `npm.cmd` on Windows. Run `node bin/openmeeting.js doctor` from the checkout used by the current integration. Check exit status, DOCTOR=ok and individual warnings. Separately verify the activated skill/plugin can run its own doctor command. A passing CLI check alone does not prove microphone capture, account access or plugin activation.

Compare DATA_ROOT in setup and both checks before diagnosing a missing model. Priority is an explicit OPENMEETING_HOME, then installation.json dataRoot, then the checkout's .local directory (older checkouts can keep meetings at the root). If they differ, report both paths and ask which library to use. Do not merge, move or delete recordings. Use the same absolute OPENMEETING_HOME in each process when sharing a library intentionally.

After audio setup, run `node bin/openmeeting.js doctor audio` and require AUDIO_CHECK=ok as well as DOCTOR=ok. This checks the model offline without recording. If absent or damaged, check the data root first, then run `node bin/openmeeting.js setup-audio` and retry. Older releases without AUDIO_CHECK cannot verify model readiness this way. If the user deferred audio, explicitly say that audio is unverified.

If the chat must restart, give the user a handoff with the actual host, checkout path, completed checks and any pending issues. Include this copyable line in their language. On resume repeat the checks, skip completed work and continue at step 4.

> 請載入 openmeeting，執行 doctor，帶我設定第一場會議，等我確認後再加入或錄音。

> Load openmeeting, run doctor and guide me through my first meeting, asking before joining or recording.

## 4. First use · 第一次使用

1. **Choose a source** — Ask whether the user wants Google Meet, Teams or in-person recording. For online calls, ask for the meeting link. For in-person recording, help select a microphone. If the user has no meeting now, give them a reusable example such as “Record this meeting <link>” and stop here.
2. **Real meeting** — Ask for the meeting type and confirm recording permission and participant consent before joining or starting capture. Follow the installed skill and [CLI guide](cli.md). Leave sign-in, browser permissions and admission to the user. Check active input and new transcript lines with them. Explain how to stop before continuing.
3. **Review** — After stopping, use the exact meeting ID. Confirm the transcript exists, offer a source-linked summary and explain where text will be sent before processing. Let the user verify a decision and edit the draft. Do not send mail.

For failures give the failing step, a concrete fix and a retry check. See [Windows setup](installation.md) and [Antigravity](antigravity.md).
