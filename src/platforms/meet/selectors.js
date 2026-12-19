/**
 * Every Google Meet selector and text matcher lives here, so a Meet UI change is patched in
 * exactly one place. Stable attributes are preferred; label fallbacks support English
 * and Traditional Chinese interfaces independently of caption recognition language.
 *
 * - `SEL`: CSS selectors. Arrays are tried in order; plain strings are a single selector.
 * - `TEXT`: substring matchers, compared against text normalized with {@link normalizeText}.
 *
 * Browser-side code (src/capture/page/*.js) cannot import this module; pass it
 * {@link serializableSel}() and `TEXT` as arguments instead.
 * @module meet/selectors
 */

/**
 * Text matchers (substrings of the normalized page / button text).
 *
 * Deviations from spec 5.5 (each one fixes a real-Meet failure mode):
 * - joinCtas: 'Switch here' removed. Meet shows it next to 'Join here too' when the bot
 *   profile's Google account is already in the call on another device; clicking it MOVES the
 *   call to the bot and drops that other device (the user) from their own meeting.
 * - denied: 'Ask to join again' moved to `deniedFallback`. It is a button label, not a denial
 *   statement, and is checked after `lobbyTimeout`, so a "no one responded" screen offering
 *   that button is reported as lobby_timeout, not denied.
 * - ended: more end-screen wordings. alone / switchHere: new.
 */
export const TEXT = {
  joinCtas: ['Join now', 'Ask to join', 'Join here too', 'Join anyway', 'Ask to join anyway', 'Join the call now'],
  continueWithoutDevices: ['Continue without microphone and camera', 'Continue without microphone', 'Continue without camera'],
  lobby: ['Asking to be let in', "You'll join the call when someone lets you in", 'Please wait until a meeting host brings you into the call', 'Waiting for the host to join', 'Waiting for the host to let you in'],
  denied: ['denied your request to join', 'request to join was denied', 'You were denied', "weren't allowed to join", 'not allowed to join'],
  /** Weak denial marker: DENIED only when no lobbyTimeout text matched (classify rule 5b). */
  deniedFallback: ['Ask to join again'],
  lobbyTimeout: ['No one responded to your request to join', 'No one has responded to your request to join'],
  blocked: ["You can't join this video call", "You can't join this meeting", 'There is a problem connecting to this video call'],
  notFound: ['Check your meeting code', 'Invalid video call name', 'Your meeting code has expired', "The meeting code you entered doesn't work", 'Meeting not found'],
  ended: ["You've been removed from the meeting", 'The call ended because everyone left', 'Your host ended the meeting for everyone', 'Meeting ended', 'Call ended', 'You left the meeting',
    "You've left the meeting", 'ended the meeting for everyone', 'call has ended', 'meeting has ended'],
  reconnecting: ['Trying to reconnect', 'You lost your network connection', 'Reconnecting'],
  dismiss: ['Got it', 'Dismiss', 'Stay in the call'],
  /** In-call hints that nobody else is here (used only while the participant count is unreadable). */
  alone: ["You're the only one here", 'No one else is here'],
  /** Prejoin button that would take the call over from the account's other device: never clicked. */
  switchHere: ['Switch here'],
};

// Meet UI text fallbacks. These do not select the caption recognition language.
for(const [key,labels] of Object.entries({
 joinCtas:['立即加入','要求加入','提出加入要求','同時在這裡加入','仍要加入','仍要提出加入要求'],
 continueWithoutDevices:['不使用麥克風和攝影機繼續','不使用麥克風繼續','不使用攝影機繼續'],
 lobby:['正在要求加入','正在提出加入要求','等待主持人加入','等待主持人允許你加入','等待主持人允許您加入'],
 denied:['拒絕你的加入要求','拒絕您的加入要求','你的加入要求遭到拒絕','你的加入要求已遭拒絕','不允許你加入'],
 deniedFallback:['再次要求加入','再次提出加入要求'],
 lobbyTimeout:['沒有人回應你的加入要求','沒有人回應您的加入要求'],
 blocked:['你無法加入這場視訊通話','你無法加入這場會議','無法連線至這場視訊通話'],
 notFound:['檢查會議代碼','無效的視訊通話名稱','會議代碼已過期','找不到會議'],
 ended:['你已遭移出會議','你已離開會議','你已退出會議','會議已結束','通話已結束','主持人已結束所有人的會議'],
 reconnecting:['正在重新連線','網路連線中斷','嘗試重新連線'],
 dismiss:['知道了','關閉','繼續留在通話中','留在通話中'],
 alone:['只有你在這裡','只有你在通話中','只有你一個人','沒有其他人在這裡'],
 switchHere:['切換至這裡','切換到這裡'],
}))TEXT[key].push(...labels);
TEXT.deviceInvitation=['Do you want people to hear you in the meeting?','你要讓會議中的其他人聽到你的聲音嗎？','要讓會議中的其他人聽到你的聲音嗎？'];

/** CSS selectors (lists are tried in order). */
export const SEL = {
  nameInput: ['input[type="text"][aria-label="Your name"]', 'input[jsname][type="text"]:not([aria-hidden="true"])', 'input[placeholder*="name" i]', '[aria-label*="你的名稱"]','[aria-label*="您的名稱"]'],
  micOff: ['[aria-label*="Turn off microphone"]', '[aria-label*="關閉麥克風"]'],
  camOff: ['[aria-label*="Turn off camera"]', '[aria-label*="關閉攝影機"]'],
  leave: ['button[jsname="CQylAd"]', 'button[aria-label="Leave call"]', '[aria-label*="退出通話"]','[aria-label*="離開通話"]','[aria-label*="離開會議"]'],
  captionsTurnOn: ['button[aria-label="Turn on captions"]', 'button[aria-label="Captions and translation"]', '[aria-label*="開啟字幕"]','[aria-label*="字幕和翻譯"]'],
  captionsTurnOff: ['button[aria-label="Turn off captions"]', '[aria-label*="關閉字幕"]'],
  participantTile: '[data-participant-id]',
  selfName: '[data-self-name]',
  avatarCount: '[data-avatar-count]',
  peopleButton: 'button[aria-label^="People"],button[aria-label^="參與者"],button[aria-label^="顯示所有人"]',
  moreOptions: ['button[aria-label="More options"]', '[aria-label*="更多選項"]'],
  settingsMenuItemText: 'Settings',
  settingsMenuItemTexts:['Settings','設定'],
  captionsSettingsTabTexts:['Captions','字幕'],
  captionsSettingsTab: ['button[aria-label="Captions"]', '[role="tab"][aria-label="字幕"]', 'button[aria-label="字幕"]'],
  /**
   * Settings > Captions list item. Function-valued, so it is dropped by serializableSel().
   * @param {string} code caption language code, e.g. 'cmn-Hant-TW'
   */
  captionLangItem: (code) => fillLangCode('li[data-value="{code}"]', code),
  /**
   * Addition to spec 5.5 (verified Sep-Oct 2026 Meet DOM): while captions are on, the caption
   * bar shows a "Meeting language" combobox; clicking it opens a `[role=listbox]`.
   */
  captionLangCombobox: ['[role="combobox"][aria-label="Meeting language"]', '[role="combobox"][aria-label="會議語言"]'],
  /**
   * Options of that listbox, as templates: `{code}` stands for the BCP-47 caption language code
   * (`data-value`, e.g. "cmn-Hant-TW"). Plain strings so the list stays serializable; fill it
   * with {@link captionLangOptionSelectors}.
   */
  captionLangOption: ['li[role="option"][data-value="{code}"]', '[role="option"][data-value="{code}"]'],
  closeDialog: ['button[aria-label="Close dialog"]', 'button[aria-label="Close dialogue"]', '[aria-label*="關閉對話方塊"]','[aria-label*="關閉對話框"]'],
  captionRegion: ['[role="region"][aria-label="Captions"]', 'div[role="region"][tabindex="0"]', '.vNKgIf', '[role="region"][aria-label="字幕"]'],
  captionBlock: '.nMcdL',
  captionSpeaker: '.NWpY1d',
  captionText: '.ygicle',
};

// Typographic apostrophes/quotes that Meet uses in its UI strings (’ ‘ ‛ ʼ).
const APOSTROPHES = /[‘’‛ʼ]/g;
// Zero-width characters that would break substring matching.
const ZERO_WIDTH = /[​-‍⁠﻿]/g;

/**
 * Normalize UI text for matching: curly apostrophes → `'`, zero-width chars removed,
 * every whitespace run (incl. newlines and nbsp) collapsed to one space, trimmed.
 * @param {unknown} s
 * @returns {string} '' for null/undefined
 */
export function normalizeText(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(ZERO_WIDTH, '').replace(APOSTROPHES, "'").replace(/\s+/g, ' ').trim();
}

/**
 * Case-sensitive substring match of `text` against a list of matchers (both sides normalized).
 * @param {unknown} text
 * @param {readonly string[] | null | undefined} list
 * @returns {string | null} the first entry (in list order) contained in the text, else null
 */
export function matchAny(text, list) {
  if (!Array.isArray(list) || list.length === 0) return null;
  const hay = normalizeText(text);
  if (!hay) return null;
  for (const entry of list) {
    const needle = normalizeText(entry);
    if (needle && hay.includes(needle)) return entry;
  }
  return null;
}

/**
 * Replace every `{code}` in a selector template with `code`, escaped for a double-quoted CSS
 * attribute value (backslashes and double quotes), so an odd code cannot break the selector.
 * Self-contained, so it can also be inlined into browser-side code.
 * @param {string} template e.g. 'li[data-value="{code}"]'
 * @param {string} code
 * @returns {string}
 */
export function fillLangCode(template, code) {
  const escaped = String(code).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return String(template).split('{code}').join(escaped);
}

/**
 * Caption-language option selectors for `code`: `templates` (default `SEL.captionLangOption`)
 * filled with {@link fillLangCode}, in order. Empty for an empty/non-string code.
 * @param {string} code
 * @param {string|string[]} [templates]
 * @returns {string[]}
 */
export function captionLangOptionSelectors(code, templates = SEL.captionLangOption) {
  if (typeof code !== 'string' || !code) return [];
  const list = Array.isArray(templates) ? templates : [templates];
  return list.filter((t) => typeof t === 'string' && t).map((t) => fillLangCode(t, code));
}

/**
 * Deep copy of `SEL` (or any plain object) with every function-valued entry removed, so it can
 * be passed to `page.evaluate` / `addInitScript`.
 * @param {Record<string, any>} [sel=SEL]
 * @returns {Record<string, any>}
 */
export function serializableSel(sel = SEL) {
  return /** @type {Record<string, any>} */ (copyWithoutFunctions(sel));
}

/** @param {any} value */
function copyWithoutFunctions(value) {
  if (Array.isArray(value)) {
    return value.filter((v) => typeof v !== 'function').map(copyWithoutFunctions);
  }
  if (value && typeof value === 'object') {
    /** @type {Record<string, any>} */
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (typeof v !== 'function') out[k] = copyWithoutFunctions(v);
    }
    return out;
  }
  return value;
}
