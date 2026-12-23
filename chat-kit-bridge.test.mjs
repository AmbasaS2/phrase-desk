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
    const bridge=createPhraseDeskEditBridge({original:a.pdCurrentRawMessageSource,record:a.canonicalRecordForState,validate:a.canonicalRecordValid,plan:a.createCanonicalTranslationPlan,hash:a.hash,render:a.renderCanonicalRange,clone:a.clonePhraseStore,remember:a.rememberCanonicalLanguage,pick:a.pickCachedMessageTranslation,compact:compactPhraseStore,apply:a.applyCommittedTranslationToMessage,pickBase:a.pickBaseMessageTranslation,
        display:a.displayTranslationText,ownsDisplay:a.pdOwnsDisplay,normalizeSource:source=>a.messageSourceText(source,null),targetOnly:key=>a.canonicalDisplaySpecFromKey(key).kind==='ko'});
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

test('manual display correction persists with unaligned translation and survives serialization',()=>{
    const {a,source,message,bridge}=fixture(),root=message.extra.phraseDesk,state=root.variants[root.activeKey];
    const plan=a.createCanonicalTranslationPlan(source);
    state.canonical=a.canonicalUnalignedFallbackRecord('등불이 밝았다. 창문이 닫혀 있었다.',plan,'profile',{targetLanguage:'ko'});
    a.applyCommittedTranslationToMessage(message,root,source);
    const base=message.extra.display_text,edited=base.replace('밝았다','희미했다');
    const prepared=bridge.prepareDisplay({message,source,display:base,nextDisplay:edited});
    assert.ok(prepared);
    assert.equal(message.extra.display_text,base);
    prepared.commit();
    assert.equal(message.extra.display_text,edited);
    assert.equal(message.mes,source);
    assert.equal(message.swipes[1],'Other swipe.');
    let copy=JSON.parse(JSON.stringify(message)),saved=copy.extra.phraseDesk;
    const savedState=saved.variants[saved.activeKey];
    assert.equal(a.pickCachedMessageTranslation(savedState,savedState.activeMode).text,edited);
    assert.equal(a.pickBaseMessageTranslation(savedState,savedState.activeMode).text,edited);
    assert.equal(savedState.canonical.plainKorean,edited);
    assert.equal(savedState.manualDisplayEdits,undefined);
    assert.equal(a.pdOwnsDisplay(copy.extra),true);
    assert.equal(copy.extra.chatKitTranslationEdits,undefined);
    const reverse=bridge.prepareDisplay({message:copy,source,display:edited,nextDisplay:base});
    assert.ok(reverse);reverse.commit();
    assert.equal(copy.extra.display_text,base);
    assert.equal(copy.extra.phraseDesk.variants[saved.activeKey].manualDisplayEdits,undefined);
});
test('manual display correction refuses stale swipe and foreign display',()=>{
    const {a,source,message,bridge}=fixture();
    a.applyCommittedTranslationToMessage(message,message.extra.phraseDesk,source);
    const base=message.extra.display_text;
    const prepared=bridge.prepareDisplay({message,source,display:base,nextDisplay:base.replace('밝았다','어두웠다')});
    assert.ok(prepared);
    message.swipe_id=1;
    assert.throws(()=>prepared.commit());
    message.swipe_id=0;message.extra.display_text='Foreign display';
    assert.equal(bridge.prepareDisplay({message,source,display:'Foreign display',nextDisplay:'Changed'}),null);
});
test('legacy translation and repeated manual corrections share the same native variant',()=>{
    const {a,source,message,bridge}=fixture(),root=message.extra.phraseDesk,state=root.variants[root.activeKey];
    state.canonical=null;state.translations[state.activeMode]='등불이 밝았다. 창문이 닫혀 있었다.';
    a.applyCommittedTranslationToMessage(message,root,source);
    const base=message.extra.display_text,first=base.replace('밝았다','어두웠다'),second=first.replace('닫혀','열려');
    for(const [display,nextDisplay] of [[base,first],[first,second]]){
        const edit=bridge.prepareDisplay({message,source,display,nextDisplay});
        assert.ok(edit);edit.commit();assert.equal(message.extra.display_text,nextDisplay);
    }
    const edited=message.extra.phraseDesk.variants[root.activeKey];
    assert.equal(edited.manualDisplayEdits,undefined);
    assert.equal(edited.translations[edited.activeMode],second);
    assert.equal(a.pickCachedMessageTranslation(edited,edited.activeMode).text,second);
});

test('manual mixed projection stores one range without modifying verified canonical units',()=>{
    const {a,source,message,bridge}=fixture(),root=message.extra.phraseDesk,state=root.variants[root.activeKey];
    state.activeMode=root.activeMode='full:separate:lang:ko';
    a.applyCommittedTranslationToMessage(message,root,source);
    const base=message.extra.display_text,edited=base.replace('밝았다','어두웠다');
    const before=JSON.stringify(message.extra.phraseDesk.variants[root.activeKey].canonical);
    const edit=bridge.prepareDisplay({message,source,display:base,nextDisplay:edited});
    assert.ok(edit);edit.commit();
    const saved=JSON.parse(JSON.stringify(message.extra.phraseDesk.variants[root.activeKey]));
    assert.equal(JSON.stringify(saved.canonical),before);
    assert.equal(a.pickCachedMessageTranslation(saved,saved.activeMode).text,edited);
    assert.equal(a.pickBaseMessageTranslation(saved,saved.activeMode).text,base);
    assert.equal(saved.manualDisplayEdits[saved.activeMode].replacement,'어두웠');
    assert.equal(saved.manualDisplayEdits[saved.activeMode].text,undefined);
});
