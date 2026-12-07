import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const core=readFileSync(new URL('./receipt-core.js',import.meta.url),'utf8').replaceAll('export function','function');
const app=readFileSync(new URL('./receive.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/,'');
const base='https://watbox.net/bingo_3/receive/',code='B3-01234567-89abcdef-01234567-89abcdef';
async function page(suffix,enabled=true){
  const elements=new Map(),requests=[],rewrites=[];
  const element=id=>{if(!elements.has(id))elements.set(id,{value:'',disabled:true,hidden:true,textContent:'',classList:{toggle(){}},addEventListener(type,fn){this[type]=fn;},replaceChildren(){},focus(){}});return elements.get(id);};
  const context=vm.createContext({URL,URLSearchParams,AbortSignal,document:{getElementById:element},location:{href:base+suffix},history:{replaceState(a,b,url){rewrites.push(url);}},fetch:async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>options?.method==='POST'?{ok:false,code:'PENDING'}:{enabled,endpoint:'https://script.google.com/macros/s/test/exec'}};}});
  new vm.Script(core+'\n'+app).runInContext(context);await new Promise(resolve=>setImmediate(resolve));return {element,requests,rewrites};
}
const filled=await page('#code='+code);
assert.equal(filled.element('receipt-code').value,code);assert.equal(filled.element('receipt-code').disabled,false);
assert.deepEqual(filled.rewrites,[base]);assert.equal(filled.requests.length,1);assert.match(filled.element('receipt-status').textContent,/入力しました/);
await filled.element('receipt-form').submit({preventDefault(){}});
assert.equal(filled.requests.length,2);assert.equal(JSON.parse(filled.requests[1].options.body).code,'0123456789abcdef0123456789abcdef');
assert.match(filled.element('receipt-status').textContent,/準備中/);
filled.element('receipt-reset').onclick();assert.equal(filled.element('receipt-code').value,'');
const invalid=await page('#code=invalid');assert.equal(invalid.element('receipt-code').value,'');assert.deepEqual(invalid.rewrites,[base]);assert.match(invalid.element('receipt-status').textContent,/確認できません/);assert.equal(invalid.requests.length,1);
const empty=await page('');assert.equal(empty.element('receipt-code').value,'');assert.equal(empty.rewrites.length,0);assert.equal(empty.element('receipt-status').textContent,'');
const disabled=await page('#code='+code,false);assert.equal(disabled.element('receipt-code').value,code);assert.equal(disabled.element('receipt-submit').disabled,true);assert.equal(disabled.requests.length,1);assert.match(disabled.element('receipt-status').textContent,/停止/);
console.log('Receipt page: prefill, URL cleanup, no automatic lookup, manual lookup, reset, invalid links, ordinary entry and disabled mode passed.');
