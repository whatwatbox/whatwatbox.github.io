export function receptionState(config, now = Date.now()) {
  const deadline = Date.parse(config.closesAt);
  if (Number.isFinite(deadline) && now >= deadline) return 'closed';
  return config.accepting ? 'open' : 'preparing';
}

export function watchReception(config, {root = document, now = Date.now, schedule = setInterval, cancel = clearInterval} = {}) {
  const labels = {open: '受付中', closed: '受付終了', preparing: '受付準備中'};
  const messages = {open: '景品の投稿はこちらから。', closed: '景品の投稿受付は終了しました。', preparing: '景品の投稿受付は準備中です。'};
  let previous;
  const update = () => {
    const state = receptionState(config, now());
    if (state === previous) return;
    previous = state;
    root.querySelectorAll('[data-reception-status]').forEach(el => { el.textContent = labels[state]; });
    root.querySelectorAll('[data-reception-message]').forEach(el => { el.textContent = messages[state]; });
    root.querySelectorAll('[data-reception-period]').forEach(el => { el.textContent = config.periodText || ''; });
  };
  update();
  const timer = schedule(update, 1000);
  return () => cancel(timer);
}
