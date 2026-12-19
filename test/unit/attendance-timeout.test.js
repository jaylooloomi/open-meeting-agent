import {test} from 'node:test';
import assert from 'node:assert/strict';
import {TIMEOUT_DEFAULTS} from '../../src/cli/config.js';
import {createAttendanceTimeout} from '../../src/capture/attendance-timeout.js';

test('an initially empty call gets the full 15-minute arrival window',()=>{
  const update=createAttendanceTimeout(TIMEOUT_DEFAULTS);
  assert.equal(update({now:0}),null);
  assert.equal(update({now:900000,count:1}),null);
  assert.equal(update({now:960000,count:1}),null);
  assert.equal(update({now:1799999,count:1}),null);
  assert.equal(update({now:1800000,count:1}),'no_one_joined');
});

test('a late arrival and a return during the 60-second countdown reset the clock',()=>{
  const update=createAttendanceTimeout(TIMEOUT_DEFAULTS);
  assert.equal(update({now:0,count:1}),null);
  assert.equal(update({now:899999,count:2}),null);
  assert.equal(update({now:900000,count:1}),null);
  assert.equal(update({now:959999,count:2}),null);
  assert.equal(update({now:960000,count:1}),null);
  assert.equal(update({now:1019999,count:1}),null);
  assert.equal(update({now:1020000,count:1}),'alone');
});

test('unknown attendance breaks continuity and a tile-only observation has a longer grace period',()=>{
  const update=createAttendanceTimeout(TIMEOUT_DEFAULTS);
  assert.equal(update({now:0,tileOnly:true}),null);
  assert.equal(update({now:900000,tileOnly:true}),null);
  update({now:901000,count:2});
  update({now:902000,count:1});
  assert.equal(update({now:970000}),null);
  assert.equal(update({now:970001,count:1}),null);
  assert.equal(update({now:980000,tileOnly:true}),null);
  assert.equal(update({now:1279999,tileOnly:true}),null);
  assert.equal(update({now:1280000,tileOnly:true}),'alone');
});
