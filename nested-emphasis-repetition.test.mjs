import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {loadPhraseDesk} from './test-helpers.mjs';
const views=['ko','dialogue','full:separate:v8','full:by_paragraph:v8','full:by_line:v8','full:below_sentence:v8','full:side_sentence:v8'];
const build=(api,plan,translations)=>plan.items.reduce((out,item,i)=>out.replace(item.openMarker+item.promptText+item.closeMarker,()=>item.openMarker+translations[i]+item.closeMarker),plan.promptSource);
const source='**He looked at Jiwoo. *Can you believe this?***\n\nNext.';
test('terminal italic nested within bold stays inside one PDU and old coordinates remain valid',()=>{
 const api=loadPhraseDesk({seed:{targetLanguage:'ko',chatMode:'ko'}});
 const old=api.createCanonicalTranslationPlan(source,2,false);
 const oldItem=old.items[0];
 assert.equal(oldItem.sourceText,'**He looked at Jiwoo. *Can you believe this?**');
 const oldRaw=build(api,old,[oldItem.formatTokens[0].token+'그는 지우를 바라봤다. *믿겨?'+oldItem.formatTokens[1].token,'다음.']);
 const legacy=api.parseCanonicalTranslationResult(oldRaw,old,'profile');
 assert.ok(legacy.complete);
 delete legacy.nestedEmphasisProtection;
 assert.ok(api.canonicalRecordValid(legacy,source,'profile'));
 const plan=api.createCanonicalTranslationPlan(source);
 assert.equal(plan.nestedEmphasisProtection,true);
 assert.equal(plan.items.length,old.items.length);
 assert.equal(plan.items[0].sourceText,'**He looked at Jiwoo. *Can you believe this?***');
 assert.equal(plan.groups.sentence.length,old.groups.sentence.length-1);
 const [outer,inner,closeInner,closeOuter]=plan.items[0].formatTokens.map(x=>x.token);
 const raw=build(api,plan,[outer+'그는 지우를 바라봤다. '+inner+'이런 일이 믿겨?'+closeInner+'라는 표정으로.'+closeOuter,'다음.']);
 const record=api.parseCanonicalTranslationResult(raw,plan,'profile');
 assert.ok(record.complete);
 assert.ok(api.canonicalRecordValid(record,source,'profile'));
 assert.equal(api.renderCanonicalTranslation(record,'ko:lang:ko'),'**그는 지우를 바라봤다. *이런 일이 믿겨?*라는 표정으로.**\n\n다음.');
 for(const mode of views){
  const shown=api.renderCanonicalTranslation(record,mode+':lang:ko');
  assert.doesNotMatch(shown,/PD_FMT_|\[\[\/?PDU-/);
  assert.ok(shown.includes('이런 일이 믿겨?'));
 }
 const clone=api.cloneCanonicalRecord(record);
 assert.ok(api.canonicalRecordValid(clone,source,'profile'));
 assert.ok(api.canonicalRecordValid(legacy,source,'profile'));
 // Fallback must not lose prose outside known units, and must restore the
 // outer and inner formatting pairs independently.
 const outside=api.parseCanonicalTranslationResult(raw+' 덧붙인 말.',plan,'profile');
 assert.equal(outside.complete,false);
 assert.match(outside.plainKorean,/덧붙인 말/);
 assert.match(outside.plainKorean,/\*이런 일이 믿겨\?\*라는 표정으로\.\*\*/);
 assert.ok(api.canonicalRecordValid(outside,source,'profile'));
 const damaged=api.parseCanonicalTranslationResult(raw.replace(closeInner,''),plan,'profile');
 assert.match(damaged.plainKorean,/\*\*그는 지우를 바라봤다\. 이런 일이 믿겨\?라는 표정으로\.\*\*/);
});
test('other emphasis and literal syntax retain exact legacy plans',()=>{
 const api=loadPhraseDesk();
 for(const source of ['**He said, "Hello." *Really?***','**He said. *Really?* Then smiled.**','***Hello!***','**A *word* and **more****','**He smiled. *Really?*** &#x20;','**He said \\\\*Really?***','**He read [the note](https://example.org). *Really?***','\x60\x60\x60txt\n**Text *here?***\n\x60\x60\x60']){
  const a=api.createCanonicalTranslationPlan(source,2,false),b=api.createCanonicalTranslationPlan(source);
  assert.equal(b.promptSource,a.promptSource,source);
  assert.equal(JSON.stringify(b.groups),JSON.stringify(a.groups),source);
 }
});
test('extreme unbacked repetition is detected without truncating ordinary expression',()=>{
 const api=loadPhraseDesk();
 const detect=api.extremeUnbackedLetterRepeat;
 const source='If anyone heah-s thih—!';
 assert.equal(detect(source,'누가 드'+'으'.repeat(800)),800);
 assert.equal(detect(source,'누가 드으으으으면—!'),0);
 assert.equal(detect('Nooooo!','아아아아아!'),0);
 assert.equal(detect('A'.repeat(160),'아'.repeat(160)),0);
 assert.equal(detect('a'.repeat(160),'a'.repeat(160)),0);
 assert.equal(detect('source','!'.repeat(800)),0);
 assert.equal(detect('source','あ'.repeat(128)),128);
 assert.equal(detect('source','𐐀'.repeat(128)),128);
 assert.equal(detect('source','a'.repeat(127)),0);
});
test('fresh chat repeat diagnostic does not discard the response or add a request',()=>{
 const source=fs.readFileSync(new URL('./index.js',import.meta.url),'utf8');
 const start=source.indexOf('async function translateMessagePayload('),end=source.indexOf('function messagePayloadFromButtonDirect(',start);
 const body=source.slice(start,end);
 const branch=body.slice(body.indexOf('    const runaway ='),body.indexOf('    canonicalRecord = parseCanonicalTranslationResult'));
 const run=new Function('settings','extremeUnbackedLetterRepeat','original','rawResult','logDebug','toast','pdT','options',branch+'\nreturn {status:"normal"};');
 const api=loadPhraseDesk();
 let warnings=0, toasts=0;
 const args=['original','으'.repeat(800),()=>warnings++,()=>toasts++,x=>x,{}];
 const result=run({translationEngine:'profile'},api.extremeUnbackedLetterRepeat,...args);
 assert.deepEqual(result,{status:'normal'});
 assert.equal(warnings,1);
 assert.equal(toasts,0);
 assert.equal(run({translationEngine:'google'},api.extremeUnbackedLetterRepeat,...args).status,'normal');
 assert.equal(run({translationEngine:'profile'},api.extremeUnbackedLetterRepeat,'source','정상 번역',()=>{},()=>{},x=>x,{}).status,'normal');
 assert.ok(body.indexOf('const runaway =')<body.indexOf('rememberCanonicalLanguage(state, canonicalRecord)'));
 assert.doesNotMatch(branch,/callAI|setTimeout|setInterval|MutationObserver|setMessageText|commitMessageTranslation/);
});