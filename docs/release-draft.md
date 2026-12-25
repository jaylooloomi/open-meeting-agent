# Release draft: README refresh

> Draft for owner review. Nothing here has been pushed, published, or set on GitHub.

## GitHub repository description (one sentence)

Record meetings locally, then let your Codex, Claude Code, or Antigravity Agent turn the transcript into notes, decisions, action items, and an email draft.

## Topics (10)

`google-meet`, `microsoft-teams`, `meeting-notes`, `live-transcription`, `speech-to-text`, `transcription`, `claude-code`, `codex`, `ai-agents`, `windows`

Dropped from the existing `package.json` keywords on purpose: `developer-tools`, `productivity`, `agent-skills`, `codex-skill`, `codex-plugin`, `claude-code-plugin`, `paraformer`, `whisper` (too generic, or a niche implementation detail). Add back if preferred.

## Release notes draft

**Version:** `vX.Y.Z` (to be decided; no code change, so a patch bump or a docs-only tag are both options)

### Documentation

- **Rewritten README** (`README.md`, English) with a clearer structure: use cases, install, usage, verification status, why, how it works, works well with, compatibility and limitations, FAQ, contributing, and license.
- **Traditional Chinese README** (`README.zh-TW.md`) rewritten to match, and linked from the English README and back again.
- **Verification status** is a dedicated section that lists what has been tested offline and what has not (live two-endpoint Google Meet call acceptance is still pending).
- **License section** states that the project uses the Open Meeting Agent Community License 1.0, not MIT, and keeps the MIT permissions for releases through v0.3.17.
- **Images** reuse the existing illustrations (`docs/images/meeting-hero-*.png`, `docs/images/meeting-review-*.png`) and the v0.3.17 screenshots. No new images were added.

### Not included

- No code changes.
- No demo GIF yet.
- No new benchmark or field-test numbers.

## Items to confirm before publishing

1. **Version and tag.** Choose `vX.Y.Z`. The current source is v0.3.20 (`package.json` and release notes).
2. **Mascot mismatch.** The reused hero and review illustrations show an orange octopus mascot, while the project logo (`docs/images/duck-meeting-icon.svg`) is a duck. Decide whether to keep the octopus artwork or make a duck version.
3. **Test count badge.** The badge shows `639 passing (v0.3.20)`, taken from the v0.3.20 release notes. Update it on the next release.
4. **Default entry mute.** The FAQ says a normal Meet join starts muted and the user can unmute after admission. This comes from `docs/guides/participant-audio.md`; confirm it still matches the code.
5. **Demo GIF.** Optional. A short recording would help the "How it works" section.
6. **Screenshots.** The workspace and notes screenshots are v0.3.17. Replace them when the UI changes.
7. **Commercial-use wording.** The README paraphrases `docs/licensing.md`. Check it against the legal text in `LICENSE`.
