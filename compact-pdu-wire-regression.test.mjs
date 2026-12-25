import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPhraseDesk } from './test-helpers.mjs';

function fixture(source='Hello there.\n\nGood morning.', seed={}) {
  const api=loadPhraseDesk({seed});
  const plan=api.createCanonicalTranslationPlan(source);
  const prompt=api.buildPrompt(plan.promptSource,'canonical',{canonicalUnitCount:plan.items.length,canonicalSupported:plan.supported});
  const wire=api.compactCanonicalWire(plan,prompt);
  return {api,plan,prompt,wire};
}

test('compact request changes only generated markers and their contract example',()=>{
  const {api,plan,prompt,wire}=fixture('**Hello there.**\n\nGood morning.');
  assert.ok(wire);
  assert.ok(wire.prompt.length<prompt.length);
  assert.ok(wire.prompt.includes('[u1]text[/u1]'));
  assert.equal(wire.decode(wire.sourceText),plan.promptSource);
  assert.equal(wire.prompt.replace('\n'+wire.sourceText+'\n</source_text>','\n'+plan.promptSource+'\n</source_text>').replace(' (for example [u1]text[/u1])',''),prompt);
  assert.equal(wire.sourceText.match(/⟦PD_FMT_[0-9a-z]+⟧/gi)?.length,plan.promptSource.match(/⟦PD_FMT_[0-9a-z]+⟧/gi)?.length);
  const output=plan.promptSource.replace('Hello there.','안녕하세요.').replace('Good morning.','좋은 아침입니다.');
  const short=output.replace(/\[\[(\/?)PDU-[A-Z]+-(\d{4})\]\]/g,(_,slash,id)=>'['+slash+'u'+Number(id)+']');
  assert.equal(wire.decode(short),output);
  const baseline=api.parseCanonicalTranslationResult(output,plan,'profile');
  assert.equal(baseline.complete,true);
  const result=api.parseCanonicalTranslationResult(wire.decode(short),plan,'profile');
  assert.equal(result.complete,true);
  assert.equal(result.recoveredUnits,baseline.recoveredUnits);
  assert.equal(api.canonicalRecordValid(result,plan.source,'profile'),true);
  for(const view of ['ko','dialogue','full:separate:v8','full:by_paragraph:v8','full:by_line:v8','full:below_sentence:v8','full:side_sentence:v8']){
    assert.equal(api.renderCanonicalTranslation(result,view+':lang:ko'),api.renderCanonicalTranslation(baseline,view+':lang:ko'));
  }
});

test('exact complete missing-u close repair only when every marker agrees',()=>{
  const {api,plan,wire}=fixture();
  const raw='[u1]안녕하세요.[/1]\n\n[u2]좋은 아침입니다.[/u2]';
  assert.equal(wire.decode(raw),'[[PDU-A-0001]]안녕하세요.[[/PDU-A-0001]]\n\n[[PDU-A-0002]]좋은 아침입니다.[[/PDU-A-0002]]');
  assert.equal(api.parseCanonicalTranslationResult(wire.decode(raw),plan,'profile').complete,true);
  for(const wrong of ['[u1]안녕하세요.[/2]\n\n[u2]좋은 아침입니다.[/u2]','[u2]안녕하세요.[/1]','[u1]안녕하세요.[/1]\n\n[u2]좋은 아침입니다.[/u2][u999]']){
    const decoded=wire.decode(wrong);
    assert.ok(decoded.includes('PDU-A-0000'));
    assert.equal(api.parseCanonicalTranslationResult(decoded,plan,'profile').complete,false);
  }
});

test('unrecognized closed wire markers are never guessed and fallback preserves readable prose',()=>{
  const {api,plan,wire}=fixture();
  for(const bad of ['[u999]','[/2]','[/u999]']){
    const raw='[u1]안녕하세요.[/u1]\n\n'+bad+'좋은 아침입니다.[/u2]';
    const record=api.parseCanonicalTranslationResult(wire.decode(raw),plan,'profile');
    assert.equal(record.complete,false,bad);
    const view=api.renderCanonicalTranslation(record,'ko:lang:ko');
    assert.ok(view.includes('안녕하세요.')&&view.includes('좋은 아침입니다.'),bad+': '+view);
    assert.ok(!view.includes(bad),bad+': '+view);
    assert.doesNotMatch(view,/PDU-A-|PD_FMT_/);
  }
});

test('source or reference collisions keep long markers; ordinary numbers remain literal',()=>{
  for(const s of ['[u1]','[/18]','[U1]','[ / u 1 ]']){
    assert.equal(fixture('Hello '+s+'.\n\nGood morning.').wire,null);
    const {api,plan}=fixture();
    for(const k of ['voiceReference','recentContext']){
      const prompt=api.buildPrompt(plan.promptSource,'canonical',{canonicalUnitCount:plan.items.length,canonicalSupported:plan.supported,[k]:s});
      assert.equal(api.compactCanonicalWire(plan,prompt),null);
    }
  }
  const {wire}=fixture();
  assert.ok(wire.decode('[u1]번호 [18]입니다.[/u1]\n\n[u2]안녕.[/u2]').includes('[18]'));
});

test('source-authored long markers and original family remain unchanged',()=>{
  const {plan,wire}=fixture('Hello.\n\n[[PDU-A-0001]]literal[[/PDU-A-0001]]\n\nGood morning.');
  assert.ok(wire);
  assert.notEqual(plan.family,'PDU-A');
  assert.equal(wire.decode(wire.sourceText),plan.promptSource);
  assert.ok(wire.sourceText.includes('[[PDU-A-0001]]')&&wire.sourceText.includes('[[/PDU-A-0001]]'));
});

test('single-unit and unsupported plans retain the ordinary prompt',()=>{
  assert.equal(fixture('Hello.').wire,null);
  const {api}=fixture();
  assert.equal(api.compactCanonicalWire({supported:false,items:[],promptSource:'hello'},'hello'),null);
});

test('only existing single-request chat AI path is changed; no extra request or split',()=>{
  const src=fs.readFileSync(new URL('./index.js',import.meta.url),'utf8');
  const single=src.slice(src.indexOf('if (aiChunks.length === 1)'),src.indexOf('// Each chunk retains the original passage'));
  assert.equal((single.match(/await callAI\(/g)||[]).length,1);
  assert.match(single,/compactCanonicalWire\(canonicalPlan, basePrompt\)/);
  assert.match(single,/wire \? wire\.decode\(received\) : received/);
  assert.match(src,/const aiChunks = splitCanonicalAIInput\(canonicalPlan, settings.chatMaxTokens\)/);
  assert.equal((src.match(/compactCanonicalWire\(/g)||[]).length,2);
});
test('case and spacing differences repair only an exact complete compact marker sequence',()=>{
  const {api,plan,wire}=fixture();
  const raw='[U 1]안녕하세요.[/ U 1 ]\n\n[ U 2 ]좋은 아침입니다.[/u 2]';
  const record=api.parseCanonicalTranslationResult(wire.decode(raw),plan,'profile');
  assert.equal(record.complete,true);
  assert.equal(record.recoveredUnits,plan.items.length);
  for(const bad of [raw.replace('[ U 2 ]','[ U 9 ]'),raw+'[u2]',raw.replace('[/u 2]','')]){
    const partial=api.parseCanonicalTranslationResult(wire.decode(bad),plan,'profile');
    assert.equal(partial.complete,false);
  }
});

test('explicit unit ids survive padding and fullwidth brackets without pairing adjacent text by position',()=>{
    const {api,plan,wire}=fixture();
    const raw='［Ｕ１］안녕하세요.［／Ｕ０１］\n\n[u2]좋은 아침입니다.[/u02]';
    const parse=text=>api.parseCanonicalTranslationResult(wire.decode(text),plan,'profile');
    assert.equal(parse(raw).complete,true);
    const partial=parse(raw.replace('[/u02]','[/u03]'));
    assert.equal(partial.complete,false);
    assert.deepEqual([...partial.units.map(x=>x.id)],['0001']);
    for(const text of [raw.replace('[/u02]',''),raw.replace('[u2]','[u1]'),raw.replace('[/u02]','[/u01]')]){
        assert.equal(parse(text).complete,false);
    }
    assert.equal(fixture('Hello ［Ｕ１］.\n\nGood morning.').wire,null);
});

test('line-wrapped compact identifiers retain evidence without filling missing or reordered translations',()=>{
  const {api,plan,wire}=fixture();
  const decode=raw=>api.parseCanonicalTranslationResult(wire.decode(raw),plan,'profile');
  const a='[u1]안녕하세요 💭.[/u1]',b='[u2]좋은 아침입니다.[/u2]';
  const exact=decode(a+'\n\n'+b);
  assert.equal(exact.complete,true);
  for(const raw of [a+b,a+'\r\n'+b,a.replace('u1','u\n1')+b.replace('[/u2]','［／Ｕ　０２］'),a.replace('하세요','하\n세요')+b]){
    const result=decode(raw);
    assert.equal(result.complete,true);
    assert.equal(result.units.length,2);
  }
  for(const raw of [b+a,a+a+b,a+'[u2][/u2]',a+'두 번째 문장',a.replace('[/u1]','')+b]){
    assert.equal(decode(raw).complete,false);
  }
  assert.equal(fixture('Hello [u\n1].\n\nMorning.').wire,null);
});
