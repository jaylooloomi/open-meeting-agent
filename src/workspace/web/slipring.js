(() => {
  const panel = document.getElementById('slipring');
  if (!panel || panel.hidden) return;
  const { t } = window.DuckI18n;
  const status = panel.querySelector('[role=status]');
  const buttons = panel.querySelectorAll('button');
  const confirmations = {
    mute: '這可能會開啟麥克風。確定切換？',
    toggle: '這可能會讓你現身。確定切換？',
    retake: '請在 30 秒內離開鏡頭。確定重拍？',
  };
  const states = { STARTING:'啟動中', PRESENT:'現身', GONE:'隱身', VANISHING:'隱身中', ARRIVING:'現身中' };
  let busy = false;
  let timer;
  function reset() {
    clearTimeout(timer);
    status.textContent = t('請先查詢裝置狀態');
    for (const button of buttons) button.disabled = busy || button.dataset.slip !== 'status';
  }
  panel.closest('dialog').addEventListener('close', reset);
  async function request(action, background = false) {
    if (busy || (confirmations[action] && !window.confirm(t(confirmations[action])))) return;
    busy = true;
    clearTimeout(timer);
    for (const button of buttons) button.disabled = true;
    if (!background) status.textContent = t('查詢中…');
    let ready = false;
    try {
      const response = await fetch('/api/slipring', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }), signal: AbortSignal.timeout(26000),
      });
      if (!response.ok) throw new Error();
      const data = await response.json();
      ready = ['GONE', 'PRESENT'].includes(data.state);
      status.textContent = [
        new Date().toLocaleTimeString(), t(states[data.state]),
        t(data.micMuted ? '虛擬麥克風已靜音' : '虛擬麥克風收音中'),
        data.fps + ' FPS', ...data.warnings,
      ].join(' · ');
      timer = setTimeout(() => request('status', true), ready ? 5000 : 1000);
    } catch {
      status.textContent = t('狀態未知，請檢查 Slipring 連線並重新查詢。');
    } finally {
      busy = false;
      for (const button of buttons) button.disabled = !ready && button.dataset.slip !== 'status';
      if (!panel.closest('dialog').open) reset();
    }
  }
  for (const button of buttons) button.onclick = () => request(button.dataset.slip);
})();
