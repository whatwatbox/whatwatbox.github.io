import {normalizeReceiptCode} from '../receipt-core.js?v=20261208-prefill';
export function findDebugPrize(data,value){
  const code=normalizeReceiptCode(value);
  if(!/^deb60000[a-f0-9]{24}$/.test(code)||data?.debug!==true||data.dataType!=='BINGO_DEBUG_RECEIPTS_V1'||!Array.isArray(data.prizes))throw Error('テスト用の受取コードをご入力ください。本番コードは利用できません。');
  const found=data.prizes.filter(p=>normalizeReceiptCode(p.code)===code);
  if(found.length!==1)throw Error('テスト用コードが見つかりません。最新のデバッグ用JSONをご確認ください。');
  return found[0];
}
