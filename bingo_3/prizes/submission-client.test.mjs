import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('./submission-client.js',import.meta.url),'utf8');
const elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{textContent:'',addEventListener(){}});return elements.get(id);};
globalThis.document={getElementById:element,hidden:true,addEventListener(){},querySelectorAll:()=>[]};
globalThis.window={addEventListener(){}};
const storage=new Map();globalThis.sessionStorage={getItem:key=>storage.get(key)||null,setItem:(key,v)=>storage.set(key,v),removeItem:key=>storage.delete(key)};
let resolveDraft,requests=[],snapshotReads=0;
globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);requests.push(body);const result=body.action==='saveSubmissionDraft'?await new Promise(resolve=>resolveDraft=resolve):{ok:true,state:'pending'};return {ok:true,json:async()=>result};};
const {createSubmissionLifecycle}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
const lifecycle=createSubmissionLifecycle({endpoint:()=> 'https://script.google.com/macros/s/test/exec',getSnapshot:()=>{snapshotReads++;return {wrong:'newer editing state'}},onLock(){},restoreSnapshot(){},onRestored(){}});
const snapshot={v:1,values:{awardName:'captured'},layers:[],items:[],kind:'single'};
const response={ok:true,draftId:'draft',editId:'edit',revision:0,statusToken:'status'};
const cancelled=lifecycle.prepare('image','',{snapshot,isCurrent:()=>false});
assert.deepEqual(requests[0].snapshot,snapshot);resolveDraft(response);await assert.rejects(cancelled,/中止/);assert.equal(storage.size,0);
const active=lifecycle.prepare('image','',{snapshot,isCurrent:()=>true});assert.equal(requests[1].editId,'');resolveDraft(response);await active;
assert.equal(snapshotReads,0);assert.ok([...storage.values()][0].includes('status'));assert.ok(![...storage.values()][0].includes('captured'));
console.log('Submission client: captured snapshot, cancelled in-flight response, no cancelled status overwrite and secret-free status storage passed.');

// Reopening the submission page after a completed post starts a fresh post.
const {rememberSubmission,readSubmission}=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
let redirects=[],locks=0;
globalThis.location={href:'https://example.test/bingo_3/prizes/',replace:url=>redirects.push(String(url))};
const makeLifecycle=()=>createSubmissionLifecycle({endpoint:()=> 'https://script.google.com/macros/s/test/exec',getSnapshot:()=>snapshot,onLock(){locks++;},restoreSnapshot(){},onRestored(){}});
rememberSubmission({statusToken:'previous-post',submitted:true});
const reopened=makeLifecycle(),before=requests.length;reopened.resume();
assert.equal(reopened.isLocked(),false);assert.equal(locks,0);assert.equal(readSubmission(),null);assert.equal(requests.length,before);assert.deepEqual(redirects,[]);

// A pending post still advances to completion when the server confirms submission.
globalThis.fetch=async()=>({ok:true,json:async()=>({ok:true,state:'submitted'})});
rememberSubmission({statusToken:'pending-post',submitted:false});
const pending=makeLifecycle();pending.resume();await new Promise(resolve=>setImmediate(resolve));
assert.equal(pending.isLocked(),true);assert.equal(locks,1);assert.equal(redirects.length,1);assert.equal(readSubmission().submitted,true);

// Restoring another post invalidates an older in-flight completion check.
redirects=[];locks=0;let finishOldCheck;
globalThis.fetch=async(url,options)=>{const body=JSON.parse(options.body);return {ok:true,json:async()=>body.action==='submissionStatus'?await new Promise(resolve=>finishOldCheck=resolve):{ok:true,snapshot,gifts:[],revision:0}};};
rememberSubmission({statusToken:'older-pending-post',submitted:false});
const restoring=makeLifecycle();restoring.resume();await new Promise(resolve=>setImmediate(resolve));
element('restore-edit-id').value='B3E-'+ 'a'.repeat(32)+'-'+ 'b'.repeat(32);
await element('restore-submit').onclick();
finishOldCheck({ok:true,state:'submitted'});await new Promise(resolve=>setImmediate(resolve));
assert.equal(restoring.isLocked(),false);assert.equal(locks,0);assert.deepEqual(redirects,[]);assert.equal(readSubmission(),null);
assert.match(element('restore-status').textContent,/復元しました/);
console.log('Submission navigation: new post after completion, pending completion, and stale check during restore passed.');
