# QA integrity repair — 2026-12-13

Base: `ba10d57`. This follow-up resolves the three existing QA self-check failures recorded in [the integration report](split-audio-license-20261213.md).

## Repairs without weaker checks

1. Preserve the historical `production-baseline.json`. Update only reviewed entries in `authorized-fixes.json`; retain strict key equality and exact SHA-256 comparisons for every original file. Three previously changed baseline files now receive explicit authorized overrides. No automatic rebasing or exclusions run during tests.
2. Preserve both forbidden-pattern assertions, including the same file inventory and regexes. Replace all eight forbidden selector calls in those files with named accessibility-role locators or the existing semantic control. Preserve all visibility, text, disabled-state, deletion, persistence and panel geometry assertions. Hidden controls explicitly use `includeHidden:true`, matching the old CSS locator's scope.
3. Preserve both injected console/page errors. Assert `ERR_ASSERTION`, the full rejected error array, empty expected array, exact error kind and diagnostic content instead of depending on obsolete wording. The production console guard is unchanged.

Two unnamed status regions receive descriptive, translated accessible names; their rendering and behavior are unchanged. Language tests additionally assert these names in Traditional Chinese, English, Japanese and Korean.

The broader language regression also revealed three untranslated static labels and two stale fixture expectations. Complete their translations without removing the markup-completeness assertion. Match the complete recording message including the real captured device label, and update the markup-only fixture's microphone-script route to include its version query string. Keep the no-console-error guard and capture/session assertions.

## Historical fingerprint review

Before any edit, each mismatched file was compared byte-for-byte (normalizing CRLF) to committed `main`. All 14 mismatches were already committed. Their latest source commits are:

| File | Latest already-merged commit |
| --- | --- |
| `integrations/skill/openmeeting/agents/openai.yaml` | `d258014` |
| `src/workspace/server.js` | `13cc032` |
| `src/workspace/web/app.js` | `d258014` |
| `src/workspace/web/index.html` | `d258014` |
| `src/workspace/web/microphone.js` | `13cc032` |
| `src/workspace/web/style.css` | `d258014` |
| `src/capture/setup-audio.js` | `13cc032` |
| `stt/setup_live.py` | `13cc032` |
| `src/workspace/web/emerald.css` | `d258014` |
| `src/workspace/web/locales.js` | `d258014` |
| `installer/update.js` | `d258014` |
| `installer/update.ps1` | `d258014` |
| `installer/windows.iss` | `d258014` |
| `scripts/test-windows-installer.js` | `d258014` |

`d258014` contains the approved project rename/branding/update compatibility changes; `13cc032` contains the approved first-use model setup, progress and retry flow. None of those features is reverted. The two accessibility-label/catalog additions in this repair are included in their updated fingerprints.

## Verification

- The original command reproduced all three failures before edits. All three now pass.
- In isolated child processes, injected an unauthorized source-byte change, a CSS locator, XPath, a hard wait and a disabled console guard. Each caused its intended self-check to fail (exit 1, exactly one failed test). No real source file was mutated for these probes.
- Full Node unit suite: 596 passed, 0 failed, 0 skipped.
- E2E and floating panel browser suites: retain all 41 cases, including hidden/disabled start after a failed stop, safe retry, deletion, HTTP recovery, native PCM upload and responsive panel geometry.
- Full localization and integrity checks: 13 language cases plus the three self-checks; no skipped assertions.
- Original installed meeting files and three old dirty worktree statuses remain unchanged. No existing tests are deleted or disabled.

Raw positive/negative run logs are kept under ignored `test/.tmp/qa-repair-*` and `test/.tmp/qa-negative-*`; no real meeting content or machine-specific paths are added to this report.
