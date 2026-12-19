import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const read=file=>fs.readFileSync(new URL('../../'+file,import.meta.url),'utf8');

test('current distribution metadata identifies the custom commercial-notice license consistently',()=>{
  const expected='SEE LICENSE IN LICENSE';
  assert.equal(JSON.parse(read('package.json')).license,expected);
  assert.equal(JSON.parse(read('package-lock.json')).packages[''].license,expected);
  assert.equal(JSON.parse(read('integrations/claude-code/.claude-plugin/plugin.json')).license,expected);
  const license=read('LICENSE');
  assert.match(license,/^Open Meeting Agent Community License 1\.0/);
  assert.match(license,/Source: https:\/\/github.com\/jaylooloomi\/open-meeting-agent/);
  assert.match(license,/approval or a reply is not required/);
  assert.match(license,/within your own organization do not require notice/);
  assert.match(license,/Third-party material, dependencies and models/);
  assert.match(license,/Previously published releases through v0\.3\.17/);
});

test('the preserved legacy text is exactly the previously released MIT text',()=>{
  const digest=createHash('sha256').update(read('LICENSE-MIT-LEGACY').replace(/\r\n/g,'\n')).digest('hex');
  assert.equal(digest,'4fb1a4530b49352b62de9dd5244fd38155b460ba9eb4bf33ebd7816b5cd891d7');
  assert.match(read('LICENSE-MIT-LEGACY'),/^MIT License/);
});

test('READMEs keep all six inline badges and explain both current and previous licensing',()=>{
  for(const file of ['README.md','README.zh-TW.md']){
    const text=read(file),badges=text.match(/<p align="center"><a href="LICENSE">.*?<\/p>/)?.[0];
    assert.ok(badges);assert.equal((badges.match(/<img /g)||[]).length,6);
    assert.match(badges,/alt="Community license"/);assert.doesNotMatch(badges,/<br/);
    assert.ok(text.includes('docs/licensing.md'));assert.ok(text.includes('LICENSE-MIT-LEGACY'));
    assert.ok(text.includes('Antigravity'));
  }
});

test('Windows packaging includes both license texts without changing the existing application identity',()=>{
  const build=read('scripts/build-windows.js'),installer=read('installer/windows.iss');
  assert.match(build,/'LICENSE','LICENSE-MIT-LEGACY'/);
  assert.ok(build.includes("'licensing.md'"));
  assert.match(installer,/LicenseFile=\.\.\\LICENSE/);
  assert.ok(installer.includes('47E58D5A-13C9-41D9-B74B-52D4DD83FEE4'));
});
