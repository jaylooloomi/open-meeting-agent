<h1 align="center">Duck Meeting <img src="docs/images/duck-meeting-icon.svg" alt="Duck Meeting 標誌" width="36" height="36"></h1>

<p align="center"><strong>記錄會議，交給你已有的 Agent 整理。</strong><br>
記錄 Meet、Teams 與現場會議，在本機回聽並查看雙語逐字稿，再請 Codex 或 Claude Code 整理決議、待辦與郵件草稿。</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/static/v1?label=license&amp;message=MIT&amp;color=3b82f6&amp;style=flat" alt="MIT license"></a> <a href="https://github.com/jaylooloomi/i-want-to-duck-meeting/releases/latest"><img src="https://img.shields.io/github/v/release/jaylooloomi/i-want-to-duck-meeting?style=flat&amp;color=8b87de" alt="Latest GitHub release"></a><br>
  <a href="#三步開始"><img src="https://img.shields.io/static/v1?label=platform&amp;message=Windows%2010/11%20x64&amp;color=64748b&amp;style=flat" alt="Windows 10/11 x64"></a><br>
  <a href="docs/AGENT_ARCHITECTURE.md"><img src="https://img.shields.io/static/v1?label=Agent&amp;message=Codex%20%2B%20Claude%20Code&amp;color=487fa8&amp;style=flat" alt="Codex and Claude Code"></a><br>
  <a href="#你可以做什麼"><img src="https://img.shields.io/static/v1?label=UI&amp;message=%E7%B9%81%E4%B8%AD%20/%20EN%20/%20%E6%97%A5%E6%9C%AC%E8%AA%9E%20/%20%ED%95%9C%EA%B5%AD%EC%96%B4&amp;color=637e64&amp;style=flat" alt="Interface languages: 繁體中文, English, 日本語, 한국어"></a> <a href="https://github.com/jaylooloomi/i-want-to-duck-meeting/actions/workflows/windows-installer.yml"><img src="https://img.shields.io/static/v1?label=CI&amp;message=view%20runs&amp;color=64748b&amp;style=flat" alt="Windows installer workflow"></a>
</p>

<p align="center"><a href="https://github.com/jaylooloomi/i-want-to-duck-meeting/releases/latest">下載 Windows x64 安裝包</a> · <a href="README.md">English</a></p>

<p align="center"><a href="#你可以做什麼"><img src="https://img.shields.io/static/v1?label=%E6%9C%AC%E6%A9%9F%E9%8C%84%E9%9F%B3&amp;message=Agent%20%E6%95%B4%E7%90%86&amp;labelColor=143e39&amp;color=087b68&amp;style=for-the-badge" alt="本機錄音 · Agent 整理"></a></p>

<p align="center"><img src="docs/images/workspace-v0.3.8-zh-TW.png" width="900" alt="Duck Meeting 工作台，並排顯示逐字稿與會議紀錄"><br>
<sub>Windows 實際介面 · v0.3.8 · 虛構會議資料</sub></p>

## 你可以做什麼

- **收音與即時閱讀。** 錄音、看即時字幕與翻譯，並標記重要發言。在專用 Meet 或 Teams 視窗可查看近期字幕和結束記錄，Meet 另支援暫停與繼續。
- **被點名時提醒。** 在設定啟用後，保持工作台開啟即可聽到提醒音或收到桌面通知。可查看原句、回聽已錄到的 Meet 片段，或讓 Agent 準備建議回覆。
- **回聽與核對。** 搜尋原文或翻譯，點逐字稿時間回聽，或由已連結的決議與待辦回到來源。用 `openmeeting crosscheck <ID>` 核對平台字幕與既有錄音轉錄，或用 `openmeeting report <ID>` 產生審閱草稿並驗證引文。
- **整理與追蹤。** 選擇會議整理模板、追蹤跨會議待辦，並編輯或複製本機郵件草稿。

## 三步開始

1. 執行 Windows 安裝包，選擇 Codex 技能或 Claude Code 外掛。Chrome 與選用的 Agent 需另行安裝，Claude Code 整合需要 `claude` CLI。
2. 在新的 Agent 對話輸入 `幫我開會 <會議連結>`，視情況登入或等候主持人放行。現場會議可直接從 Duck Meeting 開始麥克風收音。
3. 散會後在 Duck Meeting 按「立即整理」，也可在原對話請 Agent 整理。到工作台設定選擇已登入的 CLI，便可為之後的會議開啟自動整理。

[安裝與更新](docs/installation.md) · [逐字稿與引文核對說明](docs/transcript-review.md)

## 此分支的會議功能

| 功能 | 怎麼用 |
| --- | --- |
| 同時記錄多場會議 | 開啟「新增記錄」，一行貼一個連結。最多可同時記錄三場 Google Meet，每場各自保存錄音和逐字稿。Teams 一次記錄一場。 |
| 點名提醒 | 到工作台設定勾選「開啟點名提醒」。Meet 可使用已驗證的帳號顯示名稱，也可加入暱稱。工作台開啟時可接收提醒。按「本場點名靜音」可暫停本場的提示音與桌面通知，點名卡仍可查看。 |
| 點名回聽與建議回覆 | 從點名卡跳到逐字稿原句，或回聽已錄到的 Meet 片段。也可在設定開啟建議回覆，並選擇是否允許 Agent 查詢公開資料。 |
| 會中回顧 | 按「最近 5 分鐘重點」直接查看最多三段逐字稿，可點回原句。優先顯示標記與點名，其餘補上最新發言。按「我剛錯過什麼」可選其他時段或請 Agent 整理。 |
| 自動離會 | 確認只剩記錄端時，若尚未有人加入就等 15 分鐘，若其他人已離開就等 60 秒。有人回來或暫時讀不到人數時，倒數會重置。平台顯示已散會時直接收尾。 |
| 會後自動整理 | 在工作台設定選擇已登入的 **Codex CLI** 或 **Claude Code CLI**，再開啟「散會後自動整理」。錄音收尾且有可用逐字稿時，會自動產生摘要、決議、待辦、來源連結和郵件草稿。也可按「立即整理」手動啟動。 |
| 分享待辦 | 打開「待辦」分頁，按「只複製待辦」，即可複製清單及完成狀態、負責人和期限。 |

[設定與操作流程](docs/meeting-workflows.md)

## 資料會送到哪裡

| 步驟 | 資料流向 |
| --- | --- |
| 會議記錄 | 錄音、字幕與逐字稿保存在本機。 |
| 即時翻譯 | 啟用時，逐字稿文字會送到 Google 翻譯服務。 |
| 會議整理 | 使用已登入 Agent 的帳號額度處理會議文字，Duck Meeting 無需另外設定摘要 API 金鑰。 |

[Agent 操作流程與架構](docs/AGENT_ARCHITECTURE.md)

<details>
<summary>放大查看逐字稿與會議紀錄</summary>

![雙語逐字稿，含發言者、時間與星標](docs/images/transcript-v0.3.8-zh-TW.png)

<img src="docs/images/notes-v0.3.8-zh-TW.png" width="1035" alt="會議紀錄，含摘要、決議、待辦與來源">

</details>

## 版本與授權

- **v0.3.9** 修正翻譯分批回傳時逐字稿閃動。 [發布說明](docs/releases/v0.3.9.md)
- **v0.3.8** 新增會議內控制、雙來源核對與引文審閱。 [發布說明](docs/releases/v0.3.8.md)

作者為 Arthur Wang（[@jaylooloomi](https://github.com/jaylooloomi)）。歡迎交流、回報問題或參與貢獻。 [回報問題](https://github.com/jaylooloomi/i-want-to-duck-meeting/issues) · [MIT 授權](LICENSE)
