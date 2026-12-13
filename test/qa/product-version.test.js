import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {browserCase} from './harness.js';

for(const width of [1920,390])test(`BRAND version matches running package below Open Meeting Agent without overlap ${width}`,{timeout:15000},t=>browserCase(t,async({page,app,dir})=>{
 const expected='v'+JSON.parse(fs.readFileSync('package.json','utf8')).version;
 await page.goto(app.url);const version=page.getByText(expected,{exact:true});await version.waitFor();
 const positions=[];
 for(const theme of ['light','dark']){
  await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
  const title=page.getByText('Open Meeting Agent',{exact:true});
  const name=await title.boundingBox(),label=await version.boundingBox();
  assert.ok(label.y>=name.y+name.height-1&&Math.abs(label.x-name.x)<=1&&label.x+label.width<=width);
  assert.ok(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'product name must not be clipped');
  positions.push({name,label});await page.screenshot({path:path.join(dir,`product-version-${theme}.png`),fullPage:true});
 }
 assert.deepEqual(positions[0],positions[1]);
 assert.ok(!(await page.content()).includes('__OPENMEETING_VERSION__'));
},{viewport:{width,height:930}}));
