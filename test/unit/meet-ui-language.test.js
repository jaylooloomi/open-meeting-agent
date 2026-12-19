import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getConfig} from '../../src/cli/config.js';
import {chromeArgs} from '../../src/capture/chrome.js';
import {parseMeetUrl} from '../../src/cli/url.js';
test('Meet UI language defaults to Traditional Chinese independently of caption recognition',()=>{
 const config=getConfig({OPENMEETING_CAPTION_LANG:'en-US'});
 assert.equal(config.uiLanguage,'zh-TW');assert.equal(config.captionLang,'en-US');
 assert.ok(chromeArgs({profileDir:'test-profile',port:9333}).includes('--lang=zh-TW'));
 assert.equal(new URL(parseMeetUrl('abc-defg-hij').url).searchParams.get('hl'),'zh-TW');
});
test('explicit Chinese and English Meet UI choices survive normalization',()=>{
 for(const language of ['zh-TW','en'])assert.equal(new URL(parseMeetUrl('https://meet.google.com/abc-defg-hij?hl='+language).url).searchParams.get('hl'),language);
 assert.equal(new URL(parseMeetUrl('abc-defg-hij',{uiLanguage:'en-US'}).url).searchParams.get('hl'),'en');
 assert.ok(chromeArgs({profileDir:'test-profile',port:9333,uiLanguage:'en'}).includes('--lang=en-US'));
 assert.equal(getConfig({OPENMEETING_UI_LANG:'en-US',OPENMEETING_CAPTION_LANG:'cmn-Hant-TW'}).uiLanguage,'en-US');
});
