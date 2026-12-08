import {normalizeReceiptCode} from '../receipt-core.js?v=20261208-prefill';
export const PUBLIC_CATALOG_URL='https://watbox.net/bingo_3/catalog/public-catalog.json';
export async function findDebugPrize(data,value){
  const code=normalizeReceiptCode(value);
  if(!/^deb60000[a-f0-9]{16}00000000$/.test(code))throw Error('テスト用の受取コードをご入力ください。本番コードと旧テストコードは利用できません。');
  const sheet=parseInt(code.slice(8,16),16),row=parseInt(code.slice(16,24),16);
  if(sheet!==98270423||row<2||row>1000000)throw Error('テスト用コードが不正です。最新のデバッグ用JSONをご確認ください。');
  if(data?.ok!==true||data.v!==1||!Array.isArray(data.items)||data.items.length>1000)throw Error('公開景品データを読み込めませんでした。');
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(sheet+':'+row));
  const id='p-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('').slice(0,20);
  const matches=data.items.filter(p=>p.id===id);
  if(matches.length!==1)throw Error('該当する景品がまだ公開一覧にありません。更新まで数分お待ちいただくか、最新のデバッグ用JSONをご確認ください。');
  const item=matches[0];
  const products=(item.products?.length?item.products:[{name:item.name,shop:item.shop,url:item.productUrl}]).map(p=>({name:String(p.name||'商品').slice(0,160),shop:String(p.shop||'').slice(0,120),url:p.url||''}));
  return {id,name:'【テスト】'+String(item.name||'景品').slice(0,155),provider:String(item.provider||'').slice(0,160),thumbnailUrl:item.thumbnailUrl||'',products};
}
