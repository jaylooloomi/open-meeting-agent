import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const actions = new Set(['status', 'toggle', 'mute', 'retake']);

export async function controlSlipring({ env, out, err }, args, run = execute, platform = process.platform) {
  const json = args.at(-1) === '--json';
  if (json) args = args.slice(0, -1);
  const [action = 'status'] = args;
  if ((json && action !== 'status') || args.length > 1 || !actions.has(action)) {
    err('用法：openmeeting slipring [status [--json]|toggle|mute|retake]');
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
    if (json) {
      // Upstream only exposes text via CLI. Never infer privacy state from unfamiliar output.
      const [header, ...warnings] = stdout.trim().split(/\r?\n/);
      const match = /^(STARTING|PRESENT|VANISHING|GONE|ARRIVING), mic (live|muted), (\d+(?:\.\d+)?) pictures a second$/.exec(header);
      if (!match || !Number.isFinite(Number(match[3]))) {
        err('無法辨識 Slipring 狀態，請用 openmeeting slipring status 查看原始輸出。');
        return 1;
      }
      out(JSON.stringify({ state: match[1], micMuted: match[2] === 'muted', fps: Number(match[3]), warnings }));
      return 0;
    }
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
