import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {main} from '../../scripts/install.js';

test('portable skill installs in an Antigravity workspace and its local CLI bridge runs doctor',async t=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'om-antigravity-'));
  t.after(()=>fs.rmSync(home,{recursive:true,force:true}));
  const root=fileURLToPath(new URL('../../',import.meta.url));
  const parent=path.join(home,'.agents','skills');
  assert.equal(await main(['--target','codex','--skills-dir',parent,'--skip-audio'],{
    repoRoot:root,home,env:{OPENMEETING_HOME:home},io:{log:()=>{},error:()=>{}},
  }),0);
  const skill=path.join(parent,'openmeeting');
  assert.ok(fs.readFileSync(path.join(skill,'SKILL.md'),'utf8').startsWith('---'));
  const runtime=JSON.parse(fs.readFileSync(path.join(skill,'runtime.json'),'utf8'));
  assert.equal(path.resolve(runtime.repoRoot),path.resolve(root));
  if(process.platform==='win32'){
    const powershell=path.join(process.env.SystemRoot || 'C:/Windows','System32/WindowsPowerShell/v1.0/powershell.exe');
    const result=spawnSync(powershell,['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(skill,'scripts/openmeeting.ps1'),'doctor'],{
      env:{...process.env,OPENMEETING_HOME:home},encoding:'utf8',timeout:30000,windowsHide:true,
    });
    assert.equal(result.status,0,result.stderr || result.stdout);
    assert.match(result.stdout,/CHROME|chrome|Chrome/);
  }
});
