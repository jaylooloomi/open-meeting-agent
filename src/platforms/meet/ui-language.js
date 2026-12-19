/** Meet interface language only; caption recognition/display are separate settings. */
export function normalizeUiLanguage(value='zh-TW') {
  if(/^(?:en|en-US)$/i.test(value))return 'en-US';
  if(/^(?:zh-TW|zh-Hant|zh-Hant-TW)$/i.test(value))return 'zh-TW';
  throw new Error('OPENMEETING_UI_LANG must be zh-TW, en, or en-US');
}
export function meetUiLanguage(value){return normalizeUiLanguage(value)==='en-US'?'en':'zh-TW';}
