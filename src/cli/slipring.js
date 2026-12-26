import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const actions = new Set(['status', 'toggle', 'mute', 'retake']);

export async function controlSlipring({ env, out, err }, args, run = execute, platform = process.platform) {
  const [action = 'status'] = args;
  if (args.length > 1 || !actions.has(action)) {
    err('用法：openmeeting slipring [status|toggle|mute|retake]');
    return 1;
  }
  const host = env.OPENMEETING_SLIPRING_HOST;
  // SSH evaluates the remote command with a shell. Only send fixed, allowlisted words.
  if (host && !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(host)) {
    err('OPENMEETING_SLIPRING_HOST 請填 SSH 設定中的主機別名。');
    return 1;
  }
  if (!host && platform !== 'linux') {
    err('Slipring 需要 Linux，請設定 OPENMEETING_SLIPRING_HOST 指向 Linux SSH 主機。');
    return 1;
  }
  const file = host ? 'ssh' : 'slipring';
  const params = host
    ? ['-T', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=yes', host, 'slipring', action]
    : [action];
  try {
    const { stdout, stderr } = await run(file, params, { env, timeout: 12000, windowsHide: true });
    if (stderr.trim()) err(stderr.trim());
    if (stdout.trim()) out(stdout.trim());
    out(`SLIPRING_ACTION=${action}`);
    if (action === 'toggle') out('隱身不會關閉麥克風。');
    return 0;
  } catch (error) {
    err(error.code === 'ENOENT' ? `找不到 ${file}，請確認已安裝並加入 PATH。`
      : error.killed ? 'Slipring 逾時，請先用 status 確認狀態再操作。'
      : error.stderr?.trim() || error.message);
    return 1;
  }
}
