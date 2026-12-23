// Generates polished HD intro videos (MP4) and optimized README demo GIFs for EN and zh-TW
// using real v0.3.19 screenshots + deterministic headless Chrome rendering + ffmpeg.
import fs from 'node:fs';
import path from 'node:path';
import {spawn, execFileSync} from 'node:child_process';
import {chromium} from 'playwright-core';

const ROOT = path.resolve('.');
const IMG_DIR = path.join(ROOT, 'docs/images/open-meeting-agent-v0.3.19');
const MEDIA_DIR = path.join(ROOT, 'docs/media');
const TMP_DIR = path.join(ROOT, 'test/.tmp/readme-media');
fs.mkdirSync(MEDIA_DIR, {recursive: true});
fs.mkdirSync(TMP_DIR, {recursive: true});

const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 30;
const DURATION = 22.0; // seconds
const TOTAL_FRAMES = Math.round(DURATION * FPS);

function toDataUri(filePath, mime) {
  return `data:${mime};base64,${fs.readFileSync(filePath).toString('base64')}`;
}

const DUCK_URI = toDataUri(path.join(ROOT, 'docs/images/duck-meeting-icon.svg'), 'image/svg+xml');
const INTER_URI = toDataUri(path.join(ROOT, 'src/workspace/web/fonts/inter-variable.ttf'), 'font/ttf');

const COPY = {
  en: {
    langTag: 'en',
    tagline: 'Record meetings. Let your Agent take notes.',
    sub: 'Paste a meeting link. Leave with traceable decisions, action items, and an email draft.',
    pills: ['Google Meet · Teams · Local Mic', 'Local-First Recording', 'Codex · Claude Code · Antigravity'],
    chapters: ['01 Launch', '02 Live Transcript', '03 Traceable Notes', '04 Email Draft'],
    s2Badge: '01 · START IN YOUR AGENT',
    s2Title: 'Just paste a meeting link',
    chatHeader: 'Agent Chat · Codex / Claude Code / Antigravity',
    promptText: 'Record this meeting https://meet.google.com/abc-defg-hij',
    agentSteps: [
      'Selected openmeeting workflow skill',
      'Joined in a dedicated Chrome window — capturing audio & captions',
      'Local workspace live — bilingual transcript streaming'
    ],
    s3Badge: '02 · LIVE TRANSCRIPT',
    s3Title: 'Real-time bilingual captions & one-click highlights',
    s3Callout: 'Star key moments & catch up anytime',
    s4Badge: '03 · TRACEABLE MEETING NOTES',
    s4TitleA: 'Transcript & structured notes side by side',
    s4TitleB: 'Every decision & task linked to its exact quote',
    s4Callout: 'Click View quote to verify original wording',
    s5Badge: '04 · FOLLOW-UP EMAIL DRAFT',
    s5Title: 'Ready-to-edit email draft — stays on your machine',
    s5Callout: 'Saved locally · you decide when to send',
    outroTitle: 'Focus on the conversation. Keep every decision.',
    outroSub: 'Local-first · Uses your existing Agent · Windows 10/11 x64',
    versionLabel: 'v0.3.19 · Fictional fixture data'
  },
  'zh-TW': {
    langTag: 'zh-Hant',
    tagline: '記錄會議，交給你已有的 Agent 整理。',
    sub: '貼上會議連結，專心討論。散會帶走可追溯的決議、待辦與郵件草稿。',
    pills: ['Google Meet · Teams · 本機麥克風', '本機優先錄音', 'Codex · Claude Code · Antigravity'],
    chapters: ['01 啟動錄製', '02 即時逐字稿', '03 可追溯紀錄', '04 郵件草稿'],
    s2Badge: '01 · 在現有 AGENT 開始',
    s2Title: '只要貼上會議連結',
    chatHeader: 'Agent 對話 · Codex / Claude Code / Antigravity',
    promptText: '記錄這場會議 https://meet.google.com/abc-defg-hij',
    agentSteps: [
      '已啟用 openmeeting skill 工作流程',
      '專用 Chrome 視窗已入會，同步擷取音訊與字幕',
      '本機工作區就緒，即時顯示雙語逐字稿'
    ],
    s3Badge: '02 · 即時逐字稿',
    s3Title: '即時雙語對照與一鍵重點標記',
    s3Callout: '隨時加星號標記重點與回顧前 5 分鐘',
    s4Badge: '03 · 可追溯會議紀錄',
    s4TitleA: '逐字稿與會議紀錄並排檢視',
    s4TitleB: '每項決議與待辦皆連結至逐字稿原話',
    s4Callout: '點選「查看原文」立即核對與回放錄音',
    s5Badge: '04 · 會後郵件草稿',
    s5Title: '可編輯郵件草稿留在本機，由你決定寄出',
    s5Callout: '本機儲存 · 不會自動發信',
    outroTitle: '專心開會，留下每個決議與待辦。',
    outroSub: '本機優先 · 使用現有 Agent · Windows 10/11 x64',
    versionLabel: 'v0.3.19 · 介面展示使用虛構範例資料'
  }
};

function buildHtml(lang) {
  const c = COPY[lang];
  const imgWorkspace = toDataUri(path.join(IMG_DIR, `workspace-${lang}.png`), 'image/png');
  const imgLive = toDataUri(path.join(IMG_DIR, `live-${lang}.png`), 'image/png');
  const imgNotes = toDataUri(path.join(IMG_DIR, `notes-${lang}.png`), 'image/png');
  const imgMail = toDataUri(path.join(IMG_DIR, `mail-${lang}.png`), 'image/png');

  return `<!doctype html>
<html lang="${c.langTag}">
<head>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: 'InterVar';
    src: url('${INTER_URI}') format('truetype');
    font-weight: 100 900;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: #060d18;
    color: #f1f5f9;
    font-family: 'InterVar', 'Noto Sans CJK TC', 'Noto Sans TC', system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  #stage {
    position: relative;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: radial-gradient(circle at 20% 20%, #0d213d 0%, #071120 48%, #040912 100%);
  }
  .orb {
    position: absolute;
    border-radius: 999px;
    filter: blur(90px);
    opacity: 0.42;
    pointer-events: none;
  }
  .orb-1 { width: 520px; height: 520px; background: #1d4ed8; top: -180px; left: -120px; }
  .orb-2 { width: 460px; height: 460px; background: #0d9488; bottom: -180px; right: -80px; }
  .orb-3 { width: 340px; height: 340px; background: #3b82f6; top: 180px; right: 260px; opacity: 0.18; }
  .grid-overlay {
    position: absolute; inset: 0;
    background-image:
      linear-gradient(rgba(148,163,184,0.045) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148,163,184,0.045) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: radial-gradient(ellipse at center, rgba(0,0,0,0.85) 35%, transparent 90%);
  }
  .scene {
    position: absolute;
    inset: 0;
    opacity: 0;
    pointer-events: none;
  }

  /* Scene 1: Hero Title */
  #s1 {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 40px 80px 72px;
  }
  .logo-wrap {
    position: relative;
    width: 112px;
    height: 112px;
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 26px;
  }
  .logo-ring {
    position: absolute;
    inset: -14px;
    border-radius: 34px;
    border: 1.5px solid rgba(56, 189, 248, 0.35);
    box-shadow: 0 0 40px rgba(37, 99, 235, 0.35);
  }
  .logo-ring-2 {
    position: absolute;
    inset: -30px;
    border-radius: 44px;
    border: 1px solid rgba(16, 185, 129, 0.22);
  }
  .logo-box {
    width: 96px;
    height: 96px;
    border-radius: 26px;
    background: linear-gradient(145deg, rgba(30,58,138,0.55), rgba(15,23,42,0.9));
    border: 1px solid rgba(148,163,184,0.28);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 18px 48px rgba(0,0,0,0.55);
  }
  .logo-box img { width: 64px; height: 64px; }
  .hero-brand {
    font-size: 56px;
    font-weight: 800;
    letter-spacing: -0.025em;
    background: linear-gradient(135deg, #ffffff 10%, #bae6fd 58%, #6ee7b7 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 14px;
  }
  .hero-tagline {
    font-size: 28px;
    font-weight: 600;
    color: #e2e8f0;
    margin-bottom: 12px;
  }
  .hero-sub {
    font-size: 18px;
    color: #94a3b8;
    max-width: 780px;
    line-height: 1.5;
    margin-bottom: 32px;
  }
  .pill-row {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    justify-content: center;
  }
  .pill {
    padding: 10px 18px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.78);
    border: 1px solid rgba(96, 165, 250, 0.28);
    font-size: 15px;
    font-weight: 600;
    color: #cbd5e1;
    box-shadow: 0 8px 24px rgba(0,0,0,0.3);
  }

  /* Scene 2: Agent Chat Trigger */
  #s2 {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 36px 80px 76px;
  }
  .scene-head {
    text-align: center;
    margin-bottom: 24px;
  }
  .eyebrow {
    display: inline-block;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.12em;
    color: #34d399;
    background: rgba(16, 185, 129, 0.12);
    border: 1px solid rgba(16, 185, 129, 0.3);
    padding: 5px 14px;
    border-radius: 999px;
    margin-bottom: 10px;
  }
  .scene-title {
    font-size: 32px;
    font-weight: 750;
    color: #f8fafc;
    letter-spacing: -0.015em;
  }
  .chat-card {
    width: 920px;
    border-radius: 20px;
    background: rgba(11, 20, 36, 0.92);
    border: 1px solid rgba(148, 163, 184, 0.22);
    box-shadow: 0 30px 80px rgba(0,0,0,0.65), 0 0 0 1px rgba(59,130,246,0.12);
    overflow: hidden;
  }
  .chat-bar {
    height: 44px;
    background: rgba(15, 27, 48, 0.95);
    border-bottom: 1px solid rgba(148, 163, 184, 0.14);
    display: flex;
    align-items: center;
    padding: 0 18px;
    gap: 8px;
  }
  .dot { width: 11px; height: 11px; border-radius: 999px; }
  .dot-r { background: #ef4444; }
  .dot-y { background: #f59e0b; }
  .dot-g { background: #10b981; }
  .chat-bar-title {
    margin-left: 10px;
    font-size: 13px;
    font-weight: 600;
    color: #94a3b8;
  }
  .chat-body {
    padding: 28px 32px 32px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }
  .user-msg {
    align-self: flex-end;
    background: linear-gradient(135deg, #2563eb, #1d4ed8);
    color: #ffffff;
    padding: 15px 22px;
    border-radius: 16px 16px 4px 16px;
    font-size: 19px;
    font-weight: 500;
    max-width: 85%;
    min-height: 54px;
    box-shadow: 0 10px 28px rgba(37, 99, 235, 0.35);
    display: flex;
    align-items: center;
  }
  .cursor {
    display: inline-block;
    width: 2.5px;
    height: 22px;
    background: #93c5fd;
    margin-left: 3px;
    vertical-align: middle;
  }
  .agent-reply {
    align-self: flex-start;
    width: 100%;
    background: rgba(17, 29, 51, 0.85);
    border: 1px solid rgba(56, 189, 248, 0.2);
    border-radius: 16px 16px 16px 4px;
    padding: 20px 24px;
    display: flex;
    flex-direction: column;
    gap: 13px;
  }
  .agent-head {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    font-weight: 700;
    color: #7dd3fc;
    margin-bottom: 2px;
  }
  .agent-head img { width: 24px; height: 24px; }
  .step-item {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 17px;
    color: #e2e8f0;
    opacity: 0;
  }
  .check {
    width: 24px; height: 24px; border-radius: 999px;
    background: rgba(16, 185, 129, 0.18);
    border: 1px solid #10b981;
    color: #34d399;
    display: flex; align-items: center; justify-content: center;
    font-size: 13px; font-weight: 800; flex-shrink: 0;
  }
  .wave-bars {
    display: flex; align-items: center; gap: 4px; margin-left: auto; height: 22px;
  }
  .wave-bars span {
    width: 3.5px; border-radius: 99px; background: #34d399;
  }

  /* Scenes 3, 4, 5: Real UI Showcase */
  .ui-scene {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 24px 44px 58px;
  }
  .ui-header {
    width: 1120px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 14px;
  }
  .ui-header-left { display: flex; flex-direction: column; gap: 4px; }
  .ui-eyebrow {
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.12em;
    color: #34d399;
  }
  .ui-title {
    font-size: 24px;
    font-weight: 750;
    color: #f8fafc;
    letter-spacing: -0.01em;
  }
  .callout-pill {
    padding: 8px 16px;
    border-radius: 999px;
    background: rgba(16, 185, 129, 0.14);
    border: 1px solid rgba(52, 211, 153, 0.42);
    color: #a7f3d0;
    font-size: 14px;
    font-weight: 600;
    box-shadow: 0 6px 20px rgba(16, 185, 129, 0.15);
  }
  .window-frame {
    position: relative;
    width: 904px;
    height: 572px;
    border-radius: 16px;
    background: #0a1424;
    border: 1px solid rgba(148, 163, 184, 0.24);
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(59, 130, 246, 0.12);
    overflow: hidden;
  }
  .window-img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: contain;
    transform-origin: center center;
  }
  .spotlight-ring {
    position: absolute;
    border-radius: 12px;
    border: 2.5px solid #34d399;
    box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.18), 0 0 28px rgba(52, 211, 153, 0.45);
    pointer-events: none;
    opacity: 0;
  }

  /* Scene 6: Outro */
  #s6 {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    padding: 40px 80px 72px;
  }
  .outro-title {
    font-size: 40px;
    font-weight: 800;
    letter-spacing: -0.02em;
    background: linear-gradient(135deg, #ffffff 15%, #93c5fd 60%, #6ee7b7 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    margin-bottom: 14px;
  }
  .outro-sub {
    font-size: 20px;
    color: #cbd5e1;
    margin-bottom: 26px;
  }
  .repo-badge {
    padding: 12px 24px;
    border-radius: 14px;
    background: rgba(15, 27, 48, 0.9);
    border: 1px solid rgba(96, 165, 250, 0.35);
    font-size: 18px;
    font-weight: 700;
    color: #93c5fd;
    letter-spacing: 0.01em;
    box-shadow: 0 12px 32px rgba(0,0,0,0.45);
  }

  /* Bottom Chrome */
  #chrome-bottom {
    position: absolute;
    left: 44px;
    right: 44px;
    bottom: 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    z-index: 20;
  }
  .chapters {
    display: flex;
    gap: 10px;
  }
  .ch {
    font-size: 12px;
    font-weight: 650;
    color: #64748b;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(15, 23, 42, 0.65);
    border: 1px solid rgba(148, 163, 184, 0.12);
  }
  .ch.active {
    color: #e2e8f0;
    background: rgba(37, 99, 235, 0.25);
    border-color: rgba(96, 165, 250, 0.5);
  }
  .ver-note {
    font-size: 12px;
    color: #64748b;
    font-weight: 500;
  }
  #progress-track {
    position: absolute;
    left: 0; right: 0; bottom: 0;
    height: 4px;
    background: rgba(148, 163, 184, 0.14);
    z-index: 30;
  }
  #progress-fill {
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, #2563eb, #38bdf8, #10b981);
  }
</style>
</head>
<body>
<div id="stage">
  <div class="orb orb-1" id="orb1"></div>
  <div class="orb orb-2" id="orb2"></div>
  <div class="orb orb-3"></div>
  <div class="grid-overlay"></div>

  <!-- Scene 1: Intro -->
  <section class="scene" id="s1">
    <div class="logo-wrap" id="s1-logo">
      <div class="logo-ring-2" id="ring2"></div>
      <div class="logo-ring" id="ring1"></div>
      <div class="logo-box"><img src="${DUCK_URI}" alt=""></div>
    </div>
    <h1 class="hero-brand" id="s1-brand">Open Meeting Agent</h1>
    <p class="hero-tagline" id="s1-tag">${c.tagline}</p>
    <p class="hero-sub" id="s1-sub">${c.sub}</p>
    <div class="pill-row">
      <span class="pill" id="p0">${c.pills[0]}</span>
      <span class="pill" id="p1">${c.pills[1]}</span>
      <span class="pill" id="p2">${c.pills[2]}</span>
    </div>
  </section>

  <!-- Scene 2: Agent Prompt -->
  <section class="scene" id="s2">
    <div class="scene-head">
      <div class="eyebrow">${c.s2Badge}</div>
      <h2 class="scene-title">${c.s2Title}</h2>
    </div>
    <div class="chat-card" id="s2-card">
      <div class="chat-bar">
        <span class="dot dot-r"></span><span class="dot dot-y"></span><span class="dot dot-g"></span>
        <span class="chat-bar-title">${c.chatHeader}</span>
      </div>
      <div class="chat-body">
        <div class="user-msg"><span id="typed"></span><span class="cursor" id="cursor"></span></div>
        <div class="agent-reply" id="agent-reply">
          <div class="agent-head">
            <img src="${DUCK_URI}" alt="">
            <span>Open Meeting Agent</span>
            <div class="wave-bars" id="waves">
              <span></span><span></span><span></span><span></span><span></span><span></span>
            </div>
          </div>
          <div class="step-item" id="st0"><span class="check">✓</span><span>${c.agentSteps[0]}</span></div>
          <div class="step-item" id="st1"><span class="check">✓</span><span>${c.agentSteps[1]}</span></div>
          <div class="step-item" id="st2"><span class="check">✓</span><span>${c.agentSteps[2]}</span></div>
        </div>
      </div>
    </div>
  </section>

  <!-- Scene 3: Live Transcript -->
  <section class="scene ui-scene" id="s3">
    <div class="ui-header">
      <div class="ui-header-left">
        <span class="ui-eyebrow">${c.s3Badge}</span>
        <h2 class="ui-title">${c.s3Title}</h2>
      </div>
      <div class="callout-pill" id="s3-callout">${c.s3Callout}</div>
    </div>
    <div class="window-frame" id="s3-frame">
      <img class="window-img" id="s3-img" src="${imgLive}" alt="">
      <div class="spotlight-ring" id="s3-spot" style="left:16.4%; top:50.2%; width:81.8%; height:11.6%; border-color:#f59e0b; box-shadow:0 0 0 4px rgba(245,158,11,0.18), 0 0 28px rgba(245,158,11,0.45);"></div>
    </div>
  </section>

  <!-- Scene 4: Split Workspace -> Traceable Notes -->
  <section class="scene ui-scene" id="s4">
    <div class="ui-header">
      <div class="ui-header-left">
        <span class="ui-eyebrow">${c.s4Badge}</span>
        <h2 class="ui-title" id="s4-title">${c.s4TitleA}</h2>
      </div>
      <div class="callout-pill" id="s4-callout">${c.s4Callout}</div>
    </div>
    <div class="window-frame" id="s4-frame">
      <img class="window-img" id="s4-img-ws" src="${imgWorkspace}" alt="">
      <img class="window-img" id="s4-img-notes" src="${imgNotes}" alt="" style="opacity:0;">
      <div class="spotlight-ring" id="s4-spot" style="left:16.4%; top:43.8%; width:81.8%; height:29.5%;"></div>
    </div>
  </section>

  <!-- Scene 5: Email Draft -->
  <section class="scene ui-scene" id="s5">
    <div class="ui-header">
      <div class="ui-header-left">
        <span class="ui-eyebrow">${c.s5Badge}</span>
        <h2 class="ui-title">${c.s5Title}</h2>
      </div>
      <div class="callout-pill" id="s5-callout">${c.s5Callout}</div>
    </div>
    <div class="window-frame" id="s5-frame">
      <img class="window-img" id="s5-img" src="${imgMail}" alt="">
      <div class="spotlight-ring" id="s5-spot" style="left:16.4%; top:37.2%; width:81.8%; height:59.5%;"></div>
    </div>
  </section>

  <!-- Scene 6: Outro -->
  <section class="scene" id="s6">
    <div class="logo-wrap" id="s6-logo" style="margin-bottom:22px;">
      <div class="logo-ring"></div>
      <div class="logo-box"><img src="${DUCK_URI}" alt=""></div>
    </div>
    <h2 class="outro-title" id="s6-title">${c.outroTitle}</h2>
    <p class="outro-sub" id="s6-sub">${c.outroSub}</p>
    <div class="repo-badge" id="s6-repo">github.com/jaylooloomi/open-meeting-agent</div>
  </section>

  <div id="chrome-bottom">
    <div class="chapters">
      <span class="ch" id="ch0">${c.chapters[0]}</span>
      <span class="ch" id="ch1">${c.chapters[1]}</span>
      <span class="ch" id="ch2">${c.chapters[2]}</span>
      <span class="ch" id="ch3">${c.chapters[3]}</span>
    </div>
    <div class="ver-note">${c.versionLabel}</div>
  </div>
  <div id="progress-track"><div id="progress-fill"></div></div>
</div>

<script>
  const PROMPT = ${JSON.stringify(c.promptText)};
  const S4_TITLE_A = ${JSON.stringify(c.s4TitleA)};
  const S4_TITLE_B = ${JSON.stringify(c.s4TitleB)};
  const DURATION = ${DURATION};

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOut = t => {
    const x = clamp(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const inv = (t, a, b) => clamp((t - a) / (b - a));
  const sceneEnvelope = (t, start, end, fade = 0.42) => {
    if (t < start - 0.05 || t > end + 0.05) return 0;
    const fin = easeOut(inv(t, start, start + fade));
    const fout = 1 - easeInOut(inv(t, end - fade, end));
    return Math.min(fin, fout);
  };

  window.setTime = function(t) {
    // Progress bar & ambient orb drift
    document.getElementById('progress-fill').style.width = (clamp(t / DURATION) * 100).toFixed(3) + '%';
    document.getElementById('orb1').style.transform = 'translate(' + (Math.sin(t * 0.4) * 36) + 'px,' + (Math.cos(t * 0.3) * 24) + 'px)';
    document.getElementById('orb2').style.transform = 'translate(' + (Math.cos(t * 0.35) * -32) + 'px,' + (Math.sin(t * 0.25) * -22) + 'px)';

    // Active chapter
    const activeCh = t < 3.4 ? -1 : t < 7.8 ? 0 : t < 12.2 ? 1 : t < 16.6 ? 2 : t < 19.6 ? 3 : -1;
    for (let i = 0; i < 4; i++) {
      document.getElementById('ch' + i).className = 'ch' + (i === activeCh ? ' active' : '');
    }

    // Scene 1: 0.0 - 3.6
    const s1 = document.getElementById('s1');
    const s1o = t < 0.05 ? 1 : sceneEnvelope(t, 0.0, 3.65, 0.45);
    s1.style.opacity = t < 0.35 ? easeOut(inv(t, 0, 0.35)) : s1o;
    const logoP = easeOut(inv(t, 0.0, 0.65));
    document.getElementById('s1-logo').style.transform = 'scale(' + lerp(0.82, 1, logoP) + ')';
    const pulse = 1 + 0.045 * Math.sin(t * 3.6);
    document.getElementById('ring1').style.transform = 'scale(' + pulse + ')';
    document.getElementById('ring2').style.transform = 'scale(' + (1 + 0.07 * Math.sin(t * 3.6 - 0.8)) + ')';
    const bP = easeOut(inv(t, 0.18, 0.8));
    document.getElementById('s1-brand').style.transform = 'translateY(' + lerp(22, 0, bP) + 'px)';
    document.getElementById('s1-brand').style.opacity = bP;
    const tP = easeOut(inv(t, 0.42, 1.0));
    document.getElementById('s1-tag').style.transform = 'translateY(' + lerp(18, 0, tP) + 'px)';
    document.getElementById('s1-tag').style.opacity = tP;
    const subP = easeOut(inv(t, 0.62, 1.15));
    document.getElementById('s1-sub').style.transform = 'translateY(' + lerp(14, 0, subP) + 'px)';
    document.getElementById('s1-sub').style.opacity = subP;
    for (let i = 0; i < 3; i++) {
      const pp = easeOut(inv(t, 0.9 + i * 0.16, 1.45 + i * 0.16));
      const el = document.getElementById('p' + i);
      el.style.opacity = pp;
      el.style.transform = 'translateY(' + lerp(16, 0, pp) + 'px)';
    }

    // Scene 2: 3.35 - 8.0
    const s2 = document.getElementById('s2');
    const s2o = sceneEnvelope(t, 3.35, 8.0, 0.42);
    s2.style.opacity = s2o;
    const c2p = easeOut(inv(t, 3.45, 4.15));
    document.getElementById('s2-card').style.transform = 'translateY(' + lerp(26, 0, c2p) + 'px) scale(' + lerp(0.96, 1, c2p) + ')';
    const typeP = inv(t, 3.85, 5.25);
    const chars = Math.round(typeP * PROMPT.length);
    document.getElementById('typed').textContent = PROMPT.slice(0, chars);
    document.getElementById('cursor').style.opacity = (typeP < 1 || Math.floor(t * 3) % 2 === 0) ? 1 : 0;
    const repP = easeOut(inv(t, 5.35, 5.85));
    const rep = document.getElementById('agent-reply');
    rep.style.opacity = repP;
    rep.style.transform = 'translateY(' + lerp(14, 0, repP) + 'px)';
    for (let i = 0; i < 3; i++) {
      const sp = easeOut(inv(t, 5.55 + i * 0.45, 6.0 + i * 0.45));
      const st = document.getElementById('st' + i);
      st.style.opacity = sp;
      st.style.transform = 'translateX(' + lerp(-12, 0, sp) + 'px)';
    }
    const bars = document.querySelectorAll('#waves span');
    bars.forEach((bar, idx) => {
      const h = 6 + Math.abs(Math.sin(t * 7 + idx * 0.9)) * 14;
      bar.style.height = h.toFixed(1) + 'px';
    });

    // Scene 3: 7.7 - 12.35 (Live Transcript)
    const s3 = document.getElementById('s3');
    const s3o = sceneEnvelope(t, 7.7, 12.35, 0.42);
    s3.style.opacity = s3o;
    const f3in = easeOut(inv(t, 7.75, 8.45));
    document.getElementById('s3-frame').style.transform = 'translateY(' + lerp(24, 0, f3in) + 'px)';
    const z3 = lerp(1.0, 1.07, easeInOut(inv(t, 8.8, 11.6)));
    const ty3 = lerp(0, -14, easeInOut(inv(t, 8.8, 11.6)));
    document.getElementById('s3-img').style.transform = 'scale(' + z3.toFixed(4) + ') translateY(' + ty3.toFixed(2) + 'px)';
    const sp3 = Math.min(easeOut(inv(t, 9.2, 9.75)), 1 - easeOut(inv(t, 11.6, 12.1)));
    document.getElementById('s3-spot').style.opacity = sp3;
    document.getElementById('s3-spot').style.transform = 'scale(' + z3.toFixed(4) + ') translateY(' + ty3.toFixed(2) + 'px)';
    document.getElementById('s3-callout').style.opacity = easeOut(inv(t, 8.2, 8.75));

    // Scene 4: 12.05 - 16.75 (Split Workspace -> Notes)
    const s4 = document.getElementById('s4');
    const s4o = sceneEnvelope(t, 12.05, 16.75, 0.42);
    s4.style.opacity = s4o;
    const f4in = easeOut(inv(t, 12.1, 12.75));
    document.getElementById('s4-frame').style.transform = 'translateY(' + lerp(24, 0, f4in) + 'px)';
    const cross = easeInOut(inv(t, 13.7, 14.35));
    document.getElementById('s4-img-notes').style.opacity = cross;
    document.getElementById('s4-title').textContent = t < 14.0 ? S4_TITLE_A : S4_TITLE_B;
    const z4 = lerp(1.0, 1.06, easeInOut(inv(t, 14.3, 16.3)));
    const ty4 = lerp(0, -12, easeInOut(inv(t, 14.3, 16.3)));
    document.getElementById('s4-img-notes').style.transform = 'scale(' + z4.toFixed(4) + ') translateY(' + ty4.toFixed(2) + 'px)';
    const sp4 = Math.min(easeOut(inv(t, 14.55, 15.05)), 1 - easeOut(inv(t, 16.15, 16.6)));
    document.getElementById('s4-spot').style.opacity = sp4;
    document.getElementById('s4-spot').style.transform = 'scale(' + z4.toFixed(4) + ') translateY(' + ty4.toFixed(2) + 'px)';
    document.getElementById('s4-callout').style.opacity = easeOut(inv(t, 12.5, 13.05));

    // Scene 5: 16.45 - 19.75 (Email Draft)
    const s5 = document.getElementById('s5');
    const s5o = sceneEnvelope(t, 16.45, 19.75, 0.42);
    s5.style.opacity = s5o;
    const f5in = easeOut(inv(t, 16.5, 17.15));
    document.getElementById('s5-frame').style.transform = 'translateY(' + lerp(24, 0, f5in) + 'px)';
    const z5 = lerp(1.0, 1.055, easeInOut(inv(t, 17.1, 19.3)));
    const ty5 = lerp(0, -14, easeInOut(inv(t, 17.1, 19.3)));
    document.getElementById('s5-img').style.transform = 'scale(' + z5.toFixed(4) + ') translateY(' + ty5.toFixed(2) + 'px)';
    const sp5 = Math.min(easeOut(inv(t, 17.4, 17.9)), 1 - easeOut(inv(t, 19.15, 19.6)));
    document.getElementById('s5-spot').style.opacity = sp5;
    document.getElementById('s5-spot').style.transform = 'scale(' + z5.toFixed(4) + ') translateY(' + ty5.toFixed(2) + 'px)';

    // Scene 6: 19.45 - 22.0 (Outro)
    const s6 = document.getElementById('s6');
    const s6in = easeOut(inv(t, 19.45, 20.05));
    const s6out = t > 21.65 ? 1 - easeInOut(inv(t, 21.65, 22.0)) : 1;
    s6.style.opacity = t < 19.4 ? 0 : Math.min(s6in, s6out);
    document.getElementById('s6-logo').style.transform = 'scale(' + lerp(0.85, 1, s6in) + ')';
    const r6 = easeOut(inv(t, 19.8, 20.4));
    document.getElementById('s6-repo').style.opacity = r6;
    document.getElementById('s6-repo').style.transform = 'translateY(' + lerp(16, 0, r6) + 'px)';
  };
  window.setTime(0);
</script>
</body>
</html>`;
}

function generateAmbientAudio(wavPath) {
  // Subtle warm chord pad + soft scene transition chimes (pure Python stdlib, deterministic).
  const py = `
import math, struct, wave
sr = 44100
dur = ${DURATION}
n = int(sr * dur)
# Warm major-9 chord progression (Cadd9 -> G6 -> Am9 -> Fmaj7)
chords = [
  (0.0, 5.5, [261.63, 329.63, 392.00, 493.88, 587.33]),
  (5.5, 11.0, [196.00, 293.66, 392.00, 493.88, 659.25]),
  (11.0, 16.5, [220.00, 261.63, 329.63, 392.00, 493.88]),
  (16.5, 22.0, [174.61, 261.63, 329.63, 392.00, 523.25]),
]
chimes = [(0.15, 523.25), (3.55, 659.25), (7.85, 783.99), (12.2, 659.25), (16.6, 783.99), (19.6, 1046.50)]
buf = bytearray(n * 2)
for i in range(n):
    t = i / sr
    # Master fade in/out
    env = min(1.0, t / 0.8) * min(1.0, max(0.0, (dur - t) / 1.0))
    val = 0.0
    for s, e, freqs in chords:
        if s - 0.8 <= t <= e + 0.8:
            ce = min(1.0, max(0.0, (t - (s - 0.8)) / 1.2)) * min(1.0, max(0.0, ((e + 0.8) - t) / 1.2))
            for idx, f in enumerate(freqs):
                w = 0.022 / (1 + idx * 0.25)
                val += ce * w * (math.sin(2 * math.pi * f * t) + 0.2 * math.sin(4 * math.pi * f * t))
    for ct, cf in chimes:
        dt = t - ct
        if 0.0 <= dt < 0.7:
            cenv = math.exp(-dt * 6.5) * min(1.0, dt / 0.012)
            val += cenv * 0.045 * math.sin(2 * math.pi * cf * dt)
    sample = max(-0.85, min(0.85, val * env))
    struct.pack_into('<h', buf, i * 2, int(sample * 32767))
with wave.open(${JSON.stringify(wavPath)}, 'wb') as wf:
    wf.setnchannels(1)
    wf.setsampwidth(2)
    wf.setframerate(sr)
    wf.writeframes(buf)
`;
  execFileSync('python3', ['-c', py], {stdio: 'inherit'});
}

async function renderLanguage(browser, lang, wavPath) {
  const htmlPath = path.join(TMP_DIR, `intro-${lang}.html`);
  fs.writeFileSync(htmlPath, buildHtml(lang));

  const rawMp4 = path.join(TMP_DIR, `raw-${lang}.mp4`);
  const finalMp4 = path.join(MEDIA_DIR, `open-meeting-agent-intro-${lang}.mp4`);
  const palettePng = path.join(TMP_DIR, `palette-${lang}.png`);
  const finalGif = path.join(MEDIA_DIR, `open-meeting-agent-demo-${lang}.gif`);

  const context = await browser.newContext({viewport: {width: WIDTH, height: HEIGHT}, deviceScaleFactor: 1});
  const page = await context.newPage();
  await page.goto('file://' + htmlPath);
  await page.evaluate(() => document.fonts.ready);

  // Stream high-quality JPEG frames directly into ffmpeg (4x faster than PNG encoding)
  const ff = spawn('ffmpeg', [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', '-',
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-preset', 'medium',
    '-crf', '20',
    '-movflags', '+faststart',
    rawMp4
  ], {stdio: ['pipe', 'ignore', 'pipe']});

  let ffErr = '';
  ff.stderr.on('data', d => { ffErr += d.toString(); });

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    await page.evaluate(sec => window.setTime(sec), t);
    const frame = await page.screenshot({type: 'jpeg', quality: 96});
    if (!ff.stdin.write(frame)) {
      await new Promise(resolve => ff.stdin.once('drain', resolve));
    }
  }
  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${ffErr}`)));
  });
  await context.close();

  // Mux ambient audio into final MP4
  execFileSync('ffmpeg', [
    '-y',
    '-i', rawMp4,
    '-i', wavPath,
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-shortest',
    '-movflags', '+faststart',
    finalMp4
  ], {stdio: 'pipe'});

  // Generate crisp, lightweight 2-pass palette GIF (720px wide, 7 fps, 96 colors) for fast GitHub README loading (<5MB)
  const vf = 'fps=7,scale=720:-1:flags=lanczos';
  execFileSync('ffmpeg', [
    '-y',
    '-i', rawMp4,
    '-vf', `${vf},palettegen=max_colors=96:stats_mode=diff`,
    palettePng
  ], {stdio: 'pipe'});
  execFileSync('ffmpeg', [
    '-y',
    '-i', rawMp4,
    '-i', palettePng,
    '-lavfi', `${vf}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`,
    '-loop', '0',
    finalGif
  ], {stdio: 'pipe'});

  const mp4MB = (fs.statSync(finalMp4).size / 1024 / 1024).toFixed(2);
  const gifMB = (fs.statSync(finalGif).size / 1024 / 1024).toFixed(2);
  console.log(`Generated ${lang}: MP4=${mp4MB}MB (${finalMp4}), GIF=${gifMB}MB (${finalGif})`);
}

const wavPath = path.join(TMP_DIR, 'ambient.wav');
generateAmbientAudio(wavPath);

const onlyLang = process.argv.find(a => a.startsWith('--lang='))?.split('=')[1];
const langs = onlyLang ? [onlyLang] : ['en', 'zh-TW'];

const browser = await chromium.launch({channel: 'chrome', headless: true});
try {
  for (const lang of langs) {
    await renderLanguage(browser, lang, wavPath);
  }
} finally {
  await browser.close();
}
