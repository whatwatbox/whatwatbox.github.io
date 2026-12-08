import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {buildDebugCatalog} from '../../../.github/scripts/build_debug_receipts.mjs';
import {createHash} from 'node:crypto';
const data=JSON.parse(readFileSync(new URL('./debug-catalog.json',import.meta.url),'utf8'));
const receiptCore=readFileSync(new URL('../receipt-core.js',import.meta.url),'utf8').replaceAll('export function','function');
const debugCore=readFileSync(new URL('./debug-core.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/,'').replaceAll('export function','function');
const app=readFileSync(new URL('./debug.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,'');
const scope=vm.createContext({URL,URLSearchParams});new vm.Script(receiptCore+'\n'+debugCore).runInContext(scope);
assert.equal(data.prizes.length,19);
for(const p of data.prizes){assert.match(p.code,/^B3-deb60000(?:-[a-f0-9]{8}){3}$/);assert.match(p.name,/^【テスト】/);assert.equal(scope.findDebugPrize(data,p.code).id,p.id);}
assert.throws(()=>scope.findDebugPrize(data,'B3-01234567-89abcdef-01234567-89abcdef'),/本番コード/);
assert.throws(()=>scope.findDebugPrize(data,'B3-deb60000-00000000-00000000-00000000'),/見つかりません/);
assert.throws(()=>scope.findDebugPrize({...data,debug:false},data.prizes[0].code));
assert.ok(!/booth\.pm\/gifts\/|B3E-|bingo-image:|drive\.google\.com/.test(JSON.stringify(data)));

// The exporter only publishes allowlisted public fields, never extra input properties.
const sourceResponseKey='1:2',publicId='p-'+createHash('sha256').update(sourceResponseKey).digest('hex').slice(0,20);
const fixture={v:1,debug:true,dataType:data.dataType,prizes:[{debug:true,sourceResponseKey,prizeId:'debug-prize-11111111-2222-3333-4444-555555555555',receiptCode:data.prizes[0].code,prizeName:'【テスト】景品',giftUrl:'SECRET',privateField:'SECRET'}]};
const publicCatalog={items:[{id:publicId,name:'景品',thumbnailUrl:'https://watbox.net/bingo_3/catalog/media/'+publicId+'-'+ 'a'.repeat(20)+'.jpg',products:[{name:'景品',url:'https://shop.booth.pm/items/123'}]}]};
assert.ok(!JSON.stringify(buildDebugCatalog(fixture,publicCatalog)).includes('SECRET'));
assert.throws(()=>buildDebugCatalog({...fixture,debug:false},publicCatalog));
assert.throws(()=>buildDebugCatalog({...fixture,prizes:[{...fixture.prizes[0],receiptCode:'B3-01234567-89abcdef-01234567-89abcdef'}]},publicCatalog));

const elements=new Map(),requests=[],rewrites=[];
const element=id=>{if(!elements.has(id))elements.set(id,{value:'',hidden:true,disabled:false,textContent:'',classList:{toggle(){}},addEventListener(type,fn){this[type]=fn;},replaceChildren(){},append(){}});return elements.get(id);};
const context=vm.createContext({URL,URLSearchParams,document:{getElementById:element,createElement:()=>({append(){}})},location:{href:'https://watbox.net/bingo_3/receive/debug/#code='+data.prizes[0].code},history:{replaceState(a,b,url){rewrites.push(url);}},fetch:async(url)=>{requests.push(url);return {ok:true,json:async()=>data};}});
new vm.Script(receiptCore+'\n'+debugCore+'\n'+app).runInContext(context);await new Promise(resolve=>setImmediate(resolve));
assert.equal(element('debug-code').value,data.prizes[0].code);assert.deepEqual(rewrites,['https://watbox.net/bingo_3/receive/debug/']);
assert.equal(element('debug-result').hidden,true);
element('debug-form').submit({preventDefault(){}});assert.equal(element('debug-result').hidden,false);assert.equal(element('debug-title').textContent,data.prizes[0].name);
element('debug-redeem').onclick();assert.match(element('debug-status').textContent,/完了/);assert.equal(element('debug-redeem').disabled,true);
element('debug-code').value='B3-01234567-89abcdef-01234567-89abcdef';element('debug-form').submit({preventDefault(){}});assert.equal(element('debug-result').hidden,true);assert.match(element('debug-status').textContent,/本番コード/);
assert.deepEqual(requests,['./debug-catalog.json']);
console.log('Debug receipts: all 19 codes, production/unknown rejection, exporter secret isolation, prefill, simulated completion and no GAS requests passed.');
