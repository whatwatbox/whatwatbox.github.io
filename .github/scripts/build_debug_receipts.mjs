import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import https from 'node:https';

// Input must already contain debug-only codes. Never publish the Unity export itself.
export function buildDebugCatalog(snapshot,catalog){
  if(snapshot?.debug!==true||snapshot.dataType!=='BINGO_DEBUG_RECEIPTS_V1'||snapshot.v!==1||!Array.isArray(snapshot.prizes)||snapshot.prizes.length>250)throw Error('Debug snapshot required');
  const ids=new Set(),codes=new Set();
  const prizes=snapshot.prizes.map(p=>{
    if(p.debug!==true||!/^debug-prize-[a-f0-9-]{36}$/.test(p.prizeId)||!/^B3-deb60000(?:-[a-f0-9]{8}){3}$/.test(p.receiptCode)||!p.prizeName.startsWith('【テスト】')||ids.has(p.prizeId)||codes.has(p.receiptCode))throw Error('Invalid or duplicate debug prize');
    ids.add(p.prizeId);codes.add(p.receiptCode);
    const publicId='p-'+createHash('sha256').update(p.sourceResponseKey).digest('hex').slice(0,20);
    const item=catalog.items.find(i=>i.id===publicId);if(!item)throw Error('Public product not found: '+p.prizeId);
    if(!/^https:\/\/watbox\.net\/bingo_3\/catalog\/media\/p-[a-f0-9]{20}-[a-f0-9]{20}\.jpg$/.test(item.thumbnailUrl))throw Error('Invalid public thumbnail');
    const products=(item.products?.length?item.products:[{name:item.name,shop:item.shop,url:item.productUrl}]).map(product=>{
      if(product.url&&!/^https:\/\/(?:[a-z0-9-]+\.)?booth\.pm\/(?:[a-z]{2}\/)?items\/\d{1,12}$/.test(product.url))throw Error('Invalid product URL');
      return {name:String(product.name||'商品').slice(0,160),shop:String(product.shop||'').slice(0,120),url:product.url||''};
    });
    return {id:p.prizeId,code:p.receiptCode,name:p.prizeName,provider:String(item.provider||'').slice(0,160),thumbnailUrl:item.thumbnailUrl,products};
  });
  return {v:1,debug:true,dataType:snapshot.dataType,generatedAt:snapshot.generatedAt,prizes};
}
if(process.argv[1]&&import.meta.url===new URL('file:///'+process.argv[1].replaceAll('\\','/')).href){
  const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage: node build_debug_receipts.mjs DEBUG_UNITY_JSON OUTPUT_JSON');
  const catalog=await new Promise((resolve,reject)=>https.get('https://watbox.net/bingo_3/catalog/public-catalog.json',r=>{if(r.statusCode!==200){reject(Error('Catalog HTTP '+r.statusCode));r.resume();return;}let body='';r.on('data',c=>body+=c);r.on('end',()=>{try{resolve(JSON.parse(body));}catch(e){reject(e);}});}).on('error',reject));
  const result=buildDebugCatalog(JSON.parse(readFileSync(input,'utf8')),catalog);
  mkdirSync(new URL('../../bingo_3/receive/debug/',import.meta.url),{recursive:true});
  writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log('Debug products exported: '+result.prizes.length);
}
