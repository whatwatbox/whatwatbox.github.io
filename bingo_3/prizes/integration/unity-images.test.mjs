import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const c=vm.createContext({});vm.runInContext(fs.readFileSync(new URL('./unity-images.gs',import.meta.url),'utf8'),c);
const h=['投稿状態','サムネ画像ファイル','掲載用ポスター画像（任意）','一覧公開'];
const url=id=>'https://drive.google.com/file/d/'+id+'/view';
const p=c.unityImagePlan_(h,[['有効',url('current'),url('poster'),''],['差替済み',url('old'),'',''],['有効',url('hidden'),'','非公開']]);
assert.deepEqual(Object.keys(p.exports).sort(),['current','poster']);assert.deepEqual(Object.keys(p.keep).sort(),['current','hidden','poster']);
assert.throws(()=>c.unityImagePlan_(h,[['有効','https://example.com/image','','']]),/Invalid/);
assert.throws(()=>c.unityImagePlan_([],[]),/Missing/);
console.log('Current exports, private-image preservation, superseded exclusion and fail-closed validation passed.');

// Exercise actual sync function using isolated Drive/Sheets doubles.
const originals=[],copies=[];let serial=0,locked=false;
function file(id,meta,type='image/jpeg'){return {id,meta:JSON.stringify(meta),type,trashed:false,getId(){return this.id},getDescription(){return this.meta},setDescription(v){this.meta=v},isTrashed(){return this.trashed},setTrashed(v){this.trashed=v},getMimeType(){return this.type},makeCopy(name){const copy=file('copy'+(++serial),{},this.type);copy.name=name;copies.push(copy);return copy;}};}
function iterator(values){let i=0;const current=values.filter(f=>!f.trashed);return {hasNext:()=>i<current.length,next:()=>current[i++]};}
originals.push(file('current',{kind:'bingo-thumbnail',state:'claimed'}),file('poster',{kind:'bingo-poster',state:'claimed'},'image/png'),file('hidden',{kind:'bingo-thumbnail',state:'claimed'}),file('old',{kind:'bingo-thumbnail',state:'claimed'}),file('pending',{kind:'bingo-thumbnail',state:'pending'}),file('unmanaged',null));
let sourceRows=[h,['有効',url('current'),url('poster'),''],['有効',url('hidden'),'','非公開'],['差替済み',url('old'),'','']];
c.receiptBook_=()=>({getSheets:()=>[{getName:()=> 'フォームの回答 1',getDataRange:()=>({getValues:()=>sourceRows.map(r=>[...r])})}]});
c.imageFolder_=()=>({getFiles:()=>iterator(originals)});
c.DriveApp={Access:{PRIVATE:'private'},getFolderById:()=>({getSharingAccess:()=> 'private',getFiles:()=>iterator(copies)}),getFileById:id=>{const f=originals.find(x=>x.id===id);if(!f)throw Error('Missing file');return f;}};
c.LockService={getScriptLock:()=>({waitLock(){assert.equal(locked,false);locked=true},releaseLock(){locked=false}})};c.console={log(){}};
c.syncUnityPrizeImages();assert.equal(copies.filter(f=>!f.trashed).length,2);assert.equal(originals.find(f=>f.id==='old').trashed,true);for(const id of ['current','poster','hidden','pending','unmanaged'])assert.equal(originals.find(f=>f.id===id).trashed,false);
c.syncUnityPrizeImages();assert.equal(serial,2); // Idempotent: no extra copies.
sourceRows=[h,['有効',url('current'),'','']];c.syncUnityPrizeImages();assert.equal(copies.filter(f=>!f.trashed).length,1);assert.equal(originals.find(f=>f.id==='poster').trashed,true);
const extra=file('stale-copy',{kind:'bingo-unity-export',sourceId:'stale'});copies.push(extra);sourceRows=[h,['有効',url('missing'),'','']];assert.throws(()=>c.syncUnityPrizeImages(),/Missing/);assert.equal(extra.trashed,false);assert.equal(locked,false);
console.log('Sync: copies, repeat runs, removed poster cleanup, hidden/pending/unmanaged safety and source-failure preservation passed.');
