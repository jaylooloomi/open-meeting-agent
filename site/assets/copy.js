const button = document.querySelector('[data-copy]');
const promptText = document.getElementById('prompt');
const feedback = document.querySelector('.quick-start [role=status]');
const chinese = document.documentElement.lang.startsWith('zh');
button.hidden = false;
button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(promptText.textContent);
    feedback.textContent = chinese ? '已複製，貼到你的 Agent 對話即可。' : 'Copied. Paste it into your agent chat.';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(promptText);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    feedback.textContent = chinese ? '已選取提示詞，請手動複製。' : 'Prompt selected. Copy it manually.';
  }
});
