import {readReceiptLink} from '../receipt-core.js?v=20261208-prefill';
import {findDebugPrize,PUBLIC_CATALOG_URL} from './debug-core.js?v=20261208-auto';
const $=id=>document.getElementById(id);let data;
const note=(text,error=false)=>{$('debug-status').textContent=text;$('debug-status').classList.toggle('debug-error',error);};
const initial=readReceiptLink(location.href);
if(initial.provided){history.replaceState(null,'',initial.cleanUrl);$('debug-code').value=initial.code;}
fetch(PUBLIC_CATALOG_URL,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw Error();return r.json();}).then(result=>{if(result.ok!==true||result.v!==1||!Array.isArray(result.items))throw Error();data=result;$('debug-submit').disabled=false;note(initial.provided&&!initial.code?'URLのコードが不正です。テスト用コードを入力してください。':initial.code?'コードを入力しました。「テスト景品を表示」を押してください。':'テスト用コードを入力してください。');}).catch(()=>note('テストデータを読み込めませんでした。再読み込みしてください。',true));
$('debug-form').addEventListener('submit',async event=>{
  event.preventDefault();$('debug-result').hidden=true;if(!data)return;
  try{$('debug-submit').disabled=true;const prize=await findDebugPrize(data,$('debug-code').value);$('debug-title').textContent=prize.name;$('debug-provider').textContent='提供者：'+prize.provider;
    if(prize.thumbnailUrl&&!/^https:\/\/watbox\.net\/bingo_3\/catalog\/media\/p-[a-f0-9]{20}-[a-f0-9]{20}\.jpg$/.test(prize.thumbnailUrl))throw Error('画像URLが不正です。');
    $('debug-thumbnail').hidden=!prize.thumbnailUrl;if(prize.thumbnailUrl)$('debug-thumbnail').src=prize.thumbnailUrl;$('debug-thumbnail').alt=prize.name;$('debug-products').replaceChildren();
    prize.products.forEach(item=>{const row=document.createElement('p');row.textContent=item.name+(item.shop?' ／ '+item.shop:'');
      if(item.url&&/^https:\/\/(?:[a-z0-9-]+\.)?booth\.pm\/(?:[a-z]{2}\/)?items\/\d{1,12}$/.test(item.url)){const a=document.createElement('a');a.textContent=' 商品ページ ↗';a.href=item.url;a.target='_blank';a.rel='noopener noreferrer';a.referrerPolicy='no-referrer';row.append(a);}$('debug-products').append(row);});
    $('debug-redeem').disabled=false;$('debug-redeem').textContent='テスト引き換えを完了';$('debug-result').hidden=false;note('テスト景品を表示しました。実際のギフトは受け取れません。');
  }catch(error){note(error.message,true);}finally{$('debug-submit').disabled=false;}
});
$('debug-redeem').onclick=()=>{$('debug-redeem').disabled=true;$('debug-redeem').textContent='テスト引き換え完了';note('テスト引き換えが完了しました。本番の景品・受取状態は変更されていません。');};
