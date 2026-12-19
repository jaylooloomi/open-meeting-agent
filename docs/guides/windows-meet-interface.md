# Windows Meet interface language

Baseline: v0.3.18 (`7feff7b`), isolated branch `codex/windows-meet-locale-audio`.

`OPENMEETING_UI_LANG=zh-TW` (default) controls the Chrome UI flag and the default Meet `hl` query parameter. `en` / `en-US` selects English. An explicit supported `hl` on a Meet URL takes precedence. Unsupported URL languages fall back to the configured interface language.

This setting does not select speech recognition or translate transcripts. `OPENMEETING_CAPTION_LANG` / join `--lang` select Meet caption recognition; saved transcript display preferences remain separate.

Control discovery retains English compatibility and adds Traditional Chinese labels. Stable Meet attributes are preferred where available; caption settings tabs and caption regions are scoped by role so the caption toggle cannot be mistaken for a settings tab or transcript region.

Offline browser fixtures cover both languages: join with microphone and camera muted, manual microphone unmute, captions on/off, observer capture, leave, and caption-language changes through both the direct menu and settings fallback. These fixtures verify automation behavior, not the current production Meet DOM or an actual call.
