import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const start = source.indexOf('function pdAaSentenceKey(');
const end = source.indexOf('function pdAaWithoutNativeScrollAdjustment(', start);
assert.ok(start >= 0 && end > start);
const previews = new Map();
const document = {
  createTreeWalker(body) {
    let i = 0;
    return {nextNode:() => body.nodes[i++] || null};
  },
  createRange() {
    let first, last, a, b;
    return {
      setStart(node, offset) { first = node; a = offset; },
      setEnd(node, offset) { last = node; b = offset; },
      getBoundingClientRect() {
        const r1 = first.layout(a), r2 = last.layout(b - 1);
        return {top:r1, bottom:r2 + 20, height:r2 + 20 - r1, width:100};
      },
    };
  },
};
const plain = text => text.replace(/<[^>]*>/g, '').replace(/&amp;/g,'&');
const hash = text => 'hash:' + text;
const api = new Function('document','plain','hash','pdOriginalPreviews','pdButtonHasSavedTranslation','pdOriginalPreviewBodyMatches','canonicalForLanguage','pdCurrentRawMessageSource','pdSwipeId','pdMessageWorkSource','pdMessageWorkCurrent',
  source.slice(start,end) + '\nreturn {pdAaSentenceKey,pdAaSentencePairs,pdAaDomTextIndex,pdAaUniqueSentenceSpan,pdAaSentenceRect,pdAaFindReadingSentence,pdAaCaptureSentenceAnchor,pdAaRestoreSentencePoint,pdAaReadingTarget};'
)(document,plain,hash,previews,msg=>!!msg.extra.display_text,()=>true,state=>state.canonical,msg=>msg.mes,()=>0,msg=>[msg.mes,undefined],work=>work.msg.mes===work.source[0]);
function node(value, layout, hidden = false) {
  return {nodeValue:value, layout:typeof layout === 'function' ? layout : () => layout, parentElement:{closest:() => hidden ? {} : null}};
}
function body(...nodes) { return {nodes}; }
const sentences = ['The door was open.', 'She hesitated for a long moment.', 'Then she stepped inside.'];
const translations = ['문이 열려 있었다.', '그녀는 한참을 망설였다.', '그런 다음 그녀는 안으로 들어갔다.'];
const original = sentences.join(' ');
let cursor = 0;
const units = sentences.map((sentence,i)=>{
  const start = cursor;
  cursor += sentence.length + 1;
  return {start,end:start+sentence.length,sourceText:sentence,ko:translations[i]};
});
const record = {complete:true, source:original, sourceHash:hash(original), units, groups:{sentence:units.map(({start,end},id)=>({start,end,id}))}};
const pairs = api.pdAaSentencePairs(record);
assert.equal(pairs.length,3);
assert.equal(api.pdAaSentencePairs({...record,complete:false}).length,0);
assert.equal(api.pdAaSentenceKey('**She** <i>hesitated</i>.'),'Shehesitated');
assert.equal(api.pdAaSentenceKey('Look at [this](https://example.com).'),'Lookatthis');
const translatedBody = body(node(translations[0],-50),node(translations[1],-10),node(translations[2],40));
let match = api.pdAaFindReadingSentence(translatedBody,pairs,false,0,600);
assert.equal(match.sourceKey,api.pdAaSentenceKey(sentences[1]));
assert.equal(match.translatedKey,api.pdAaSentenceKey(translations[1]));
assert.equal(match.fraction,.5);
assert.equal(match.gap,0);
const originalBody = body(node(sentences[0],-130),node(sentences[1].slice(0,15),70),node(sentences[1].slice(15),90),node(sentences[2],130));
const msg = {mes:original,extra:{display_text:'saved',phraseDesk:{activeMode:'ko',canonical:record}}};
const mes = {getAttribute:name=>name==='mesid'?'0':null};
const scope = {chat:[msg]};
const anchor = api.pdAaCaptureSentenceAnchor(mes,translatedBody,scope,0,600);
assert.ok(anchor);
assert.equal(api.pdAaRestoreSentencePoint(originalBody,anchor),null,'skip when the message has not swapped');
previews.set(0,{el:originalBody});
assert.equal(api.pdAaRestoreSentencePoint(originalBody,anchor),90,'map clipped translated sentence to the same original sentence across wrapped lines');
const reverse = api.pdAaCaptureSentenceAnchor(mes,originalBody,scope,90,600);
assert.equal(reverse.sourceKey,anchor.sourceKey);
previews.delete(0);
assert.equal(api.pdAaRestoreSentencePoint(translatedBody,reverse),0,'round trip returns to the same sentence');
const bilingual = body(node(sentences[0],-50),node(translations[0],-20),node(sentences[1],60),node(translations[1],100));
assert.equal(api.pdAaRestoreSentencePoint(bilingual,reverse),110,'prefer the visible translated counterpart in bilingual mode');
const notes = body(node(sentences[1],60),node(translations[1],100,true));
assert.equal(api.pdAaRestoreSentencePoint(notes,reverse),70,'hidden note text does not become a scroll anchor');
const repeated = body(node(translations[1],-10),node(translations[1],40));
assert.equal(api.pdAaFindReadingSentence(repeated,pairs,false,0,600),null,'do not guess a duplicate');
assert.equal(api.pdAaFindReadingSentence(body(node('Unrelated text.',0)),pairs,false,0,600),null);
const sameParagraph = body(node(sentences.join(' '),offset=>offset<sentences[0].length+1?-35:offset<units[2].start?10:60));
match = api.pdAaFindReadingSentence(sameParagraph,pairs,true,0,600);
assert.equal(match.sourceKey,api.pdAaSentenceKey(sentences[1]));
assert.equal(match.gap,10);
const split = body(node('She ',0),node('hesitated',0),node(' for a long moment.',20));
match = api.pdAaFindReadingSentence(split,pairs,true,10,600);
assert.equal(match.sourceKey,api.pdAaSentenceKey(sentences[1]));
assert.equal(match.fraction,.25);
const marked = body(node('She',0),node('123',0,true),node(' hesitated for a long moment.',0));
assert.equal(api.pdAaDomTextIndex(marked).text,api.pdAaSentenceKey(sentences[1]));
const emoji = body(node('A😀𐐀B',0));
const emojiIndex = api.pdAaDomTextIndex(emoji);
assert.equal(emojiIndex.text,'A𐐀B');
assert.deepEqual(emojiIndex.spans[0].offsets,[0,3,4,5]);
assert.equal(api.pdAaCaptureSentenceAnchor(mes,translatedBody,{chat:[{...msg,mes:'Changed.'}]},0,600),null,'stale source rejected');
msg.mes = 'Edited.';
assert.equal(api.pdAaRestoreSentencePoint(bilingual,reverse),null,'stale work rejected');
assert.match(source,/pdAaCaptureReadingAnchor\(chatEl, messages, scope\)/);
assert.match(source,/if \(atBottom\) return chatEl\.scrollHeight - chatEl\.clientHeight;/);
assert.match(source,/if \(sentencePoint !== null\) return chatEl\.scrollTop \+ sentencePoint - top;/);
console.log('Phrase Desk Aa sentence-anchor regression checks passed.');
