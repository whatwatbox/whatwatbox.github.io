import test from 'node:test';
import assert from 'node:assert/strict';
import {receptionState, watchReception, receptionForPage, applyReceptionAccess} from './reception.js';

const config = {accepting: true, closesAt: '2026-12-26T23:59:00+09:00', periodText: '受付締切：2026年12月26日 23:59（日本時間）'};
const deadline = Date.parse(config.closesAt);

test('uses the same Japanese-time boundary as Google Forms', () => {
  assert.equal(receptionState(config, deadline - 1), 'open');
  assert.equal(receptionState(config, Date.parse('2026-12-26T14:59:00Z')), 'closed');
  assert.equal(receptionState(config, deadline + 1), 'closed');
  assert.equal(receptionState({...config, accepting: false}, deadline - 1), 'preparing');
  assert.equal(receptionState({...config, accepting: false}, deadline), 'closed');
});

test('updates an already open page without reloading', () => {
  const nodes = Object.fromEntries(['status', 'message', 'period'].map(key => [key, [{textContent: ''}, {textContent: ''}]]));
  const root = {querySelectorAll: selector => nodes[selector.match(/reception-(\w+)/)[1]]};
  let now = deadline - 1, tick, cancelled;
  const stop = watchReception(config, {root, now: () => now, schedule: fn => {tick = fn; return 42;}, cancel: id => {cancelled = id;}});
  assert.ok(nodes.status.every(node => node.textContent === '受付中'));
  now = deadline; tick();
  assert.ok(nodes.status.every(node => node.textContent === '受付終了'));
  assert.ok(nodes.message.every(node => node.textContent === '景品の投稿受付は終了しました。'));
  assert.ok(nodes.period.every(node => node.textContent === config.periodText));
  stop(); assert.equal(cancelled, 42);
});

test('only the individual URL extends the page, never the shared config', () => {
  const search='?invite=ef72b809cb6c4e8c964f274a37cf5ead';
  const extended=receptionForPage(config,search);
  const afterNormal=Date.parse('2026-12-27T00:00:00+09:00');
  assert.equal(receptionState(receptionForPage(config),afterNormal),'closed');
  assert.equal(receptionState(receptionForPage(config,'?invite=wrong'),afterNormal),'closed');
  assert.equal(receptionState(extended,afterNormal),'open');
  assert.equal(receptionState(extended,Date.parse('2026-12-27T12:59:59+09:00')),'open');
  assert.equal(receptionState(extended,Date.parse('2026-12-27T13:00:00+09:00')),'closed');
  assert.equal(config.closesAt,'2026-12-26T23:59:00+09:00');
  assert.match(extended.periodText,/12月27日 13:00/);
});

test('emergency URL closes at 15:00 while the earlier URL closes at 13:00', () => {
  const emergency = receptionForPage(config,'?invite=7072e1f463304216a14065ee7568cc2d');
  const individual = receptionForPage(config,'?invite=ef72b809cb6c4e8c964f274a37cf5ead');
  const at13 = Date.parse('2026-12-27T13:00:00+09:00');
  assert.equal(receptionState(config,at13),'closed');
  assert.equal(receptionState(individual,at13),'closed');
  assert.equal(receptionState(emergency,at13),'open');
  assert.equal(receptionState(emergency,Date.parse('2026-12-27T14:59:59.999+09:00')),'open');
  assert.equal(receptionState(emergency,Date.parse('2026-12-27T15:00:00+09:00')),'closed');
  assert.match(emergency.periodText,/12月27日 15:00/);
});

test('locks the entire workspace and explains why at the deadline', () => {
  const workspace={setAttribute(key,value){this[key]=value;}};
  const notice={hidden:true,textContent:''};
  const nodes={};
  const root={getElementById:id=>id==='submission-workspace'?workspace:notice,querySelectorAll:()=>[]};
  let now=deadline-1,tick;
  watchReception(config,{root,now:()=>now,schedule:fn=>{tick=fn;return 1;},onChange:state=>applyReceptionAccess(root,state)});
  assert.equal(workspace.disabled,false);
  assert.equal(workspace.inert,false);
  assert.equal(notice.hidden,true);
  now=deadline;tick();
  assert.equal(workspace.disabled,true);
  assert.equal(workspace.inert,true);
  assert.equal(workspace['aria-disabled'],'true');
  assert.equal(notice.hidden,false);
  assert.match(notice.textContent,/受付期限は終了/);
  assert.match(notice.textContent,/入力・修正、画像編集、フォームへの送信はできません/);
});

test('individual and emergency pages stay editable only until their own deadlines', () => {
  for(const [invite,close] of [['ef72b809cb6c4e8c964f274a37cf5ead','13:00'],['7072e1f463304216a14065ee7568cc2d','15:00']]){
    const page=receptionForPage(config,'?invite='+invite);
    const end=Date.parse('2026-12-27T'+close+':00+09:00');
    const workspace={setAttribute(){}};const notice={};
    const root={getElementById:id=>id==='submission-workspace'?workspace:notice};
    applyReceptionAccess(root,receptionState(page,end-1));
    assert.equal(workspace.disabled,false);assert.equal(notice.hidden,true);
    applyReceptionAccess(root,receptionState(page,end));
    assert.equal(workspace.disabled,true);assert.equal(workspace.inert,true);assert.equal(notice.hidden,false);
  }
});

test('19:00 URL keeps older deadlines unchanged and locks at its own deadline', () => {
  const late=receptionForPage(config,'?invite=b7c0bca125c642d2a2154ac1ed313482');
  assert.equal(receptionState(late,Date.parse('2026-12-27T18:00:00+09:00')),'open');
  const at15=Date.parse('2026-12-27T15:00:00+09:00');
  assert.equal(receptionState(receptionForPage(config,'?invite=7072e1f463304216a14065ee7568cc2d'),at15),'closed');
  assert.equal(receptionState(receptionForPage(config,'?invite=ef72b809cb6c4e8c964f274a37cf5ead'),at15),'closed');
  assert.equal(receptionState(config,at15),'closed');
  assert.equal(receptionState(late,at15),'open');
  assert.equal(receptionState(late,Date.parse('2026-12-27T18:59:59.999+09:00')),'open');
  assert.equal(receptionState(late,Date.parse('2026-12-27T19:00:00+09:00')),'closed');
  const workspace={setAttribute(){}};const notice={};
  applyReceptionAccess({getElementById:id=>id==='submission-workspace'?workspace:notice},receptionState(late,Date.parse('2026-12-27T19:00:00+09:00')));
  assert.equal(workspace.disabled,true);assert.equal(workspace.inert,true);assert.equal(notice.hidden,false);
  assert.match(late.periodText,/12月27日 19:00/);
});
