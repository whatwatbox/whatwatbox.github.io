import {watchReception} from './reception.js?v=20261225';

try {
  const response = await fetch(new URL('./prize-config.json', import.meta.url), {cache: 'no-store'});
  if (!response.ok) throw Error('Reception configuration unavailable');
  watchReception(await response.json());
} catch {
  document.querySelectorAll('[data-reception-status]').forEach(el => { el.textContent = '受付状況は投稿ページでご確認ください'; });
}
