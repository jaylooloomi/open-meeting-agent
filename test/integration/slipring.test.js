import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { startLiveServer } from '../../src/workspace/server.js';
import { slipringController } from '../../src/workspace/slipring.js';

async function setup(t, slipring) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'om-slipring-'));
  const meetingsDir = path.join(home, 'meetings');
  fs.mkdirSync(meetingsDir);
  const live = await startLiveServer({ port: 0, meetingsDir, slipring });
  t.after(async () => {
    await live.shutdown();
    fs.rmSync(home, { recursive: true, force: true });
  });
  return live.url;
}

function post(url, input, origin = url) {
  return fetch(url + '/api/slipring', {
    method: 'POST', headers: { origin, 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
}

test('disabled workspace never exposes Slipring commands', async t => {
  const url = await setup(t, null);
  assert.equal((await post(url, { action:'status' })).status, 404);
  assert.match(await (await fetch(url)).text(), /id="slipring" hidden/);
});

test('workspace rejects foreign origins, host overrides and overlapping actions', async t => {
  let release, started;
  const pending = new Promise(resolve => { started = resolve; });
  const calls = [];
  const url = await setup(t, slipringController({ OPENMEETING_SLIPRING_HOST:'studio' }, async (_, args) => {
    calls.push(args.at(-1));
    if (args.at(-1) === 'toggle') await new Promise(resolve => { release = resolve; started(); });
    return { stdout:'GONE, mic live, 30 pictures a second', stderr:'' };
  }));
  assert.equal((await post(url, { action:'mute' }, 'https://example.org')).status, 403);
  assert.equal((await post(url, { action:'mute', host:'other' })).status, 400);
  assert.equal((await post(url, { action:'quit' })).status, 400);
  const first = post(url, { action:'toggle' });
  await pending;
  try { assert.equal((await post(url, { action:'toggle' })).status, 409); }
  finally { release(); }
  assert.equal((await (await first).json()).micMuted, false);
  assert.deepEqual(calls, ['toggle', 'status']);
});

test('settings controls confirm device changes, refresh and fail closed on disconnect', async t => {
  let muted = false, gone = false, offline = false;
  const actions = [];
  const url = await setup(t, slipringController({ OPENMEETING_SLIPRING_HOST:'studio' }, async (_, args) => {
    if (offline) throw new Error('disconnected');
    const action = args.at(-1);
    if (action !== 'status') actions.push(action);
    if (action === 'mute') muted = !muted;
    if (action === 'toggle') gone = !gone;
    return { stdout: (gone ? 'GONE' : 'PRESENT') + ', mic ' + (muted ? 'muted' : 'live') + ', 30 pictures a second', stderr:'' };
  }));
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath:process.env.CHROME_PATH } : { channel:'chrome' });
  t.after(() => browser.close());
  const page = await browser.newPage();
  page.setDefaultTimeout(5000);
  await page.goto(url);
  await page.click('#open-settings');
  const button = action => page.locator('[data-slip="' + action + '"]');
  const read = text => page.locator('#slipring-status').filter({ hasText:text }).waitFor();
  for (const [language, label] of [['en','Check status'], ['ja','状態を確認'], ['ko','상태 확인'], ['zh-TW','查詢狀態']]) {
    await page.evaluate(value => window.DuckI18n.setLanguage(value), language);
    assert.equal(await button('status').textContent(), label);
  }
  assert.ok(await button('mute').isDisabled());
  await button('status').click();
  await read('虛擬麥克風收音中');
  page.once('dialog', dialog => dialog.dismiss());
  await button('mute').click();
  assert.deepEqual(actions, []);
  page.on('dialog', dialog => dialog.accept());
  await button('toggle').click();
  await read('隱身');
  await button('mute').click();
  await read('虛擬麥克風已靜音');
  await button('retake').click();
  await read('30 FPS');
  assert.deepEqual(actions, ['toggle', 'mute', 'retake']);
  offline = true;
  await page.locator('#slipring-status').filter({ hasText:'狀態未知' }).waitFor({ timeout: 9000 });
  assert.ok(await button('toggle').isDisabled());
});
