import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright-core';
import { startLiveServer } from '../../src/workspace/server.js';
import { Vanish } from '../../src/workspace/vanish.js';

const python = process.env.VANISH_TEST_PYTHON;
test('camera commands reject unexpected arguments and concurrent changes', async () => {
  const service = new Vanish(os.tmpdir());
  const json = (_, status) => status;
  for (const input of [null, {}, {action:'show',host:'remote'}, {action:'start',index:'--synthetic'},
    {action:'start',index:-1}, {action:'start',index:256}, {action:'toggle'}]) {
    assert.equal(await service.handle(input,json),400);
  }
  service.busy = true;
  assert.equal(await service.handle({action:'hide'}, json),409);
});

test('Windows vanish camera through workspace, worker and output', { skip:!python, timeout:220000 }, async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(),'vanish-'));
  const meetingsDir = path.join(home, 'meetings');
  fs.mkdirSync(meetingsDir);
  const memory = process.platform !== 'win32';
  const vanish = new Vanish(home, { python:memory ? python : undefined, synthetic:true, memory });
  const live = await startLiveServer({ meetingsDir, port:0, vanish });
  t.after(async () => {
    await live.shutdown();
    fs.rmSync(home, {recursive:true,force:true});
  });
  const invalid = await fetch(live.url+'/api/vanish', {method:'POST',headers:{
    origin:'https://example.com','Content-Type':'application/json'},body:'{"action":"start","index":0}'});
  assert.equal(invalid.status,403);
  const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'});
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(20000);
  await page.goto(live.url);
  await page.click('#open-settings');
  await page.click('#vanish summary');
  const click = action => page.click('[data-vanish="'+action+'"]');
  const state = value => page.waitForSelector('#vanish[data-state="'+value+'"]');
  async function read(mode) {
    if (!memory) await promisify(execFile)(python,['test/windows/read_camera.py',mode],{timeout:15000});
  }
  if (!memory) {
    await click('install');
    await page.waitForSelector('#vanish[data-state="idle"]',{timeout:120000});
    assert.ok(vanish.installed());
    const list = await promisify(execFile)(vanish.python, ['-I','scripts/vanish.py','--list']);
    assert.ok(!Object.values(JSON.parse(list.stdout)).some(name => /OBS Virtual/i.test(name)));
  }
  await click('list');
  await page.check('#vanish-options input[value=gesture]');
  await page.check('#vanish-options input[value=shortcuts]');
  await page.check('#vanish-options input[value=outline]');
  await click('start');
  await state('covered');
  await read('black');
  await click('capture');
  await state('review');
  assert.ok(await page.locator('#vanish canvas').evaluate(c=>c.getContext('2d').getImageData(10,10,1,1).data[1]>110));
  await read('black');
  const stale = await fetch(live.url+'/api/vanish', {method:'POST',headers:{
    origin:live.url,'Content-Type':'application/json'},body:'{"action":"approve","revision":"old"}'});
  assert.equal(stale.status,409);
  await click('approve');
  await state('hidden');
  await read('hidden');
  page.once('dialog', d=>d.dismiss());
  await click('show');
  await state('hidden');
  page.once('dialog', d=>d.accept());
  await click('show');
  await state('visible');
  await page.waitForFunction(() => document.querySelector('#vanish-engine').textContent.includes('AI 就緒'));
  const preview = channel => page.waitForFunction(c =>
    document.querySelector('#vanish canvas').getContext('2d').getImageData(80,60,1,1).data[c] > 120, channel);
  await preview(0);
  await read('live');
  await page.click('#close-settings');
  await page.click('#vanish-quick');
  await page.click('#open-settings');
  await state('hidden');
  await preview(1);
  await read('hidden');
  await click('stop');
  await state('idle');
  assert.equal(vanish.child,null);
  assert.deepEqual(errors,[]);
});

test('hide waits for a pending preview and is sent exactly once', async () => {
  const service = new Vanish(os.tmpdir());
  service.child = {};
  const calls = [];
  let release;
  service.request = async command => {
    calls.push(command);
    if (command === 'preview') {
      await new Promise(resolve => { release = resolve; });
      return { state:'visible', epoch:1 };
    }
    return { state:'hidden', epoch:2 };
  };
  const read = service.handle({ action:'preview' }, data => data);
  const hide = service.handle({ action:'hide' }, data => data);
  assert.deepEqual(calls, ['preview']);
  release();
  assert.equal((await read).state, 'visible');
  assert.equal((await hide).state, 'hidden');
  assert.deepEqual(calls, ['preview','hide']);
});

test('an external transition invalidates a stale show request', async () => {
  const service = new Vanish(os.tmpdir());
  service.child = {};
  let epoch = 1;
  service.request = async () => ({ state:'hidden', epoch });
  const {revision} = await service.handle({action:'status'}, data=>data);
  epoch = 3;
  await service.handle({action:'preview'}, data=>data);
  assert.equal(await service.handle({action:'show',revision}, (_,code)=>code), 409);
});
