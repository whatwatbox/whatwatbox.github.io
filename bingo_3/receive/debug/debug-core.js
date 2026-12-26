import {normalizeReceiptCode} from '../receipt-core.js?v=20261208-prefill';
export const PUBLIC_CATALOG_URL='https://watbox.net/bingo_3/catalog/public-catalog.json';
export function debugCodeForPrizeId(id){
  if(!/^prize-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id||''))return '';
  const hex=id.slice(6).replaceAll('-','').slice(0,24);
  return 'B3-deb60003-'+hex.match(/.{8}/g).join('-');
}
export async function findDebugPrize(data,value){
  const code=normalizeReceiptCode(value);
  if(!/^deb60003[a-f0-9]{24}$/.test(code))throw Error('本番コードと旧テストコードは利用できません。景品ID方式の最新デバッグJSONをUnityへ取り込み直してください。');
  if(data?.ok!==true||data.v!==1||!Array.isArray(data.items)||data.items.length>1000)throw Error('公開景品データを読み込めませんでした。');
  const matches=data.items.filter(p=>{const expected=debugCodeForPrizeId(p.prizeId);return expected&&normalizeReceiptCode(expected)===code;});
  if(matches.length>1)throw Error('景品IDまたはテストコードが重複しています。運営へお問い合わせください。');
  if(matches.length!==1)throw Error('該当する景品IDがまだ公開一覧にありません。更新まで数分お待ちいただくか、最新のデバッグ用JSONをご確認ください。');
  const item=matches[0];
  const products=(item.products?.length?item.products:[{name:item.name,shop:item.shop,url:item.productUrl}]).map(p=>({name:String(p.name||'商品').slice(0,160),shop:String(p.shop||'').slice(0,120),url:p.url||''}));
  return {id:item.id,prizeId:item.prizeId,name:'【テスト】'+String(item.name||'景品').slice(0,155),provider:String(item.provider||'').slice(0,160),thumbnailUrl:item.thumbnailUrl||'',products};
}
