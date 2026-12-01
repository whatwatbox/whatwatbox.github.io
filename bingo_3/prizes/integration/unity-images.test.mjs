import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const c=vm.createContext({});vm.runInContext(fs.readFileSync(new URL('./unity-images.gs',import.meta.url),'utf8'),c);
const h=['投稿状態','サムネ画像ファイル','掲載用ポスター画像（任意）','一覧公開'];
const url=id=>'https://drive.google.com/file/d/'+id+'/view';
const p=c.unityImagePlan_(h,[['有効',url('current'),url('poster'),''],['差替済み',url('old'),'',''],['有効',url('hidden'),'','非公開']]);
assert.deepEqual(Object.keys(p.exports).sort(),['current','poster']);assert.deepEqual(Object.keys(p.keep).sort(),['current','hidden','poster']);
assert.throws(()=>c.unityImagePlan_(h,[['有効','https://example.com/image','','']]),/Invalid/);
assert.throws(()=>c.unityImagePlan_([],[]),/Missing/);
console.log('Current exports, private-image preservation, superseded exclusion and fail-closed validation passed.');
