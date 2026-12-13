# 分軌收音與旁聽 / Split capture and listen-only

## 靜音入會，自行開麥

`join <URL>` 維持靜音入會。Meet 入會後可自行開麥發言，攝影機保持關閉；Teams 也不再反覆關掉使用者入會後自行開啟的麥克風。程式不會為了錄音自動開麥。

Meet 一般模式保存三個檔案：

| 檔案 | 內容 |
| --- | --- |
| `audio.wav` | 自己與遠端的混音，沿用原本回聽入口。 |
| `audio-microphone.wav` | 此會議 WebRTC 實際送出的音軌；沒有送出或靜音時為靜音，不另開麥克風收音。 |
| `audio-system.wav` | 此會議頁面的遠端播放聲音；排除已知的本機送出音軌。 |

分軌共用時間軸，延遲開始和缺少的尾段補靜音，不會把兩條音軌串接成雙倍長度。暫停／尚未開始記錄時保存靜音，維持既有時間定位。重新載入頁面會重新安裝擷取。Teams 原有 Windows 雙路收音仍使用選定的麥克風及播放端，播放端 loopback 可能包含其他應用的聲音，不宣稱會議隔離。

## 純旁聽

```powershell
node bin/open-meeting-agent.js join '<會議連結>' --listen-only
```

亦可設定 `OPENMEETING_LISTEN_ONLY=1`。模式會保存到該場會議的 status，背景 worker 沿用它。旁聽限制瀏覽器麥克風／攝影機權限，並持續關閉會議裝置；想發言需結束旁聽後以一般模式重新加入。Meet 旁聽僅保存遠端混音；Teams 旁聽只開 Windows 播放端，不要求實體麥克風，空白麥克風分軌不代表有收音。

播放音量預設沿用既有設定；Meet 若要聽見瀏覽器播放聲音可設定 `OPENMEETING_MUTE=0`，不影響數位擷取。

## English

Normal `join` starts muted and lets the user unmute after admission. Meet keeps the camera off. Local outgoing WebRTC audio and remote playback are saved separately alongside the existing mixed `audio.wav`. No additional microphone request is made for Meet capture. Source files share a timeline with silence padding; pause/manual-start behavior remains unchanged. Teams retains its Windows microphone + playback-loopback capture, which can include other apps on that endpoint.

Use `join <URL> --listen-only` or `OPENMEETING_LISTEN_ONLY=1` for explicit listening restrictions. The meeting snapshots this mode for its worker. Meet records remote audio only; Teams opens only the playback endpoint and does not require a microphone. Leave and rejoin normally to speak. Existing playback defaults remain; `OPENMEETING_MUTE=0` enables audible Meet playback.

Validation uses isolated Chrome meetings, synthetic outgoing/remote tones, permission checks, manual start/pause/resume, CLI mode snapshots, and capture-lane tests. Physical hardware and real service meetings still require acceptance testing; tones demonstrate routing, not speech-recognition accuracy.
