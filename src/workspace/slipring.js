import { controlSlipring } from '../cli/slipring.js';

export function slipringController(env, run) {
  let pending = false;
  return async (input, json) => {
    if (!input || Object.keys(input).length !== 1 ||
        !['status', 'toggle', 'mute', 'retake'].includes(input.action)) {
      return json({ error: 'invalid_action' }, 400);
    }
    if (pending) return json({ error: 'busy' }, 409);
    pending = true;
    try {
      let result;
      const io = { env, out: line => { result = line; }, err: () => {} };
      if (input.action !== 'status' && await controlSlipring(io, [input.action], run)) {
        return json({ error: 'action_uncertain' }, 502);
      }
      // Only repeat read-only requests. A second toggle could expose a live device.
      if (await controlSlipring(io, ['status', '--json'], run)) {
        return json({ error: 'status_unknown' }, 502);
      }
      return json(JSON.parse(result));
    } finally {
      pending = false;
    }
  };
}
