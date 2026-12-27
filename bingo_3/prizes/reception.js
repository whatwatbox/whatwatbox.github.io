export function receptionState(config, now = Date.now()) {
  const deadline = Date.parse(config.closesAt);
  if (Number.isFinite(deadline) && now >= deadline) return 'closed';
  return config.accepting ? 'open' : 'preparing';
}

// An individually shared URL, not an authentication boundary. Google Forms
// independently stops all responses at the extended deadline.
export function receptionForPage(config, search = '') {
  const invite = new URLSearchParams(search).get('invite');
  if (invite === 'b7c0bca125c642d2a2154ac1ed313482') return {...config, accepting: true, closesAt: '2026-12-27T18:00:00+09:00', periodText: '個別受付締切：2026年12月27日 18:00（日本時間）'};
  if (invite === '7072e1f463304216a14065ee7568cc2d') return {...config, accepting: true, closesAt: '2026-12-27T15:00:00+09:00', periodText: '緊急受付締切：2026年12月27日 15:00（日本時間）'};
  const invited = invite === 'ef72b809cb6c4e8c964f274a37cf5ead';
  return invited ? {...config, accepting: true, closesAt: '2026-12-27T13:00:00+09:00', periodText: '個別受付締切：2026年12月27日 13:00（日本時間）'} : config;
}

export function applyReceptionAccess(root, state) {
  const open = state === 'open';
  const workspace = root.getElementById('submission-workspace');
  workspace.disabled = !open;
  workspace.inert = !open;
  workspace.setAttribute('aria-disabled', String(!open));
  const notice = root.getElementById('reception-notice');
  notice.hidden = open;
  notice.textContent = state === 'closed'
    ? 'このページの受付期限は終了しました。入力・修正、画像編集、フォームへの送信はできません。'
    : '現在、投稿を受け付けていません。このページでは入力・編集・送信できません。';
}

export function watchReception(config, {root = document, now = Date.now, schedule = setInterval, cancel = clearInterval, onChange = () => {}} = {}) {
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
    onChange(state);
  };
  update();
  const timer = schedule(update, 1000);
  return () => cancel(timer);
}
