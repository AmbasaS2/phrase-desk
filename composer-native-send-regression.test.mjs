import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const start=source.indexOf('function sendComposerText('), end=source.indexOf('\nfunction saveInputCorrectionNote(',start);
assert.ok(start>=0&&end>start);
function harness({modern=true,reject=false}={}){
  let native=0,clicks=0,chat='A',warnings=0;const timers=[];
  const field={value:'draft',isConnected:true};
  const ctx={
    field,
    liveContext:()=>({chatInput:modern?{send:()=>{
      native++;
      if(reject)return Promise.reject(new Error('request already started'));
      return Promise.resolve();
    }}:undefined}),
    pdCaptureComposerWork:()=>({scope:chat,field,value:field.value}),
    pdComposerWorkCurrent:w=>w?.scope===chat&&w.field===field&&field.isConnected&&w.value===field.value,
    setTextArea:(f,v)=>{f.value=v;},
    setTimeout:(fn,ms)=>{assert.equal(ms,40);timers.push(fn);},
    $:()=>({first(){return this;},trigger(){clicks++;}}),
    document:{querySelector(){return {click(){clicks++;}};}},
    console:{warn(){warnings++;}},inputCorrectionBypassUntil:0
  };
  const send=vm.runInNewContext(source.slice(start,end)+'\nsendComposerText',ctx);
  return {send,field,timers,switchChat(){chat='B';},get native(){return native;},get clicks(){return clicks;},get warnings(){return warnings;},ctx};
}
test('ST 1.20 uses the exact chosen correction with one immediate native request and no timer',()=>{
  const h=harness();
  assert.equal(h.send('corrected'),true);
  assert.equal(h.field.value,'corrected');
  assert.equal(h.native,1);assert.equal(h.clicks,0);assert.equal(h.timers.length,0);
});
test('ST 1.19 retains the guarded original 40ms click path',()=>{
  const h=harness({modern:false});
  assert.equal(h.send('corrected'),true);
  assert.equal(h.native,0);assert.equal(h.clicks,0);
  h.timers[0]();assert.equal(h.clicks,1);assert.equal(h.ctx.inputCorrectionBypassUntil,0);
});
test('stale draft or a different chat cannot trigger either send path',()=>{
  for(const modern of [true,false]){
    const h=harness({modern});const work=h.ctx.pdCaptureComposerWork();
    h.switchChat();
    assert.equal(h.send('corrected',work),false);
    assert.equal(h.native,0);assert.equal(h.clicks,0);assert.equal(h.timers.length,0);
  }
  const h=harness({modern:false});h.send('corrected');h.field.value='new draft';h.timers[0]();assert.equal(h.clicks,0);
});
test('native request rejection never falls back to a second synthetic send',async()=>{
  const h=harness({reject:true});
  h.send('corrected');
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(h.native,1);assert.equal(h.clicks,0);assert.equal(h.timers.length,0);assert.equal(h.warnings,1);
});
