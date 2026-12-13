# Antigravity · local Skill + CLI

[English](#english) · [繁體中文](#繁體中文)

## English

Antigravity can use the same `openmeeting` Skill and local CLI. This is a local Windows workflow: the Agent must have terminal access to the computer running Open Meeting Agent. A remote/cloud Agent cannot reach this computer's Chrome or meeting data automatically.

From a stable source checkout with Node.js 22+ and dependencies installed, run:

```powershell
npm run setup -- --target codex --skills-dir ./.agents/skills --skip-audio
```

`--target codex` selects the existing portable Skill installer; `--skills-dir` places the Skill in Antigravity's workspace location instead of Codex's default folder. It creates `.agents/skills/openmeeting/SKILL.md`, `runtime.json` and the PowerShell CLI bridge. Keep this checkout in place and open it as the Antigravity workspace. Do not commit the generated `runtime.json`: it contains machine-specific paths. Audio preparation runs on first use; omit `--skip-audio` to prepare it now.

Start a new local Antigravity conversation, have it read `openmeeting`, then ask it to run the Skill's `doctor` command. Once that succeeds, paste your meeting link and ask it to record. After the meeting, ask the Agent to read the transcript and write notes through the CLI described by the Skill. Sign-in, host admission and permission prompts still require your participation.

This uses Antigravity as the interactive Agent; it does not add Antigravity as an unattended background summarization provider or a Claude Code plugin. Skill generation and the local CLI bridge are tested; a real Antigravity-driven meeting has not been verified here.

See the [official Skills documentation](https://antigravity.google/docs/skills/) for workspace discovery (`.agents/skills`; legacy `.agent/skills` is also accepted).

## 繁體中文

Antigravity 可透過同一份 `openmeeting` Skill 呼叫本機 CLI。Agent 必須能在安裝 Open Meeting Agent 的 Windows 電腦執行終端機；雲端／遠端 Agent 不會自動取得這台電腦的 Chrome 與會議資料。

先將專案原始碼放在固定位置，安裝 Node.js 22+ 與專案套件，再在專案目錄執行：

```powershell
npm run setup -- --target codex --skills-dir ./.agents/skills --skip-audio
```

`--target codex` 是沿用既有的通用 Skill 安裝流程，`--skills-dir` 則改放到 Antigravity 的工作區技能目錄，不會安裝到 Codex 預設位置。它會產生 `SKILL.md`、`runtime.json` 與 PowerShell CLI 橋接腳本。用 Antigravity 開啟這個專案並保留原路徑；`runtime.json` 含本機路徑，不要提交到 Git。音訊環境會在首次使用時準備，省略 `--skip-audio` 可立即準備。

開啟新的本機 Antigravity 對話，請它讀取 `openmeeting` 並依技能執行 `doctor`。確認成功後再貼會議連結要求記錄；散會後請 Agent 讀取逐字稿，依 Skill 的 CLI 流程回寫摘要、決議、待辦與草稿。登入、主持人放行與必要的權限操作仍由你完成。

這是互動式 Skill + CLI 用法，沒有新增 Antigravity 背景自動整理提供者，也不是 Claude Code 外掛。已測試技能產生與本機 CLI 橋接，尚未在 Antigravity 中實測真人會議。

技能探索規則見 [Antigravity 官方文件](https://antigravity.google/docs/skills/)；工作區採 `.agents/skills`，也相容舊的 `.agent/skills`。
