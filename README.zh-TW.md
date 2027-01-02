<h1 align="center">Open Meeting Agent <img src="docs/images/duck-meeting-icon.svg" alt="Open Meeting Agent 鴨子吉祥物標誌" width="36" height="36"></h1>

<p align="center"><a href="README.md">English</a> · <b>繁體中文</b></p>

<p align="center"><strong>一個工作區，讓不同的 AI Agent 共用會議紀錄。</strong><br>
從 Google Meet、Teams 到實體會議，讓 Agent 整理決議、待辦與郵件草稿。換個 Agent，仍能查閱同一份逐字稿。</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/static/v1?label=license&amp;message=Community%201.0&amp;color=3b82f6&amp;style=flat" alt="授權：Open Meeting Agent Community License 1.0"></a>
  <a href="https://github.com/jaylooloomi/open-meeting-agent/releases/latest"><img src="https://img.shields.io/github/v/release/jaylooloomi/open-meeting-agent?style=flat&amp;color=8b87de" alt="最新 GitHub 發行版"></a>
  <a href="#安裝"><img src="https://img.shields.io/static/v1?label=platform&amp;message=Windows%2010%2F11%20x64&amp;color=64748b&amp;style=flat" alt="平台：Windows 10 或 11，x64"></a>
  <a href="docs/architecture/agent-architecture.md"><img src="https://img.shields.io/static/v1?label=agent&amp;message=Codex%20%2B%20Claude%20Code%20%2B%20Antigravity&amp;color=487fa8&amp;style=flat" alt="支援 Codex、Claude Code 與 Antigravity"></a>
  <a href="docs/releases/v0.3.21.md"><img src="https://img.shields.io/static/v1?label=unit%20tests&amp;message=640%20passing%20(v0.3.21)&amp;color=brightgreen&amp;style=flat" alt="v0.3.21 離線單元測試 640 項通過"></a>
  <a href="#相容性與限制"><img src="https://img.shields.io/static/v1?label=UI&amp;message=%E7%B9%81%E4%B8%AD%20/%20EN%20/%20%E6%97%A5%E6%9C%AC%E8%AA%9E%20/%20%ED%95%9C%EA%B5%AD%EC%96%B4&amp;color=637e64&amp;style=flat" alt="介面語言：繁體中文、英文、日文、韓文"></a>
  <a href="README.md"><img src="https://img.shields.io/static/v1?label=lang&amp;message=English&amp;color=22c55e&amp;style=flat" alt="Switch to English README"></a>
</p>

<p align="center"><a href="https://github.com/jaylooloomi/open-meeting-agent/releases/latest">下載 Windows x64 安裝包</a> · <a href="https://cdn.jsdelivr.net/gh/jaylooloomi/open-meeting-agent@5bdc9bc83eea8b8157819f7bfe539a8d06c3c719/docs/media/open-meeting-agent-intro-zh-TW.mp4">觀看介紹影片</a> · <a href="https://jaylooloomi.github.io/open-meeting-agent/zh-TW/">網站</a></p>

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/jaylooloomi/open-meeting-agent@5bdc9bc83eea8b8157819f7bfe539a8d06c3c719/docs/media/open-meeting-agent-intro-zh-TW.mp4"><img src="docs/media/open-meeting-agent-demo-zh-TW.gif" width="900" alt="Claude Code、Codex 和 Antigravity 呼叫同一隻鴨子記錄會議，共用本機逐字稿。"></a><br>
  <sub><a href="https://cdn.jsdelivr.net/gh/jaylooloomi/open-meeting-agent@5bdc9bc83eea8b8157819f7bfe539a8d06c3c719/docs/media/open-meeting-agent-intro-zh-TW.mp4">點選動畫觀看 20 秒有聲介紹影片 (MP4)</a></sub>
</p>

## 一句話開始安裝

在 Windows 10/11 x64 上，把下方提示詞貼給能使用本機終端機的 **Codex、Claude Code 或 Antigravity**。

```text
請依照以下官方指南，幫我設定 Open Meeting Agent：
https://github.com/jaylooloomi/open-meeting-agent/blob/main/docs/guides/agent-setup.md

如果目前目錄是這個官方專案，請直接讀取本機 docs/guides/agent-setup.md。
否則請讀取上方連結；若網頁無法開啟，請下載官方專案後讀取同一份指南。
請在本機終端機實際操作，遇到權限或登入需求時再請我協助。

請先辨識我目前使用的 Agent，檢查這台電腦的環境與既有安裝。
如果尚未安裝，請只安裝目前 Agent 所需的整合；若已安裝，請先驗證，避免重裝。
完成後請執行 doctor，確認能從目前的 Agent 呼叫工具，並告訴我檢查結果。

接著請一步一步帶我記錄第一場會議，從選擇會議類型到查看逐字稿和整理摘要。
加入會議或開始錄音前，請先取得我的同意。
```

首次安裝需要網路。[查看安裝指南](docs/guides/agent-setup.md) · [官網複製提示詞](https://jaylooloomi.github.io/open-meeting-agent/zh-TW/#install) · [手動安裝](#安裝)

## 觀看操作教學

用一場會議看完整個流程：貼上連結、入會、查看即時逐字稿、對照原文檢查會議紀錄，最後修改郵件草稿。

<p align="center">
  <a href="https://jaylooloomi.github.io/open-meeting-agent/zh-TW/#tutorial"><img src="src/workspace/web/assets/tutorial/open-meeting-agent-tutorial-zh-TW.jpg" width="900" alt="操作教學影片封面：記錄你的第一場會議。標題與播放鈕後方是 Open Meeting Agent 工作台。"></a><br>
  <sub><a href="https://jaylooloomi.github.io/open-meeting-agent/zh-TW/#tutorial">觀看 2 分鐘教學，可選章節</a> · <a href="https://jaylooloomi.github.io/open-meeting-agent/assets/media/open-meeting-agent-tutorial-zh-TW.mp4">開啟 MP4</a> · 中文旁白與字幕，會議內容皆為虛構。</sub>
</p>

## 同一場會議，交給不同的 Agent 接手

今天請 Claude Code 記錄客戶會議，明天再請 Codex 對照程式碼，確認哪些需求已經實作。兩個 Agent 都能讀取同一份逐字稿，免匯出、免重錄。

- **共用工作區。** 讓 Codex、Claude Code 和 Antigravity 在同一台電腦上使用相同的 Open Meeting Agent 資料目錄。
- **本機保存。** 錄音與逐字稿存放在自己的電腦上。開啟即時翻譯時，文字會送到 Google Translate。產生 AI 摘要時，會議文字會送給你選擇的 Agent。
- **回查原始發言。** 點選決議的來源連結，跳回對應的逐字稿。有錄音時，還能回放當時的對話。
- **自由更換 AI。** 換了 AI 供應商，過去的會議紀錄仍可在本機查看，無須搬移資料。

**試試跨 Agent 接手。** 在同一台電腦上，讓兩個 Agent 使用相同的會議資料目錄。把下方的「會議 ID」換成第一步取得的值，避免誤用最近一場會議。

1. **Claude Code** —「請列出今天的會議，讓我選出客戶會議，告訴我它的 ID。」
2. **Codex** —「讀取會議 ID 的逐字稿，對照這個專案，列出未實作的需求並附發言時間。先不要改程式。」
3. **Antigravity** —「讀取同一個會議 ID 的逐字稿，整理負責人和期限，沒提到的欄位留空。」

每個 Agent 都需要逐字稿的讀取權限。聊天上下文不會自動同步。

<p align="center"><img src="docs/images/meeting-hero-zh.png" width="900" alt="左右對比的示意圖。左側：專注的女生戴著耳機，在筆記本上寫字，旁邊是視訊會議畫面，桌上堆著便利貼與文件，標語為「專心開會」。右側：橘色章魚吉祥物戴著耳機，旁有麥克風、顯示視訊會議的手機、筆電與附清單的文件，上方浮現發光的音波與紀錄面板，標語為「記錄交給 AI」。"><br>
<sub>示意圖，非實際截圖。</sub></p>

## 使用情境

| 情境 | 你要做什麼 | 你會得到什麼 |
| --- | --- | --- |
| Google Meet 或 Teams 通話 | 對 Agent 說 `記錄這場會議 <URL>` | 專用的會議視窗與本機錄製工作區。 |
| 討論快速或多語言混用 | 對照閱讀原文逐字稿與譯文 | 說話者標籤、時間戳記，以及可加星號的重要時刻。 |
| 實體會議 | 開啟**新增錄音**，選擇麥克風來源 | 本機錄音與逐字稿，辨識結果取決於所選的辨識器。 |
| 需要確認某個決議 | 點選連結的來源或逐字稿時間戳記 | 原始說法；若有音訊檔，可回放。 |
| 會後整理 | 請 Agent 幫你做摘要 | 摘要、決議、附負責人與期限的待辦，以及可編輯的郵件草稿。資訊不足處會標示為未指定。 |

<p align="center"><img src="docs/images/meeting-review-zh.png" width="900" alt="一位微笑的男性在溫馨的房間裡看向一面牆，牆上四張卡片分別標示「逐字稿」、「錄音」、「摘要」與「待辦」，上方大標為「散會，重點留下。」戴耳機的章魚吉祥物旁，手中拿著逐字稿卡片、錄音卡片與附勾選清單的剪貼簿，身旁是筆電。"><br>
<sub>示意圖，非實際截圖。呈現工作區與 Agent 可產出的紀錄類型。</sub></p>

## 安裝

**需求：** Windows 10/11 x64 · Google Chrome · 本機已安裝 Codex、Claude Code 或 Antigravity 其中之一。Claude Code 整合需要 `claude` CLI。安裝程式會準備本機音訊環境；首次設定需要網路連線。

**1. 下載並安裝**

前往 [最新 GitHub Release](https://github.com/jaylooloomi/open-meeting-agent/releases/latest)，下載 Windows 安裝程式，並選擇你使用的 Agent 整合。

**2. 開啟新的 Agent 對話**

| Agent | 安裝選項 | 安裝後 |
| --- | --- | --- |
| Codex | Codex skill | 開啟新對話，讓已安裝的 `openmeeting` skill 生效。 |
| Claude Code | Claude Code plugin | 重新載入 plugin 或重新啟動 Claude Code。 |
| Antigravity | [工作區 Skill + CLI](docs/guides/antigravity.md) | 將可攜式 Skill 安裝到 `.agents/skills`，再於具備終端機存取權限的本機對話中使用。 |

**3. 貼上會議連結**

```text
記錄這場會議 <你的 Google Meet 或 Teams 連結>
```

需要時請登入、選擇帳號，或等待主持人准許入會。請保持專用視窗開啟，程式才能持續運作。

<details>
<summary><b>從原始碼安裝、更新或移除</b></summary>

```powershell
git clone https://github.com/jaylooloomi/open-meeting-agent.git
cd open-meeting-agent
npm install
npm run setup -- --target codex
# 其他整合請改用 --target claude，或 --target both。
```

原始碼需要 Node.js 22 以上。詳見 [安裝與 Agent 設定](docs/guides/installation.md) 及 [驗證與移除](docs/guides/installation.md#驗證與移除)。更新或移除時，請保留你的會議資料。

</details>

## 使用方式

安裝完整合後，直接用自然語言與 Agent 對話。例如：

```text
記錄這場會議 https://meet.google.com/xxx-xxxx-xxx
告訴我過去 10 分鐘我錯過了什麼。
會議結束了。請做摘要，把決議與待辦連結到逐字稿來源，並準備郵件草稿。
```

| 功能 | 使用方式 |
| --- | --- |
| 同時錄製多場會議 | 開啟**新增錄音**，每行貼一個連結。Google Meet 最多可同時錄三場，每場各自有錄音與逐字稿；Teams 一次只能一場。 |
| 被提及提醒 | 在工作區設定中開啟**啟用提及提醒**，Meet 可加入暱稱。需保持工作區開啟才會收到提醒。**此會議靜音提及**會暫停聲音與桌面通知，但保留提及卡片。 |
| 回放提及內容或準備回覆 | 開啟提及卡片可跳到原始逐字稿，或回放擷取到的 Meet 音訊。建議回覆為選用功能，可在設定中開啟。 |
| 會議中快速補上內容 | 選擇**最近 5 分鐘一覽**，可看到最多三則標記、被提及或最近的逐字稿，附來源連結。**我錯過了什麼？**提供其他時間範圍與 Agent 摘要。 |
| 自動離開 | 錄製程式能確認自己獨自在會議中時，若尚未有人加入會等 15 分鐘，若他人離開則等 60 秒。有人回來時計時器會重置。會議結束畫面會觸發完成整理。 |
| 會後自動摘要 | 在工作區設定中選擇已登入的 **Codex CLI** 或 **Claude Code CLI**，並開啟**會後自動摘要**。**立即摘要**可手動執行同一流程。 |
| 分享待辦事項 | 開啟**待辦事項**，選擇**只複製待辦**，即可複製含完成狀態、負責人與期限的清單。 |

更多說明：[會議工作流程](docs/guides/meeting-workflows.md) · [逐字稿比對與引述檢查](docs/guides/transcript-review.md) · [CLI 指令](docs/guides/cli.md)

## 驗證狀態

以下只列出儲存庫中有紀錄的內容。資料來源為 v0.3.21 發行說明：

| 已驗證 | 尚未驗證 |
| --- | --- |
| 640 項離線單元測試通過，安裝檔也在乾淨的 Windows 環境檢查過。 | 真人雙端 Google Meet 通話驗收：雙向實際聽到聲音、主持與加入角色互換，以及與一般 Chrome 的對照。 |
| Windows Chrome 命令列檢查、本機與遠端音軌擷取，以及模擬會議逐字稿。 | 正式環境的實際頁面行為。字幕與音訊峰值不代表人實際聽到的效果。 |

上方介紹影片與動畫 GIF 使用虛構範例資料展示流程，不代表獨立的實測基準。本頁不包含特定會議的數據。

來源：[v0.3.21 發行說明](docs/releases/v0.3.21.md) · [Windows Meet 驗證紀錄](docs/qa/validation/windows-meet-verification.md)

## 為什麼需要它

會議會產生決議、負責人與期限，但細節很快就會忘記。錄音工具保存的是聲音與字幕；Open Meeting Agent 則把紀錄留在你的電腦上，並讓你既有的 Agent 負責整理。

- **本機優先。** 錄音與逐字稿都儲存在你的電腦上。
- **用你現有的 Agent，不必另開帳號。** Codex、Claude Code 與 Antigravity 使用你已登入的帳號與額度進行整理，不需要另外的摘要 API 金鑰。
- **紀錄可追溯。** 每個決議與待辦都連回逐字稿來源，方便你核對原話。
- **郵件由你決定是否寄出。** 草稿會留在本機，除非你明確要求具備信箱工具的 Agent 執行寄送動作。

## 如何運作

```text
你把會議連結貼給 Codex / Claude Code / Antigravity
    → skill 選擇本機 CLI 工作流程
    → 專用的 Chrome 視窗入會並擷取會議資料
    → 本機工作區顯示字幕、譯文與錄音
    → 你的 Agent 讀取來源並撰寫會議紀錄
    → 你檢查紀錄，並編輯或複製郵件草稿
```

| 界線 | 實際發生的事 |
| --- | --- |
| 錄音與逐字稿 | 儲存在你的電腦上。 |
| 即時翻譯 | 啟用時，文字會送到 Google Translate，結果取決於該服務。 |
| AI 會議紀錄 | 你已登入的 Agent 使用既有帳號額度處理會議文字，仍受 Agent 使用上限約束。 |
| 郵件 | 草稿留在本機，除非你明確要求信箱動作。 |

[Agent 工作流程與架構](docs/architecture/agent-architecture.md) · [即時逐字稿](docs/architecture/live-transcription.md) · [技術棧](docs/architecture/tech-stack.md)

## 搭配使用

| Agent 或服務 | 如何搭配 |
| --- | --- |
| Codex CLI | 以 skill 安裝。會後摘要可使用已登入的 Codex CLI。 |
| Claude Code | 以 plugin 安裝。會後摘要可使用已登入的 Claude Code CLI。 |
| Antigravity | 可攜式 Skill 加 CLI。詳見 [Antigravity 指南](docs/guides/antigravity.md)。 |
| Google Meet | 在專用 Chrome 視窗入會。最多可同時三場。 |
| Microsoft Teams | 在專用視窗入會。一次一場。 |
| 本機麥克風 | 用於實體會議，使用所選語言的語音辨識器。 |

## 相容性與限制

### Windows 本機隱身攝影機

不需要 Linux、SSH 或 Slipring。Windows x64 使用本機攝影機、記憶體中的空景與 [OBS Studio](https://obsproject.com/) 的虛擬攝影機。麥克風沿用會議設定，**隱身不會靜音**。升級後需重新下載新版影像元件，原本的執行環境會保留。

啟動前可選擇以下功能。

- **AI 人體輪廓閃光** 使用本機 MediaPipe 人體分割。隱身第一幀就換成已核准的空景，只保留切換前的輪廓光，持續 0.25 秒。可取消勾選以停用閃光。系統偏好減少動態效果時預設關閉。
- **雙指手勢** 預設關閉。單人正對鏡頭，先放下手，再伸直食指和中指併攏靠近額頭，收起無名指和小指，保持 0.4 秒。兩次操作之間請放下手。辨識可能誤判，開啟後可能不經確認直接現身。
- **全域快捷鍵** 預設關閉。Ctrl+Alt+H 隱身，Ctrl+Alt+J 直接現身。切換到其他應用程式時仍有效。停止攝影機後可釋放快捷鍵或變更設定。
- 設定面板只預覽送出的畫面。轉場混合在支援的 GPU 上使用 OpenCL，失敗時由 CPU 接手。AI 推論在本機 CPU 執行，載入失敗仍可使用按鈕。

1. 安裝 OBS Studio 的 Windows 版本，保留虛擬攝影機元件。關閉 OBS 的虛擬攝影機輸出，並關閉其他正在使用實體鏡頭的程式。
2. 在工作台設定展開「Windows 隱身攝影機」，按「下載本機影像元件」。首次安裝使用 [uv](https://docs.astral.sh/uv/) 下載獨立的 Python 3.12 環境與影像套件。若尚未安裝 uv，可先完成 Open Meeting 語音環境設定。正常使用時不需要網路連線。
3. 按「列出攝影機」，選擇實體鏡頭並啟動。固定相機與光線。按「拍攝空景」並在 5 秒內離開畫面。確認預覽沒有敏感內容後再按「使用此空景」。啟動、重拍和審閱期間皆輸出黑畫面。
4. 在個人 Meet 或 Teams 裡選取 **OBS Virtual Camera**，先看會議預覽再開啟視訊。關閉設定後可用工作台右下角按鈕現身或立即隱身。特效會影響所有使用同一虛擬攝影機的程式，錄製機器人的相機權限不變。
5. 結束前先關閉會議視訊，再從工作台按「停止攝影機」。關閉設定或瀏覽器分頁不會停止背景服務。斷線後請停止、重新列出裝置並重拍。若畫面異常，先在會議端關閉視訊，避免切回實體鏡頭。

輸出設定為 1280 × 720、每秒 30 幀。實際延遲依設備和會議緩衝而異。空景不寫入磁碟。OBS 與 pyvirtualcam 由使用者另外安裝，依各自授權提供。

### 選用的 Slipring 控制功能

要從工作台操作，請先啟動 Linux 上的 Slipring。Windows 請先設定下方 SSH 主機別名，再於同一個 PowerShell 視窗執行以下指令。若工作台已啟動，請先結束原本的服務。

```powershell
$env:OPENMEETING_SLIPRING = "1"
openmeeting live
```

Linux 可執行 `OPENMEETING_SLIPRING=1 openmeeting live`。開啟「工作台設定」→「Slipring」→「查詢狀態」。面板每 5 秒更新一次，關閉設定後停止更新。首次查詢成功前或連線中斷時，面板會停用切換按鈕。若要停用面板，移除環境變數並重新啟動服務。

可執行 `openmeeting slipring status --json` 取得結構化狀態。詳見[開發與實機驗收計畫](docs/design/slipring-roadmap.zh-TW.md)。

依照 [Slipring](https://github.com/AhsanAyaz/slipring) 的說明在 Linux 安裝，於桌面工作階段執行 `slipring run`。在同一台 Linux 的個人 Meet 視窗選用 Slipring 攝影機、Slipring-Mic 麥克風和耳機。錄製機器人的相機權限仍維持關閉。**隱身時仍可能聽見你的聲音。**

Linux 本機可直接執行 `openmeeting slipring status`，請確認 PATH 能找到 slipring。從 Windows PowerShell 遙控時，將 `$env:OPENMEETING_SLIPRING_HOST = "studio"` 設為 SSH 設定中對應相同 Linux 使用者的主機別名。請先核對主機金鑰，確認 `ssh -o BatchMode=yes studio slipring status` 能免互動執行。SSH 只傳控制指令，Windows 不會取得虛擬攝影機或音訊串流。

| 指令 | 功能 |
|---|---|
| `openmeeting slipring status` | 查看畫面狀態、麥克風、幀率及警告 |
| `openmeeting slipring toggle` | 切換隱身與現身 |
| `openmeeting slipring retake` | 重拍空景，請在 30 秒內離開鏡頭 |
| `openmeeting slipring mute` | 切換虛擬麥克風靜音或收音，特效停止後也可能恢復收音 |

操作會影響共用這些裝置的所有應用程式。若指令逾時，先確認狀態再操作。

### 平台支援

| 範圍 | 說明 |
| --- | --- |
| 平台 | 已發布的安裝程式支援 Windows 10/11 x64。從原始碼執行的步驟以 Windows PowerShell 為準；其他平台尚未驗證。 |
| 會議來源 | Google Meet、Teams 與本機麥克風使用不同的擷取路徑。 |
| 介面 | 支援繁體中文、英文、日文與韓文。會議內容與介面語言分開。 |
| 登入與准入 | 你可能需要登入、授權權限，或由主持人准許入會。 |
| 辨識 | 字幕與本機語音辨識都可能出錯。人名、數字、決議與期限請對照錄音確認。 |
| 音訊證據 | 檔案非空或看到波形，並不能證明雙方都聽得到。請自行檢查已儲存的檔案。 |
| 即時驗證 | 雙端真實通話驗收仍待完成（見[驗證狀態](#驗證狀態)）。 |

## 與 Claude Meetings 比較

Claude Code 是可操作本工具的 Agent。Claude Meetings 是 Anthropic 另行提供的會議服務。

| 需求 | Open Meeting Agent | Claude Meetings |
| --- | --- | --- |
| 會議來源 | Windows 上的 Google Meet、Teams、實體錄音 | 官方指南介紹 Google Meet |
| 回查內容 | 本機逐字稿，有音訊時可回放 | 保存逐字稿、摘要與畫面描述，不保存音訊 |
| 後續工作 | 不同本機 Agent 可依會議 ID 取用同一份紀錄 | 在 Claude 查詢有權限的會議，會中可建立白板和簡報 |

依據 [Anthropic 官方指南](https://support.claude.com/en/articles/18325154-use-claude-meetings)。Claude Meetings 仍在測試階段，提供範圍可能改變。

## 常見問題

**重開對話後，如何接著試用？**

貼上「請載入 openmeeting，執行 doctor，帶我設定第一場會議，等我確認後再加入或錄音。」如果找不到整合，Codex 請開新對話，Claude Code 請重新載入外掛，[Antigravity](docs/guides/antigravity.md) 請開啟安裝 Skill 的工作區。

**安裝卡住或沒有聲音怎麼辦？**

請 Agent 在原始碼目錄執行 `node bin/openmeeting.js doctor`，回報第一個失敗項目。若先前略過音訊下載，可執行 `node bin/openmeeting.js setup-audio`。即使檢查通過，首次錄製仍要確認輸入裝置和實際逐字稿。[安裝與修復](docs/guides/installation.md)

**另一個 Agent 找不到會議？**

確認它能存取同一台電腦與相同資料目錄。請兩邊都執行 `openmeeting list`，比對會議 ID。雲端環境不會自動取得本機檔案。

**需要 API 金鑰嗎？**
不需要另外的摘要 API 金鑰。摘要透過你已登入的 Codex CLI 或 Claude Code CLI 執行，因此仍受 Agent 使用上限約束。

**會議音訊會離開我的電腦嗎？**
錄音與逐字稿儲存在本機。開啟即時翻譯時，文字會送到 Google Translate。會後摘要會把會議文字送給你選擇的 Agent。詳見[如何運作](#如何運作)。

**指令名稱是什麼？**
CLI 指令為 `openmeeting`。`open-meeting-agent` 與 `open-meet-agent` 仍可作為別名使用。詳見 [CLI 指令](docs/guides/cli.md)。

**支援 macOS 或 Linux 嗎？**
已發布的安裝程式僅支援 Windows x64。原始碼安裝在其他系統上尚未驗證。

**入會時麥克風是開的嗎？**
一般 Meet 入會預設靜音，你獲准入會後可自行開麥。需要只聽不說時，可使用僅聆聽模式。詳見[參與者音訊指南](docs/guides/participant-audio.md)。

**可以商業使用嗎？**
個人使用與組織內部使用不需通知。對外提供付費服務、轉售軟體，或併入對外散布的商用產品，須先通知作者。詳見[授權說明](docs/licensing.md)。

**為什麼還會看到舊名稱？**
本專案先前名為 `open-meet-agent` / Duck Meeting。既有的 Windows 安裝會保留應用程式 ID 與資料目錄，升級後會議紀錄不會遺失。詳見[改名相容性](#改名相容性)。

## 貢獻

歡迎提問、回饋與貢獻。若要回報問題或提出修改建議，請[開一個 Issue](https://github.com/jaylooloomi/open-meeting-agent/issues)。

送出修改前請執行測試：

```powershell
npm test                 # 單元測試
npm run test:integration # 整合測試
```

請保持英文 README、[README.md](README.md)、本檔與 `docs/` 下指南的內容一致。

## 專案內容

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/workspace-zh-TW.png" width="900" alt="Open Meeting Agent v0.3.19 繁體中文工作區，並排顯示雙語逐字稿與會議紀錄。會議資料為虛構。"><br>
<sub>工作區總覽截圖 · v0.3.19 · 虛構會議資料</sub></p>

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/live-zh-TW.png" width="900" alt="繁體中文即時逐字稿檢視，顯示原文、測試譯文與已標記星號的重點段落。會議資料為虛構。"><br>
<sub>即時雙語逐字稿與重點標記 · v0.3.19 · 測試固定資料</sub></p>

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/notes-zh-TW.png" width="900" alt="繁體中文會議紀錄，包含摘要、決議、待辦、負責人、期限與查看原文來源按鈕。會議資料為虛構。"><br>
<sub>附來源連結的會議紀錄 · v0.3.19 · 虛構會議資料</sub></p>

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/mail-zh-TW.png" width="900" alt="繁體中文會後郵件草稿檢視，顯示可編輯的本機草稿與儲存、複製、下載按鈕。會議資料為虛構。"><br>
<sub>本機郵件草稿 · v0.3.19 · 虛構會議資料</sub></p>

四張截圖皆以相同全視窗構圖呈現 v0.3.19 介面，會議與發言者皆為虛構。譯文為測試用固定資料，音訊為合成音調。它們只展示介面，並不驗證真實通話或語音辨識。

| 資料夾 | 內容 |
| --- | --- |
| `bin/openmeeting.js` | CLI 入口（`openmeeting <command>`） |
| `src/cli/` | 指令、背景工作程序、設定與會議狀態 |
| `src/capture/` | Chrome、音訊、麥克風、影片與語音辨識擷取 |
| `src/platforms/` | Google Meet（`meet/`）與 Microsoft Teams（`teams/`）的細節 |
| `src/notes/` | 逐字稿、摘要、待辦、重點與郵件草稿 |
| `src/workspace/` | 本機工作區伺服器；瀏覽器介面位於 `web/` |
| `stt/` | Python 語音辨識 |
| `integrations/` | Agent 整合：`skill/`（Codex、Antigravity）與 `claude-code/` |
| `installer/` | Windows 安裝程式 |
| `scripts/` | 建置、安裝與驗證腳本 |
| `test/` | `unit/`、`integration/`、`qa/`（瀏覽器）測試 |
| `docs/` | `guides/`、`architecture/`、`qa/`、`releases/`；歷史資料位於 `archive/` |

從原始碼執行時，會議與設定儲存在 `.local/`，此目錄不受 Git 追蹤。

### 改名相容性

目前 Windows 發行版：**v0.3.21**，詳見[發行說明](docs/releases/v0.3.21.md)。

`open-meeting-agent` 先前名為 `open-meet-agent` / Duck Meeting。既有 Windows 安裝保留應用程式 ID 與 `DuckMeeting` 安裝與資料目錄，因此升級時會議紀錄會保留。Skill／plugin ID 與 `OPENMEETING_*` 環境變數仍是支援的相容介面。若舊版更新程式拒絕改名後的下載網址，請從 Releases 下載最新安裝程式，並覆蓋安裝到既有應用程式上；請勿解除安裝或刪除其資料目錄。

## 授權

目前原始碼修訂採用 [Open Meeting Agent Community License 1.0](LICENSE)，這是自訂授權，**不是 MIT**，也未宣稱獲得 OSI 認證。個人使用與組織內部使用不需通知；對外付費服務或商業再散布，須先通知作者。先前已發布至 v0.3.17 的版本，以及已依 MIT 取得的副本，維持原有 MIT 權利。詳見[授權說明](docs/licensing.md)與[舊版 MIT 文字](docs/legacy-mit.md)。

由 Arthur Wang（[@jaylooloomi](https://github.com/jaylooloomi)）建立。
