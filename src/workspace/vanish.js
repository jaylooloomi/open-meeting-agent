import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const execute = promisify(execFile);
const worker = fileURLToPath(new URL('../../scripts/vanish.py', import.meta.url));
const requirements = path.join(path.dirname(worker), 'vanish-requirements.txt');
const options = { windowsHide: true, timeout: 180000 };
const actions = new Set(['status', 'preview', 'install', 'list', 'start', 'capture', 'approve', 'hide', 'show', 'stop']);

export class Vanish {
  constructor(home, { python, synthetic = false, memory = false } = {}) {
    this.home = home;
    this.dir = path.join(home, 'vanish-runtime-v2');
    this.python = python || path.join(this.dir, 'Scripts', 'python.exe');
    this.synthetic = synthetic;
    this.externalRuntime = Boolean(python);
    this.memory = memory;
    this.ready = path.join(this.dir, 'ready.txt');
  }

  installed() {
    return this.externalRuntime || (fs.existsSync(this.python) && fs.existsSync(this.ready) &&
      fs.readFileSync(this.ready, 'utf8') === fs.readFileSync(requirements, 'utf8'));
  }

  async install() {
    const uv = [path.join(this.home, 'tools', 'uv.exe'), path.join(os.homedir(), '.local/bin/uv.exe'),
      path.join(os.homedir(), '.cargo/bin/uv.exe')].find(file => fs.existsSync(file)) || 'uv';
    if (!fs.existsSync(this.python)) {
      await execute(uv, ['venv', '--no-project', '--python', '3.12', this.dir], options);
    }
    await execute(uv, ['pip', 'install', '--only-binary', ':all:', '--python', this.python, '-r', requirements], options);
    fs.copyFileSync(requirements, this.ready);
  }

  start(index, features = []) {
    const args = ['-I', worker, index];
    for (const feature of features) args.push('--' + feature);
    if (this.synthetic) args.push('--synthetic');
    if (this.memory) args.push('--memory');
    const child = spawn(this.python, args, { windowsHide:true, stdio:['pipe', 'pipe', 'ignore'] });
    this.child = child;
    const failed = () => {
      if (child !== this.child) return;
      this.child = null;
      this.waiter?.reject(new Error('camera_unavailable'));
    };
    child.on('error', failed);
    child.on('exit', failed);
    child.stdin.on('error', () => child.kill());
    createInterface({ input:child.stdout }).on('line', line => {
      if (child !== this.child) return;
      try { this.waiter?.resolve(JSON.parse(line)); }
      catch { this.waiter?.reject(new Error('protocol')); }
    });
  }

  async stop() {
    const child = this.child;
    if (!child) return;
    await new Promise(resolve => {
      const timer = setTimeout(() => child.kill(), 2500);
      child.once('close', () => { clearTimeout(timer); resolve(); });
      child.stdin.end('stop\n');
    });
  }

  async request(action) {
    let timer;
    try {
      return await new Promise((resolve, reject) => {
        this.waiter = { resolve, reject };
        timer = setTimeout(() => reject(new Error('timeout')), 15000);
        this.child.stdin.write(action + '\n');
      });
    } catch (error) {
      await this.stop();
      throw error;
    } finally {
      clearTimeout(timer);
      this.waiter = null;
    }
  }

  async handle(input, json) {
    const action = input?.action;
    const features = input?.features;
    if (features !== undefined && (action !== 'start' || !Array.isArray(features) || features.length > 3 ||
        features.some(item => !['outline','gesture','shortcuts'].includes(item)))) {
      return json({ error:'invalid_features' }, 400);
    }
    const needsRevision = action === 'approve' || action === 'show';
    if (!actions.has(action) || Object.keys(input).length !== (features ? 3 : action === 'start' || needsRevision ? 2 : 1) ||
        (needsRevision && typeof input.revision !== 'string') ||
        (action === 'start' && (!Number.isInteger(input.index) || input.index < 0 || input.index > 255))) {
      return json({ error:'invalid_action' }, 400);
    }
    // Never drop an explicit command behind another tab's periodic preview.
    const reading = action === 'status' || action === 'preview';
    if (this.reading && !reading) await this.reading;
    if (this.busy) return json({ error:'busy' }, 409);
    // A different tab may have retaken the room or hidden the camera since this preview.
    if (needsRevision && input.revision !== this.revision) return json({ error:'stale_preview' }, 409);
    this.busy = true;
    let finish;
    if (reading) this.reading = new Promise(resolve => { finish = resolve; });
    try {
      if (action === 'stop') {
        await this.stop();
        return json({ state:'idle' });
      }
      if (!this.child) {
        if (action === 'install') await this.install();
        if (!this.installed()) return json({ state:'setup' });
        if (action === 'list') {
          const cameras = this.synthetic ? { 0:'Test camera' } :
            JSON.parse((await execute(this.python, ['-I', worker, '--list'], { ...options, timeout:10000 })).stdout);
          return json({ state:'idle', cameras });
        }
        if (action !== 'start') return json({ state:'idle' });
        this.start(String(input.index), features);
      } else if (['start','list','install'].includes(action)) {
        return json({ error:'already_started' }, 409);
      }
      const command = action === 'show' ? 'show:' + this.epoch : action;
      const data = await this.request(action === 'start' ? 'status' : command);
      if (action === 'start' || data.epoch !== this.epoch) this.revision = randomUUID();
      this.epoch = data.epoch;
      return json({ ...data, revision:this.revision }, data.error ? 409 : 200);
    } catch {
      return json({ error:action === 'install' ? 'setup_failed' : 'camera_unavailable' }, 503);
    } finally {
      this.busy = false;
      this.reading = null;
      finish?.();
    }
  }
}
