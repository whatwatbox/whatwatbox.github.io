import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
for (const path of ['bingo_3/catalog/catalog-service.gs','bingo_3/prizes/integration/image-upload-service.gs']) {
 const props={};let held=false,deny=false,builds=0,privateSheet=true;
 const cached={ok:true,v:1,items:[]};let text=JSON.stringify(cached),updated=0;
 const file={getLastUpdated:()=>new Date(updated),getBlob:()=>({getDataAsString:()=>text}),setContent:v=>{assert.equal(held,false);text=v;updated=Date.now();}};
 const lock={tryLock:()=>{if(deny||held)return false;held=true;return true;},releaseLock:()=>{assert.equal(held,true);held=false;}};
 const c=vm.createContext({Date,JSON,Error,LockService:{getScriptLock:()=>lock},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v,deleteProperty:k=>delete props[k]})},Utilities:{getUuid:()=> 'lease-test'}});
 vm.runInContext(fs.readFileSync(path,'utf8'),c);
 c.receiptBook_=()=>{if(!privateSheet)throw Error('private');return {};};c.catalogFile_=()=>file;c.catalogSource_=()=>({});c.imageJson_=x=>x;
 c.catalogBuild_=()=>{builds++;assert.equal(held,false,'image build must not hold the receipt lock');assert.equal(lock.tryLock(),true,'receipt must be able to acquire lock during rendering');lock.releaseLock();const before=builds,parallel=c.catalogResponse_();assert.equal(parallel.ok,true);assert.equal(builds,before,'parallel reader must use previous public snapshot');return cached;};
 assert.equal(c.catalogResponse_().ok,true);assert.equal(builds,1);assert.equal(props.CATALOG_BUILD_LEASE,undefined);assert.equal(held,false);
 deny=true;updated=0;assert.equal(c.catalogResponse_().ok,true);assert.equal(builds,1);deny=false;
 props.CATALOG_BUILD_LEASE=JSON.stringify({token:'dead',until:Date.now()-1});assert.equal(c.catalogResponse_().ok,true);assert.equal(builds,2);
 privateSheet=false;assert.equal(c.catalogResponse_().code,'UNAVAILABLE');assert.equal(builds,2);privateSheet=true;
 updated=0;c.catalogBuild_=()=>{throw Error('build failed');};assert.equal(c.catalogResponse_().code,'UNAVAILABLE');assert.equal(props.CATALOG_BUILD_LEASE,undefined);assert.equal(held,false);
 console.log(path+': lock released during slow render, concurrent cached reads, stale lease recovery, private sharing and error cleanup passed.');
}
