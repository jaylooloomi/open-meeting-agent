import test from 'node:test';
import assert from 'node:assert/strict';
import { controlSlipring } from '../../src/cli/slipring.js';
import { main } from '../../src/cli/cli.js';

function fixture(host) {
  const lines = [], calls = [];
  const io = { env: { OPENMEETING_SLIPRING_HOST: host }, out: s => lines.push(s), err: s => lines.push(s) };
  const run = async (...args) => {
    calls.push(args);
    return { stdout: 'visible, mic live\n', stderr: '' };
  };
  return { io, lines, calls, run };
}

test('default reads local status and preserves microphone state', async () => {
  const { io, run, calls, lines } = fixture();
  assert.equal(await controlSlipring(io, [], run, 'linux'), 0);
  assert.deepEqual(calls[0].slice(0, 2), ['slipring', ['status']]);
  assert.equal(lines[0], 'visible, mic live');
});

test('Windows sends exactly one whitelisted action via noninteractive SSH', async () => {
  for (const action of ['toggle', 'mute', 'retake', 'status']) {
    const { io, run, calls } = fixture('studio');
    assert.equal(await controlSlipring(io, [action], run, 'win32'), 0);
    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], 'ssh');
    assert.ok(calls[0][1].includes('BatchMode=yes'));
    assert.deepEqual(calls[0][1].slice(-3), ['studio', 'slipring', action]);
  }
});

test('reject unsafe targets, extra arguments and unsupported actions before execution', async () => {
  for (const [host, args] of [['-V', []], ['a b', []], ['studio', ['toggle;id']], ['studio', ['mute','mute']], [undefined, []]]) {
    const { io, run, calls } = fixture(host);
    assert.equal(await controlSlipring(io, args, run, 'win32'), 1);
    assert.equal(calls.length, 0);
  }
  const { io, lines } = fixture();
  assert.equal(await main(['slipring', 'toggle', '--json'], io), 1);
  assert.match(lines[0], /用法/);
});

test('propagate upstream rejection without retrying a toggle', async () => {
  const { io, lines } = fixture();
  let count = 0;
  const fail = async () => { count++; throw Object.assign(new Error(), { stderr: 'Not now' }); };
  assert.equal(await controlSlipring(io, ['toggle'], fail, 'linux'), 1);
  assert.equal(count, 1);
  assert.deepEqual(lines, ['Not now']);
});

test('JSON status keeps warnings and distinguishes invisibility from microphone mute', async () => {
  const { io, lines } = fixture('studio');
  const run = async (_, params) => {
    assert.equal(params.at(-1), 'status');
    return { stdout: 'GONE, mic live, 29.8 pictures a second\r\nCamera stopped.\r\n', stderr: '' };
  };
  assert.equal(await controlSlipring(io, ['status', '--json'], run), 0);
  assert.deepEqual(lines.map(line => JSON.parse(line)), [
    { state: 'GONE', micMuted: false, fps: 29.8, warnings: ['Camera stopped.'] },
  ]);
});

test('unrecognized status never reports false privacy assurances', async () => {
  const { io, lines, run } = fixture();
  assert.equal(await controlSlipring(io, ['status', '--json'], run, 'linux'), 1);
  assert.match(lines[0], /無法辨識/);
});
