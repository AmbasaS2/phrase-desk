import test from 'node:test';
import assert from 'node:assert/strict';
import {loadPhraseDesk,cannedCanonical} from './test-helpers.mjs';
import {compactPhraseStore} from './pd-safe-utils.js';
import {createPhraseDeskEditBridge} from './pd-chat-kit-bridge.js';

function fixture(){
    const a=loadPhraseDesk({seed:{targetLanguage:'ko',chatMode:'ko'}});
    const source='The lamp was bright. The window was shut.';
    const {record}=cannedCanonical(a,source,['등불이 밝았다.','창문이 닫혀 있었다.']);
    assert.equal(record.complete,true);
    const key=a.hash(source),mode='ko:lang:ko';
    const state={original:source,originalHash:key,canonical:record,canonicals:{},translations:{},activeMode:mode,showing:true};
    const message={mes:source,swipe_id:0,swipes:[source,'Other swipe.'],extra:{phraseDesk:{activeKey:key,variants:{[key]:state},original:source,originalHash:key,activeMode:mode,showing:true},original_mes:source,phraseDeskOriginal:source}};
    const bridge=createPhraseDeskEditBridge({original:a.pdCurrentRawMessageSource,record:a.canonicalRecordForState,validate:a.canonicalRecordValid,plan:a.createCanonicalTranslationPlan,hash:a.hash,render:a.renderCanonicalRange,clone:a.clonePhraseStore,remember:a.rememberCanonicalLanguage,pick:a.pickCachedMessageTranslation,compact:compactPhraseStore,apply:a.applyCommittedTranslationToMessage});
    return {a,source,message,bridge};
}
test('manual bilingual revision uses the real canonical planner and preserves the untouched unit',()=>{
    const {a,source,message,bridge}=fixture(), nextSource='The lamp was dim. The window was shut.';
    const before=JSON.stringify(message);
    const prepared=bridge.prepare({message,source,nextSource,unitIndex:0,translation:'등불이 어두웠다.'});
    assert.ok(prepared,'manual edit must validate against the native canonical plan');
    assert.equal(JSON.stringify(message),before,'prepare cannot write message data');
    message.mes=nextSource;message.swipes[0]=nextSource;prepared.commit();
    const root=message.extra.phraseDesk,record=root.variants[root.activeKey].canonical;
    assert.ok(a.canonicalRecordValid(record,nextSource));
    assert.equal(record.units[0].ko,'등불이 어두웠다.');
    assert.equal(record.units[1].ko,'창문이 닫혀 있었다.');
    assert.equal(message.swipes[1],'Other swipe.');
    assert.equal(message.extra.phraseDeskOriginal,nextSource);assert.match(message.extra.display_text,/등불이 어두웠다/);
    assert.throws(()=>prepared.commit());
});
test('a structural sentence split fails closed without modifying data',()=>{
    const {source,message,bridge}=fixture(),before=JSON.stringify(message);
    assert.equal(bridge.prepare({message,source,nextSource:'The lamp went out. It was dark. The window was shut.',unitIndex:0,translation:'등불이 꺼졌다.'}),null);
    assert.equal(JSON.stringify(message),before);
});
test('manual target-only edit leaves the original and other swipe intact',()=>{
    const {source,message,bridge}=fixture();
    const prepared=bridge.prepare({message,source,nextSource:source,unitIndex:1,translation:'창문이 닫혀 있었다!'});
    assert.ok(prepared);prepared.commit();assert.equal(message.mes,source);assert.equal(message.swipes[1],'Other swipe.');
    assert.match(message.extra.display_text,/창문이 닫혀 있었다!/);
});
