import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPhraseDesk} from './test-helpers.mjs';

function fixture(){
  const {sandbox}=loadPhraseDesk();
  const api=sandbox.__api;
  const anchor={nodeType:1,closest:()=>true},timers=new Map(),events=[];
  let range,sequence=0,button=null,eligible=true,blocked=false,position=true;
  sandbox.setTimeout=(fn,delay)=>{assert.equal(delay,320);const id=++sequence;timers.set(id,fn);return id;};
  sandbox.clearTimeout=id=>timers.delete(id);
  sandbox.window.getSelection=()=>({anchorNode:anchor,isCollapsed:!range,rangeCount:range?1:0,getRangeAt:()=>range});
  sandbox.document.querySelector=()=>blocked?{}:null;
  sandbox.getSelectionPayload=()=>eligible?{text:'sample'}:null;
  sandbox.showSelectionBubble=()=>position?(button={id:'action'}):null;
  sandbox.$=()=>({remove(){button=null;}});
  const companion=(element,state)=>events.push({element,state,visible:!!button});
  companion.supportsLifecycle=true;
  sandbox[Symbol.for('chat-kit.selection-ready.v1')]=companion;
  const select=(start=0,end=6,event='mouseup')=>{range={startContainer:anchor,endContainer:anchor,startOffset:start,endOffset:end,cloneRange(){return {...this};}};api.scheduleSelectionBubble({type:event});};
  const collapse=()=>{range=null;api.scheduleSelectionBubble();};
  const run=()=>{const work=[...timers.values()];timers.clear();for(const fn of work)fn();};
  return {api,select,collapse,run,timers,events,shown:()=>!!button,block:v=>blocked=v,eligible:v=>eligible=v,position:v=>position=v,sandbox};
}

test('selection settles once and dismisses both controls synchronously',()=>{
  const f=fixture();f.select();f.select();assert.equal(f.timers.size,1);assert.equal(f.events.length,0);
  f.run();assert.deepEqual(f.events.map(e=>[e.state,e.visible]),[['ready',true]]);
  f.select();assert.equal(f.timers.size,0,'same range must not flash or rearm');
  f.collapse();assert.deepEqual(f.events.map(e=>[e.state,e.visible]),[['ready',true],['dismiss',false]]);
  assert.equal(f.timers.size,0);f.run();assert.equal(f.events.length,2);
});
test('range changes, explicit dismissal and blocked or unplaceable actions cancel pending work',()=>{
  const f=fixture();f.select();f.run();f.select(1,4);
  assert.deepEqual(f.events.map(e=>[e.state,e.visible]),[['ready',true],['dismiss',false]]);
  assert.equal(f.timers.size,1);f.api.pdDismissSelection();assert.equal(f.timers.size,0);
  f.select(1,4,'selectionchange');assert.equal(f.timers.size,0,'a queued duplicate must not reopen the pair');
  f.run();assert.equal(f.shown(),false);
  f.select();f.block(true);f.api.scheduleSelectionBubble();assert.equal(f.timers.size,0);
  f.block(false);f.position(false);f.select();f.run();assert.equal(f.events.at(-1).state,'dismiss');assert.equal(f.shown(),false);
});
test('unsupported phrase ranges preserve the companion-only path and standalone operation',()=>{
  const f=fixture();f.eligible(false);f.select();f.run();assert.deepEqual(f.events,[{element:null,state:'ready',visible:false}]);
  f.collapse();assert.equal(f.events.at(-1).state,'dismiss');
  delete f.sandbox[Symbol.for('chat-kit.selection-ready.v1')];f.eligible(true);f.select();f.run();assert.equal(f.shown(),true);
  f.collapse();assert.equal(f.shown(),false);
});
