<h1 align="center">Open Meeting Agent <img src="docs/images/duck-meeting-icon.svg" alt="Open Meeting Agent duck mascot logo" width="36" height="36"></h1>

<p align="center"><b>English</b> · <a href="README.zh-TW.md">繁體中文</a></p>

<p align="center"><strong>One meeting workspace for your AI agents.</strong><br>
Capture decisions, tasks and email drafts from Google Meet, Teams or in-person meetings. Switch agents and keep the same transcript.</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/static/v1?label=license&amp;message=Community%201.0&amp;color=3b82f6&amp;style=flat" alt="License: Open Meeting Agent Community License 1.0"></a>
  <a href="https://github.com/jaylooloomi/open-meeting-agent/releases/latest"><img src="https://img.shields.io/github/v/release/jaylooloomi/open-meeting-agent?style=flat&amp;color=8b87de" alt="Latest GitHub release"></a>
  <a href="#install"><img src="https://img.shields.io/static/v1?label=platform&amp;message=Windows%2010%2F11%20x64&amp;color=64748b&amp;style=flat" alt="Platform: Windows 10 or 11, x64"></a>
  <a href="docs/architecture/agent-architecture.md"><img src="https://img.shields.io/static/v1?label=agent&amp;message=Codex%20%2B%20Claude%20Code%20%2B%20Antigravity&amp;color=487fa8&amp;style=flat" alt="Works with Codex, Claude Code and Antigravity"></a>
  <a href="docs/releases/v0.3.21.md"><img src="https://img.shields.io/static/v1?label=unit%20tests&amp;message=640%20passing%20(v0.3.21)&amp;color=brightgreen&amp;style=flat" alt="640 offline unit tests passing in v0.3.21"></a>
  <a href="#compatibility-and-limitations"><img src="https://img.shields.io/static/v1?label=UI&amp;message=%E7%B9%81%E4%B8%AD%20/%20EN%20/%20%E6%97%A5%E6%9C%AC%E8%AA%9E%20/%20%ED%95%9C%EA%B5%AD%EC%96%B4&amp;color=637e64&amp;style=flat" alt="Interface languages: Traditional Chinese, English, Japanese, Korean"></a>
  <a href="README.zh-TW.md"><img src="https://img.shields.io/static/v1?label=lang&amp;message=%E7%B9%81%E9%AB%94%E4%B8%AD%E6%96%87&amp;color=22c55e&amp;style=flat" alt="Read this README in Traditional Chinese"></a>
</p>

<p align="center"><a href="https://github.com/jaylooloomi/open-meeting-agent/releases/latest">Download for Windows x64</a> · <a href="https://cdn.jsdelivr.net/gh/jaylooloomi/open-meeting-agent@5bdc9bc83eea8b8157819f7bfe539a8d06c3c719/docs/media/open-meeting-agent-intro-en.mp4">Watch the intro</a> · <a href="https://jaylooloomi.github.io/open-meeting-agent/">Website</a></p>

<p align="center">
  <a href="https://cdn.jsdelivr.net/gh/jaylooloomi/open-meeting-agent@5bdc9bc83eea8b8157819f7bfe539a8d06c3c719/docs/media/open-meeting-agent-intro-en.mp4"><img src="docs/media/open-meeting-agent-demo-en.gif" width="900" alt="Claude Code, Codex and Antigravity call one duck to take meeting notes and use the same local transcript."></a><br>
  <sub><a href="https://cdn.jsdelivr.net/gh/jaylooloomi/open-meeting-agent@5bdc9bc83eea8b8157819f7bfe539a8d06c3c719/docs/media/open-meeting-agent-intro-en.mp4">Click the animation to watch the 20-second video with sound (MP4)</a></sub>
</p>

## Install with one prompt

On Windows 10/11 x64, paste this prompt into **Codex, Claude Code or Antigravity** with local terminal access.

```text
Please set up Open Meeting Agent using the official guide:
https://github.com/jaylooloomi/open-meeting-agent/blob/main/docs/guides/agent-setup.md

If this is the official checkout, read docs/guides/agent-setup.md locally.
Otherwise use the link above. If the page is unavailable, download the
official repository and read the same file. Perform setup in my local
terminal and ask me for help with permissions or sign-in when needed.

Identify the agent I’m using and check this PC for an existing installation.
If it’s already installed, verify it first. Otherwise, install only the
integration for my current agent. Run doctor, verify that my agent can
invoke the tool, and report the results.

Walk me through my first meeting, from choosing the meeting type to
reviewing the transcript and creating a summary. Ask for my permission
before joining a meeting or starting a recording.
```

First-time setup requires internet access. [Setup guide](docs/guides/agent-setup.md) · [Copy from the website](https://jaylooloomi.github.io/open-meeting-agent/#install) · [Manual install](#install)

## Watch the tutorial

See one meeting from start to finish: paste the link, join, follow the live transcript, check the notes against the original words, and edit the email draft.

<p align="center">
  <a href="https://jaylooloomi.github.io/open-meeting-agent/#tutorial"><img src="src/workspace/web/assets/tutorial/open-meeting-agent-tutorial-en.jpg" width="900" alt="Tutorial video cover: Record your first meeting. The Open Meeting Agent workspace is visible behind the title and play button."></a><br>
  <sub><a href="https://jaylooloomi.github.io/open-meeting-agent/#tutorial">Watch the 2-minute tutorial with chapters</a> · <a href="https://jaylooloomi.github.io/open-meeting-agent/assets/media/open-meeting-agent-tutorial-en.mp4">Open the MP4</a> · Narrated, with captions. All meeting data is fictional.</sub>
</p>

## One recording, different agents

Ask Claude Code to record a customer call. The next day, ask Codex to check the requirements against your codebase. Both can read the same transcript without an export or a second recording.

- **Shared workspace.** Connect Codex, Claude Code, and Antigravity to the same Open Meeting Agent data directory on your PC.
- **Local storage.** Recordings and transcripts stay on your computer. Live translation sends text to Google Translate, and AI summaries send meeting text to your chosen agent.
- **Check the source.** Follow a linked decision back to the transcript. If audio is available, replay the original exchange.
- **Keep your history.** Switch AI providers without migrating past meetings or losing access to your local files.

**Try a handoff.** On the same PC, point each integration at the same meeting directory. Replace MEETING_ID with the exact ID from step 1 so a newer call cannot change which transcript you use.

1. **Claude Code** — “List today’s meetings. Let me select the customer call and give me its ID.”
2. **Codex** — “Read the transcript for MEETING_ID. Compare it with this project and list missing requirements with timestamps. Leave the code unchanged.”
3. **Antigravity** — “Read the transcript for MEETING_ID. List owners and deadlines, leaving unspecified fields blank.”

Each agent needs access to the transcript. Chat history does not sync automatically.

<p align="center"><img src="docs/images/meeting-hero-en.png" width="900" alt="Split illustration comparing a meeting before and after. Left: a focused woman with headphones takes handwritten notes beside a video call on her laptop, with sticky notes and papers piled on the desk, captioned Focus on the meeting. Right: an orange octopus mascot wearing a headset, with a microphone, a phone showing a video call, a laptop, and documents with checklists, while glowing audio waveforms and a notes panel float above, captioned Let AI take notes."><br>
<sub>Illustration, not a screenshot.</sub></p>

## Use cases

| Situation | What to do | What you get |
| --- | --- | --- |
| Google Meet or Teams call | Tell your Agent `Record this meeting <URL>` | A dedicated meeting window and a local recording workspace. |
| Fast or multilingual discussion | Read the original transcript next to its translation | Speaker labels, timestamps, and important moments you can star. |
| In-person meeting | Open **New recording** and choose the microphone source | A local recording and transcript, depending on the selected recognizer. |
| Need to verify a decision | Select a linked source or a transcript timestamp | The original wording, or playback when an audio file is available. |
| Follow-up after the meeting | Ask your Agent to summarize | A summary, decisions, tasks with owners and due dates, and an editable email draft. Missing information is marked as unspecified. |

<p align="center"><img src="docs/images/meeting-review-en.png" width="900" alt="A smiling man in a cozy room looks toward a wall of four cards titled Transcript, Recording, Summary and Action items, under the headline Meeting over. Key points kept. The octopus mascot in a headset holds a transcript card, a recording card and a checklist clipboard beside a laptop."><br>
<sub>Illustration, not a screenshot. Shows the kinds of output the workspace and Agent produce.</sub></p>

## Install

**Requires:** Windows 10/11 x64 · Google Chrome · a local Codex, Claude Code, or Antigravity installation. Claude Code integration needs the `claude` CLI. The installer prepares the local audio environment; first-time setup needs a network connection.

**1. Download and install**

Open [the latest GitHub Release](https://github.com/jaylooloomi/open-meeting-agent/releases/latest), download the Windows installer, and pick the Agent integration you use.

**2. Open a new Agent chat**

| Agent | Installer option | After installation |
| --- | --- | --- |
| Codex | Codex skill | Start a new chat so the installed `openmeeting` skill is available. |
| Claude Code | Claude Code plugin | Reload plugins or restart Claude Code. |
| Antigravity | [Workspace Skill + CLI](docs/guides/antigravity.md) | Install the portable Skill in `.agents/skills`, then use a local conversation with terminal access. |

**3. Paste your meeting link**

```text
Record this meeting <your Google Meet or Teams link>
```

Sign in, pick your account, or wait for the host to admit you when required. Keep the dedicated window open so the program can keep running.

<details>
<summary><b>Install from source, update, or uninstall</b></summary>

```powershell
git clone https://github.com/jaylooloomi/open-meeting-agent.git
cd open-meeting-agent
npm install
npm run setup -- --target codex
# Use --target claude or --target both for the other integrations.
```

The source checkout requires Node.js 22 or later. See [installation and Agent setup](docs/guides/installation.md) and [verification and removal](docs/guides/installation.md#驗證與移除). Keep your meeting data when you update or uninstall.

</details>

## Usage

Once the Agent integration is installed, you talk to it in plain language. Some examples:

```text
Record this meeting https://meet.google.com/xxx-xxxx-xxx
Show me what I missed in the last 10 minutes.
The meeting is over. Summarize it, link decisions and tasks to their transcript sources, and prepare an email draft.
```

| Feature | How to use it |
| --- | --- |
| Record several meetings | Open **New recording** and paste one link per line. Up to three Google Meet calls can be recorded at once, each with its own recording and transcript. Teams supports one call at a time. |
| Mention alerts | In workspace settings, turn on **Enable mention alerts**. You can add nicknames for Meet. Keep the workspace open to receive alerts. **Mute mentions for this meeting** pauses sound and desktop notifications while keeping mention cards visible. |
| Replay a mention or prepare a reply | Open a mention card to jump to the transcript or replay the captured Meet audio. Suggested replies are optional and can be set up in settings. |
| Catch up during a call | Select **Last 5 minutes at a glance** for up to three recent marked or mentioned lines with source links. **What did I miss?** offers other time ranges and an Agent summary. |
| Leave automatically | When the recorder can confirm it is alone, it waits 15 minutes for the first attendee or 60 seconds after others leave. The timer resets if someone returns. A meeting end screen triggers finalization. |
| Summarize after the call | In workspace settings, select a signed-in **Codex CLI** or **Claude Code CLI** and enable **Summarize automatically after meetings**. **Summarize now** runs the same process on demand. |
| Share action items | Open **Action items** and select **Copy action items only** to copy the list with status, owners, and due dates. |

More detail: [meeting workflows](docs/guides/meeting-workflows.md) · [transcript review](docs/guides/transcript-review.md) · [CLI reference](docs/guides/cli.md)

## Verification status

We only list what the repository records. The release notes for v0.3.21 say:

| Verified | Not yet verified |
| --- | --- |
| 640 offline unit tests pass, and the installer is checked on clean Windows. | Live two-endpoint Google Meet call acceptance: real audio in both directions, host and joiner role exchange, and comparison with ordinary Chrome. |
| Windows Chrome command-line checks, local and remote audio-track capture, and simulated meeting transcripts. | Live production DOM behavior. Captions and audio peaks do not prove the call sounded right to a person. |

The animation and video above use fictional fixture data rather than an independent field benchmark. Numbers from specific meetings are not included here.

Source: [v0.3.21 release notes](docs/releases/v0.3.21.md) · [Windows Meet verification record](docs/qa/validation/windows-meet-verification.md)

## Why

Meetings produce decisions, owners, and deadlines, but the details fade quickly. Recording tools keep audio and captions. Open Meeting Agent keeps the record on your computer and gives your existing Agent the job of organizing it.

- **Local first.** Recordings and transcripts are saved on your machine.
- **Your Agent, not a new account.** Codex, Claude Code, and Antigravity do the summarizing with the sign-in and allowance you already have. No separate summary API key is required.
- **Traceable notes.** Each decision and task links back to its transcript source, so you can check the original wording.
- **You send the email.** Drafts stay local until you explicitly ask an Agent with mailbox tools to act.

## How it works

```text
You paste a meeting link into Codex / Claude Code / Antigravity
    → the skill selects the local CLI workflow
    → a dedicated Chrome window joins and captures meeting data
    → the local workspace displays captions, translations and recordings
    → your Agent reads the sources and writes the meeting notes
    → you review the notes and edit or copy the email draft
```

| Boundary | What happens |
| --- | --- |
| Recordings and transcripts | Saved on your computer. |
| Live translation | When enabled, text is sent to Google Translate. Results depend on that service. |
| AI meeting notes | Your signed-in Agent processes the meeting text under its existing account allowance. Agent usage limits still apply. |
| Email | Drafts stay local until you explicitly ask for a mailbox action. |

[Agent workflow and architecture](docs/architecture/agent-architecture.md) · [Live transcription](docs/architecture/live-transcription.md) · [Technology stack](docs/architecture/tech-stack.md)

## Works well with

| Agent or service | How it fits |
| --- | --- |
| Codex CLI | Installed as a skill. Summaries can use a signed-in Codex CLI. |
| Claude Code | Installed as a plugin. Summaries can use a signed-in Claude Code CLI. |
| Antigravity | Portable Skill plus CLI. See [the Antigravity guide](docs/guides/antigravity.md). |
| Google Meet | Joins in a dedicated Chrome window. Up to three meetings at once. |
| Microsoft Teams | Joins in a dedicated window. One call at a time. |
| Local microphone | For in-person meetings, using the speech recognizer for the selected language. |

## Compatibility and limitations

### Windows vanish camera

This local Windows x64 mode requires no Linux, SSH or Slipring. Install [OBS Studio](https://obsproject.com/) with its virtual camera component. Leave OBS virtual output off and release the physical camera from other apps. **Hiding never mutes audio.** After updating, install the new video components once. The previous environment is left untouched.

Before starting, choose any of the following options.

- **AI silhouette flash** uses local MediaPipe segmentation. Hiding immediately replaces live pixels with the approved room. A contour derived from the last mask fades over 250 ms. Disable the option to avoid the flash. It defaults off with reduced motion.
- **Gesture** is off by default. Face the camera alone, lower your hand, then hold the extended index and middle fingers together near your forehead for 0.4 seconds. Fold the other fingers. Lower your hand between uses. Tracking can be wrong. Enabling this lets the camera reveal you without a dialog.
- **Global keys** are off by default. Ctrl+Alt+H hides and Ctrl+Alt+J shows without prompting, even when another app has focus. Stop the camera to release the keys or change options.
- The settings preview samples outgoing frames only. OpenCL accelerates transition blending on supported GPUs with CPU fallback. AI inference runs locally on CPU. If AI fails, use manual controls.

1. Open workspace settings → Windows vanish camera → Download video components. Setup uses [uv](https://docs.astral.sh/uv/) from audio setup or PATH to install Python 3.12 and pinned packages in an isolated environment. Processing then runs offline.
2. List cameras, select the physical camera and start it. Keep the camera and lighting fixed. Capture the empty room, stepping away within five seconds. Inspect the preview before approving it. Output stays black during setup, retakes and review.
3. Select **OBS Virtual Camera** in your own Meet or Teams preview. Confirm the preview before turning on meeting video. Use the floating workspace button to show yourself or hide. All apps using the same virtual camera see the effect. Recorder camera permissions stay unchanged.
4. Turn meeting video off before stopping the camera in settings. Closing settings or the tab leaves the service running. After a disconnect, stop, list devices again and recapture the room. If output is uncertain, turn off meeting video before switching devices.

Output targets 720p at 30 fps. Conferencing clients may buffer frames. The background stays in memory. OBS and pyvirtualcam are installed separately under their respective licenses.

### Optional Slipring controls

To enable the optional workspace panel, configure the device and SSH alias below, then set `$env:OPENMEETING_SLIPRING = "1"` in PowerShell before starting `openmeeting live`. On Linux run `OPENMEETING_SLIPRING=1 openmeeting live`. In workspace settings choose **Slipring → Check status**. The panel refreshes every five seconds while open. Remove the variable and restart the server to disable it.

Use `openmeeting slipring status --json` for machine-readable state, virtual microphone mute, frame rate and warnings. Treat a nonzero exit as unknown state.

[Slipring](https://github.com/AhsanAyaz/slipring) runs separately on Linux. Follow its setup guide and start `slipring run` in your Linux desktop session. In your own Meet window on that machine, choose Slipring and Slipring-Mic, with headphones for output. The recorder still blocks camera access. **Vanishing leaves your microphone live.**

Run `openmeeting slipring status` locally on Linux with Slipring on PATH. From Windows PowerShell, set `$env:OPENMEETING_SLIPRING_HOST = "studio"` to a trusted SSH config alias for the same Linux user. Verify `ssh -o BatchMode=yes studio slipring status` works first. SSH requires a known host key and noninteractive authentication. It carries commands only. Windows receives no virtual camera or audio stream.

Use `openmeeting slipring toggle` to vanish or return, `retake` to refresh the empty room (step out within 30 seconds), or `mute` to **toggle** the virtual mic, even if the effect has stopped. Check status before repeating a command. These controls apply to all apps sharing the devices.

### Platform support

| Area | Scope |
| --- | --- |
| Platform | The published installer targets Windows 10/11 x64. Running from source is documented for Windows PowerShell; other platforms are not verified. |
| Meeting sources | Google Meet, Teams, and local microphone capture use different capture paths. |
| Interface | Traditional Chinese, English, Japanese, and Korean. Meeting content is separate from the UI language. |
| Login and admission | You may need to sign in, grant permissions, or be admitted by the host. |
| Recognition | Captions and local speech recognition can make mistakes. Check names, numbers, decisions, and deadlines against the recording. |
| Audio evidence | A non-empty file or a waveform does not prove both sides were audible. Check the saved file yourself. |
| Live verification | Two-endpoint live call acceptance is still pending (see [Verification status](#verification-status)). |

## How does this compare with Claude Meetings?

Claude Code can operate Open Meeting Agent. Claude Meetings is a separate service from Anthropic.

| Workflow | Open Meeting Agent | Claude Meetings |
| --- | --- | --- |
| Capture | Google Meet, Teams and in-person recording on Windows | The official guide describes Google Meet |
| Review | Local transcript and playback when audio is available | Transcript, summary and screen descriptions. Audio is not saved |
| Collaboration | Local agents can retrieve the same transcript by meeting ID | Ask Claude about accessible meetings and create whiteboards or slides during calls |

See [Anthropic’s official guide](https://support.claude.com/en/articles/18325154-use-claude-meetings). Claude Meetings is in beta and availability can change.

## FAQ

**How do I resume after restarting?**

Ask “Load openmeeting, run doctor and help me set up my first meeting. Ask before joining or recording.” If the integration is missing, start a new Codex chat, reload Claude Code plugins or open the [Antigravity workspace](docs/guides/antigravity.md) containing the skill.

**Setup stalled or audio missing?**

Ask the agent to run `node bin/openmeeting.js doctor` from the checkout and report the first failing check. If audio setup was deferred, run `node bin/openmeeting.js setup-audio`. Check the actual input and transcript during your first recording even if diagnostics pass. [Setup and repair](docs/guides/installation.md)

**Another agent cannot find the meeting?**

Check access to the same PC and meeting directory. Compare IDs from `openmeeting list` in each environment. A cloud session does not automatically see local files.

**Do I need an API key?**
No separate summary API key. Summaries run through the Codex CLI or Claude Code CLI you are already signed in to, so Agent usage limits apply.

**Does the meeting audio leave my computer?**
Recordings and transcripts are saved locally. Live translation sends text to Google Translate when you turn it on. Summaries send the meeting text to the Agent you chose. See [Where the data goes](#how-it-works).

**Which command do I use?**
The CLI is `openmeeting`. `open-meeting-agent` and `open-meet-agent` remain as aliases. See [CLI reference](docs/guides/cli.md).

**Does it work on macOS or Linux?**
The published installer is Windows x64 only. Source setup has not been verified on other systems.

**Does it join with my microphone on?**
A normal Meet join starts muted, and you can unmute yourself after you are admitted. Listen-only mode is available for listening without speaking. See the [participant audio guide](docs/guides/participant-audio.md).

**Can I use it commercially?**
Personal use and use within your own organization need no notice. Offering a paid external service, reselling the software, or bundling it in a commercial product requires notifying the author first. Read the [license details](docs/licensing.md).

**Why does the old name still show up?**
The project was previously called `open-meet-agent` / Duck Meeting. Existing Windows installs keep their application ID and data directories so upgrades keep your meeting records. See [Rename compatibility](#rename-compatibility).

## Contributing

Questions, feedback, and contributions are welcome. [Open an issue](https://github.com/jaylooloomi/open-meeting-agent/issues) to report a problem or propose a change.

Before sending a change, run the tests:

```powershell
npm test                 # unit tests
npm run test:integration # integration tests
```

Please keep documentation consistent across the English README, [README.zh-TW.md](README.zh-TW.md), and the guides under `docs/`.

## What's in the box

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/workspace-en.png" width="900" alt="Open Meeting Agent v0.3.19 workspace in English, showing a bilingual transcript and structured meeting notes side by side. Fictional meeting data."><br>
<sub>Workspace overview · v0.3.19 · fictional meeting data</sub></p>

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/live-en.png" width="900" alt="Live transcript view in English with original text, fixture translation, and a starred highlight. Fictional meeting data."><br>
<sub>Live bilingual transcript &amp; highlights · v0.3.19 · fixture data</sub></p>

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/notes-en.png" width="900" alt="Meeting notes view in English with summary, confirmed decisions, action items, owners, deadlines, and View quote source buttons. Fictional meeting data."><br>
<sub>Traceable meeting notes with source links · v0.3.19 · fictional meeting data</sub></p>

<p align="center"><img src="docs/images/open-meeting-agent-v0.3.19/mail-en.png" width="900" alt="Follow-up email draft view in English showing an editable local draft with Save, Copy, and Download buttons. Fictional meeting data."><br>
<sub>Local follow-up email draft · v0.3.19 · fictional meeting data</sub></p>

All four screenshots show the v0.3.19 interface in the same full-window layout with fictional meetings and speakers. Translations are fixture data, and the audio is a synthetic tone. They show the interface and do not validate live calls or speech recognition.

| Folder | Contents |
| --- | --- |
| `bin/openmeeting.js` | CLI entry point (`openmeeting <command>`) |
| `src/cli/` | Commands, background worker, configuration and meeting status |
| `src/capture/` | Chrome, audio, microphone, video and speech-recognition capture |
| `src/platforms/` | Google Meet (`meet/`) and Microsoft Teams (`teams/`) specifics |
| `src/notes/` | Transcripts, summaries, tasks, highlights and email drafts |
| `src/workspace/` | Local workspace server; the browser UI is in `web/` |
| `stt/` | Python speech recognition |
| `integrations/` | Agent integrations: `skill/` (Codex, Antigravity) and `claude-code/` |
| `installer/` | Windows installer |
| `scripts/` | Build, install and verification scripts |
| `test/` | `unit/`, `integration/`, `qa/` (browser) tests |
| `docs/` | `guides/`, `architecture/`, `qa/`, `releases/`; historical material in `archive/` |

When run from a source checkout, meetings and settings are stored in `.local/`, which Git does not track.

### Rename compatibility

Current Windows release: **v0.3.21** — [release notes](docs/releases/v0.3.21.md).

`open-meeting-agent` was previously named `open-meet-agent` / Duck Meeting. Existing Windows installs keep their application ID and `DuckMeeting` installation and data directories, so upgrades retain meeting records. Skill and plugin IDs and `OPENMEETING_*` environment variables remain supported compatibility interfaces. If an older updater rejects the renamed download URL, download the latest installer from Releases and install over the existing application. Do not uninstall it or delete its data directory.

## License

Current source revisions use the [Open Meeting Agent Community License 1.0](LICENSE), a custom license. It is **not MIT**, and no OSI approval is claimed. Personal use and internal organizational use need no notice; a paid external service or commercial redistribution requires notifying the author first. Previously published releases through v0.3.17 and copies already received under MIT keep their MIT permissions. See [License details](docs/licensing.md) and the [legacy MIT text](docs/legacy-mit.md).

Created by Arthur Wang ([@jaylooloomi](https://github.com/jaylooloomi)).
