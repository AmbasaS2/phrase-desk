import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {createPhraseDeskEditBridge}=await import('data:text/javascript;base64,'+Buffer.from(await readFile(new URL('./pd-chat-kit-bridge.js',import.meta.url))).toString('base64'));
function fixture(){
    const hash=s=>'key:'+s,original='A quiet night.',display='조용한 밤.';
    const state={original,originalHash:hash(original),activeMode:'full',translations:{full:display},showing:true,revision:1};
    const root={activeKey:hash(original),variants:{[hash(original)]:state}};
    const message={mes:original,swipe_id:0,swipes:[original],extra:{phraseDesk:root,display_text:display,phraseDeskOriginal:original,original_mes:original}};
    let busy=false,requests=0;
    const ops={original:m=>m.swipes?.[m.swipe_id]??m.mes,normalizeSource:s=>s.replace(/\r\n/g,'\n'),hash,
        ownsDisplay:e=>!!e?.phraseDesk,pick:(s,m)=>({text:s.translations?.[m]}),display:s=>s,
        clone:structuredClone,compact:s=>s,busy:()=>busy,
        apply(m,s){m.extra.phraseDesk=s;m.extra.display_text=s.variants[s.activeKey].translations.full;},
        retranslate({message:m}){assert.equal(m,message);requests++;return true;}};
    return {message,root,original,display,hash,bridge:createPhraseDeskEditBridge(ops),setBusy:v=>busy=v,requests:()=>requests};
}
function prepare(f){return f.bridge.prepareIndependent({message:f.message,source:f.original,nextSource:'A peaceful night.',display:f.display,nextDisplay:'평화로운 밤.'});}
test('independent edits save exact mode without inventing alignment; old variant remains for undo',()=>{
    const f=fixture(),m=f.message,prepared=prepare(f);
    assert.ok(prepared);assert.equal(m.extra.display_text,f.display);m.mes=m.swipes[0]='A peaceful night.';prepared.commit();
    const s=m.extra.phraseDesk.variants[m.extra.phraseDesk.activeKey];
    assert.equal(m.extra.display_text,'평화로운 밤.');assert.equal(s.canonical,null);
    assert.equal(m.extra.phraseDeskOriginal,m.mes);assert.equal(f.root.variants[f.root.activeKey].translations.full,f.display);
    const undo=f.bridge.prepareIndependent({message:m,source:m.mes,nextSource:f.original,display:m.extra.display_text,nextDisplay:f.display});
    assert.ok(undo);m.mes=m.swipes[0]=f.original;undo.commit();assert.equal(m.extra.display_text,f.display);
});
test('new swipe receives only the edited variant; old swipe data remains untouched',()=>{
    const f=fixture(),m=f.message,p=prepare(f);const old=m.extra;
    m.swipes.push('A peaceful night.');m.swipe_id=1;m.mes=m.swipes[1];m.extra={};
    p.commitFork(1);assert.equal(m.extra.display_text,'평화로운 밤.');
    assert.deepEqual(Object.keys(m.extra.phraseDesk.variants),[f.hash(m.mes)]);
    assert.equal(old.display_text,f.display);assert.equal(old.phraseDesk,f.root);
    assert.throws(()=>p.commitFork(1));
});
test('stale revision, wrong display and busy state reject before writing; native retranslation only runs on request',()=>{
    const f=fixture(),m=f.message,p=prepare(f);
    assert.equal(f.requests(),0);f.setBusy(true);assert.equal(prepare(f),null);assert.equal(f.bridge.retranslate({message:m,source:f.original}),false);
    f.setBusy(false);assert.equal(f.bridge.retranslate({message:m,source:'wrong'}),false);
    assert.equal(f.bridge.retranslate({message:m,source:f.original}),true);assert.equal(f.requests(),1);
    m.extra.display_text='other';m.mes=m.swipes[0]='A peaceful night.';assert.throws(()=>p.commit());
    assert.equal(m.extra.phraseDesk,f.root);
});
