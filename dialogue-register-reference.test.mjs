import assert from 'node:assert/strict';
import test from 'node:test';
import { loadPhraseDesk } from './test-helpers.mjs';

function cached(api, source, translation, { name = 'Friend', quoted = true } = {}) {
  const start = quoted ? 1 : 0, end = quoted ? source.length - 1 : source.length;
  const hash = api.hash(source);
  const record = {
    schema:1, complete:true, partial:false, engine:'profile',
    targetLanguage:'ko', targetCode:'ko', source, sourceHash:hash,
    plainKorean:quoted ? '"' + translation + '"' : translation,
    groups:{ quote:quoted ? [{id:0}] : [] },
    units:[{ quoteId:quoted ? 0 : -1, start, end, sourceText:source.slice(start,end), ko:translation }],
  };
  const state = { original:source, originalHash:hash, canonical:record };
  const root = { activeKey:hash, variants:{[hash]:state} };
  return { name, mes:source, extra:{phraseDesk:root} };
}

test('chat prompt keeps the three-message scene and adds a wider window of matched Korean dialogue samples', () => {
  const api = loadPhraseDesk();
  const older = cached(api, '"A long time ago."', '아주 옛날에.');
  const one = cached(api, '"Hey, what are you doing?"', '야, 뭐 해?');
  const two = cached(api, 'Just hanging out.', '그냥 놀고 있어.', {quoted:false, name:'User'});
  two.is_user = true;
  const target = cached(api, '"Want to grab lunch?"', '점심 드시겠어요?');
  const future = cached(api, '"See you tomorrow."', '내일 봐.');
  api.context.chat = [older, {mes:'No translation yet.',name:'Friend'}, one, two, target, future];
  const meta = { targetIndex:4, targetMsg:target };
  const rows = [];
  const original = api.contextLines(meta, rows);
  assert.equal(original, api.contextLines(meta));
  assert.equal(rows.length, 3);
  const before = JSON.stringify(api.context.chat);
  const registerReference = api.previousRegisterReference(rows);
  assert.match(registerReference, /야, 뭐 해\?/);
  assert.match(registerReference, /그냥 놀고 있어\./);
  assert.match(registerReference, /아주 옛날/);
  assert.doesNotMatch(original, /A long time ago/);
  assert.doesNotMatch(registerReference, /점심 드시겠|내일 봐/);
  assert.ok(registerReference.length <= 1200);
  const prompt = api.buildPrompt('New message.', 'canonical', {...meta,recentContext:original,registerReference});
  assert.ok(prompt.includes(original));
  assert.ok(prompt.includes(registerReference));
  assert.match(prompt, /Earlier wording alone does not prove intimacy or status/);
  assert.match(prompt, /For the same pair, carry forward an established speech level/);
  assert.match(prompt, /never copy a prior mistranslation or transfer one pair’s register to another/);
  assert.equal(prompt.split(registerReference).length, 2);
  assert.equal(JSON.stringify(api.context.chat), before);
});

test('register evidence never uses stale swipes, partial/Google results, or another target language', () => {
  const api = loadPhraseDesk();
  const source = '"Are you coming?"';
  const msg = cached(api, source, '올 거야?');
  const state = msg.extra.phraseDesk.variants[api.hash(source)];
  const record = state.canonical;
  const rows = [{msg,source,who:'Friend'}];
  assert.match(api.previousRegisterReference(rows), /올 거야/);
  assert.equal(api.previousRegisterReference([{...rows[0],source:'"A different swipe."'}]), '');
  assert.equal(api.previousRegisterReference(rows,{code:'ja',key:'ja'}), '');
  record.partial = true;
  assert.equal(api.previousRegisterReference(rows), '');
  record.partial = false;
  record.complete = false;
  assert.equal(api.previousRegisterReference(rows), '');
  record.complete = true;
  record.engine = 'google';
  assert.equal(api.previousRegisterReference(rows), '');
  record.engine = 'profile';
  record.sourceHash = 'stale';
  assert.equal(api.previousRegisterReference(rows), '');
  record.sourceHash = api.hash(source);
  record.units[0].sourceText = 'different source';
  assert.equal(api.previousRegisterReference(rows), '');
  record.units[0].sourceText = source.slice(1,-1);
  delete record.source;
  record.pdSharedSource = true;
  const snapshot = JSON.stringify(msg);
  assert.match(api.previousRegisterReference(rows), /올 거야/);
  assert.equal(JSON.stringify(msg),snapshot);
});

test('only speech units from quoted passages are used, and reference length stays bounded', () => {
  const api = loadPhraseDesk();
  const source = '"Hey." ' + 'Narration only. '.repeat(30);
  const msg = cached(api, source, '안녕.');
  const record = msg.extra.phraseDesk.variants[api.hash(source)].canonical;
  record.units = [
    { quoteId:0, start:1, end:5, sourceText:'Hey.', ko:'안녕.' },
    { quoteId:-1, start:7, end:22, sourceText:source.slice(7,22), ko:'나레이션 전용.' },
  ];
  const rows = [{msg,source,who:'Friend'}];
  const evidence = api.previousRegisterReference(rows);
  assert.match(evidence, /안녕/);
  assert.doesNotMatch(evidence, /나레이션 전용/);
  const repeated = Array.from({length:3}, (_,i) => {
    const text = '"' + ('Are you there? '.repeat(25)).trim() + '"';
    return {msg:cached(api,text,'거기 있어? '.repeat(80)),source:text,who:'Friend '+i};
  });
  assert.ok(api.previousRegisterReference(repeated).length <= 1200);
});

test('default Korean dialogue rules work even when no previous translation exists', () => {
  const api = loadPhraseDesk();
  const source = 'Marvin turned to his friend Ronan. "What if she misses the train?"';
  const prompt = api.buildPrompt(source, 'canonical', {recentContext:'',voiceReference:'',registerReference:''});
  assert.match(prompt, /화자와 청자/);
  assert.match(prompt, /명시된 캐릭터별 번역 규칙을 우선/);
  assert.match(prompt, /원문과 설정에 드러난 관계와 태도/);
  assert.match(prompt, /같은 화자가 같은 청자에게 쓰던 반말·존댓말과 호칭/);
  assert.match(prompt, /의도적인 전환이 드러나지 않는 한 이어 간다/);
  assert.match(prompt, /단서가 부족할 때만 사회적 관례/);
  assert.doesNotMatch(prompt, /초면에는|친구끼리는 반말/);
  assert.match(prompt, /상대가 바뀌면 그 상대와의 관계를 따로 판단/);
  assert.match(prompt, /Message author \(may narrate other speakers\)/);
  assert.doesNotMatch(prompt, /Earlier wording|Primary source speaker|기차를 놓치면/);
  assert.ok(prompt.includes(source));
});

test('custom style and explicit character preferences are not silently replaced', () => {
  const api = loadPhraseDesk({seed:{
    translationPresetVersion:1,
    activeTranslationPresetId:'custom-1',
    translationPresets:[{id:'custom-1',name:'Custom',text:'CUSTOM STYLE: use polite dialogue.'}],
  }});
  const prompt = api.buildPrompt('Hello.', 'canonical', {recentContext:'',voiceReference:'',registerReference:''});
  assert.ok(prompt.startsWith('CUSTOM STYLE: use polite dialogue.'));
  assert.doesNotMatch(prompt, /같은 화자가 같은 청자에게 쓰던|한국어 소설의/);
  const withCache = api.buildPrompt('Hello.', 'canonical', {registerReference:'cached sample'});
  assert.match(withCache, /never copy a prior mistranslation/);
  assert.match(withCache, /cached sample/);
});

test('one chat request uses the selected style, toggles stay local and retranslation uses the original', async () => {
  const api = loadPhraseDesk({seed:{profile:'test', targetLanguage:'ko', chatMode:'ko', chatMaxTokens:10000}});
  const source = '"All right."\n\nHe smiled.';
  const msg = {name:'Lou', mes:source, extra:{}};
  const prior = cached(api, '"Ready?"', '준비됐어?');
  api.context.chat = [prior, msg];
  api.context.chatId = 'fixture';
  const requests = [];
  api.context.ConnectionManagerRequestService = {
    async sendRequest(profile, messages, budget) {
      requests.push({profile, messages, budget});
      return {content:'"[u1]알았어.[/u1]"\n\n[u2]그가 웃었다.[/u2]'};
    },
  };
  const payload = {idx:1, msg, source:'Lou'};
  for (const reason of ['translated', 'hidden', 'cached']) {
    assert.equal((await api.translateMessagePayload(payload, false)).reason, reason);
    assert.equal(requests.length, 1);
    assert.equal(msg.mes, source);
  }
  assert.equal(msg.extra.display_text, '"알았어."\n\n그가 웃었다.');
  assert.equal((await api.translateMessagePayload(payload, true)).reason, 'translated');
  assert.equal(requests.length, 2);
  assert.equal(msg.mes, source);
  for (const [i, {profile, messages, budget}] of requests.entries()) {
    assert.equal(profile, 'test');
    assert.equal(budget, 10000);
    assert.equal(messages.length, 1);
    const [{role, content}] = messages;
    assert.equal(role, 'user');
    const style = api.globalPrompt().replace('{{target_language}}', 'Korean');
    assert.equal(content.split(style).length, 2);
    assert.ok(content.indexOf('준비됐어?') < content.indexOf(style));
    assert.ok(content.indexOf(style) < content.indexOf('Phrase Desk mandatory output contract:'));
    assert.equal(content.includes('Fresh retranslation:'), i === 1);
    assert.equal(content.split('준비됐어?').length, 2);
    assert.doesNotMatch(content, /알았어|그가 웃었다/);
    assert.ok(content.endsWith('<source_text>\n"[u1]All right.[/u1]"\n\n[u2]He smiled.[/u2]\n</source_text>'));
  }
});

test('only the Korean output default changes with target, keeping user text and format rules separate', () => {
  const api = loadPhraseDesk({seed:{targetLanguage:'ko'}});
  const meta = {registerReference:'준비됐어?', canonicalUnitCount:1};
  const before = JSON.stringify(api.settings);
  const korean = api.buildPrompt('Hello.', 'canonical', meta);
  assert.ok(api.globalPrompt().length < 1200);
  assert.doesNotMatch(api.globalPrompt(), /PDU|PD_FMT/);
  assert.equal(JSON.stringify(api.settings), before);
  for (const code of ['ja','fr','es','en']) {
    api.settings.targetLanguage = code;
    const prompt = api.buildPrompt('Hello.', 'canonical', meta);
    assert.doesNotMatch(prompt, /준비됐어|같은 화자가 같은 청자에게 쓰던|한국어 소설의/);
    assert.match(prompt, /PD_FMT/);
  }
  api.settings.targetLanguage = 'ko';
  api.settings.activeTranslationPresetId = 'custom-1';
  api.settings.translationPresets = [{id:'custom-1', name:'My style', text:'Write {{target_language}}.'}];
  const custom = api.buildPrompt('Hello.', 'canonical', meta);
  assert.ok(custom.startsWith('Write Korean.'));
  const contract = 'Phrase Desk mandatory output contract:';
  assert.equal(custom.slice(custom.indexOf(contract)), korean.slice(korean.indexOf(contract)));
});

test('a wrong cached voice cannot become an instruction or displace a character rule', () => {
  const api = loadPhraseDesk({seed:{targetLanguage:'ko'}});
  const prior = cached(api, '"Good morning."', '좋은 아침이야.');
  const msg = {name:'Narrator', mes:'"Have we met?"'};
  api.context.chat = [prior, msg];
  api.settings.characterPrompts = {[api.currentChar()]:'Use mutual polite speech.'};
  const meta = {targetIndex:1, targetMsg:msg, canonicalUnitCount:1};
  const rows = [];
  meta.recentContext = api.contextLines(meta, rows);
  meta.registerReference = api.previousRegisterReference(rows);
  const prompt = api.buildPrompt(msg.mes, 'canonical', meta);
  const order = ['Good morning.', 'Earlier wording alone does not prove intimacy or status', '좋은 아침이야.',
    'Message author (may narrate other speakers):', 'Phrase Desk literary translation',
    'Use mutual polite speech.', 'Phrase Desk mandatory output contract:', '<source_text>'];
  let previous = -1;
  for (const key of order) {
    const pos = prompt.indexOf(key);
    assert.ok(pos > previous, key);
    previous = pos;
  }
  assert.equal(prompt.split('좋은 아침이야.').length, 2);
  assert.ok(prompt.endsWith('<source_text>\n' + msg.mes + '\n</source_text>'));
});


test('Korean register lookup is bounded to the twelve preceding messages without expanding original scene context', () => {
  const api = loadPhraseDesk();
  const excluded = cached(api, '"Old outside."', '범위 밖 말투야.');
  const included = cached(api, '"Still here?"', '아직 여기 있어?');
  const filler = Array.from({length:11}, (_,i) => ({name:'ChatCity', mes:'Filler '+i}));
  const target = cached(api, '"The park."', '대상 번역이에요.');
  const future = cached(api, '"Later."', '미래 번역이야.');
  api.context.chat = [excluded, included, ...filler, target, future];
  const meta = {targetIndex:13,targetMsg:target};
  const rows = [];
  assert.equal(api.contextLines(meta, rows), api.contextLines(meta));
  assert.equal(rows.length, 1);
  const ref = api.previousRegisterReference(rows);
  assert.match(ref, /아직 여기 있어\?/);
  assert.doesNotMatch(ref, /범위 밖|대상 번역|미래 번역/);
  assert.doesNotMatch(api.contextLines(meta), /Still here|Filler 7/);
  assert.match(api.contextLines(meta), /Filler 8[\s\S]*Filler 10/);
});

test('dialogue reference includes original attribution around distinct quotes from one narrator', async () => {
  const api = loadPhraseDesk({seed:{profile:'test',targetLanguage:'ko',chatMode:'ko',chatMaxTokens:10000}});
  const source = 'Elio turned to Jiu. "Ready?" ' + 'The rain fell. '.repeat(9)
    + 'Hana addressed Mr. Park. "Welcome."';
  const plan = api.createCanonicalTranslationPlan(source);
  const hash = api.hash(source);
  const record = {
    schema:1,complete:true,partial:false,engine:'profile',targetLanguage:'ko',targetCode:'ko',
    source,sourceHash:hash,groups:plan.groups,
    units:plan.items.map(item=>({...item,ko:item.quoteId === 0 ? '준비됐어?' : item.quoteId === 1 ? '어서 오세요.' : '서술부.'})),
  };
  const prior = {name:'ChatCity',mes:source,extra:{phraseDesk:{activeKey:hash,variants:{[hash]:{original:source,originalHash:hash,canonical:record}}}}};
  const target = {name:'ChatCity',mes:'Elio turned to Jiu. "The park."',extra:{}};
  api.context.chat = [prior, ...Array.from({length:4}, (_,i)=>({name:'ChatCity',mes:'Narration '+i})), target];
  api.context.chatId = 'fixture';
  const requests = [];
  api.context.ConnectionManagerRequestService = {async sendRequest(profile,messages,budget) {
    requests.push({profile,messages,budget});
    return {content:'[u1]엘리오가 지우에게 돌아섰다.[/u1] "[u2]공원이야.[/u2]"'};
  }};
  assert.equal((await api.translateMessagePayload({idx:5,msg:target,source:'ChatCity'},false)).reason,'translated');
  assert.equal(requests.length,1);
  assert.equal(requests[0].messages.length,1);
  const prompt = requests[0].messages[0].content;
  const register = prompt.slice(prompt.indexOf('Earlier Korean dialogue excerpts'),prompt.indexOf('Message author (may narrate other speakers):'));
  assert.match(register,/Source excerpt: Ready\?[\s\S]*Earlier translation: 준비됐어\?[\s\S]*Nearby original: Elio turned to Jiu\./);
  assert.match(register,/Source excerpt: Welcome\.[\s\S]*Earlier translation: 어서 오세요\.[\s\S]*Hana addressed Mr\. Park\./);
  assert.doesNotMatch(register,/서술부/);
  assert.match(register,/same pair/);
  assert.match(register,/transfer one pair’s register to another/);
  assert.equal(target.mes,'Elio turned to Jiu. "The park."');
});

test('under a tight register budget, one sample per recent message precedes a second from one narrator', () => {
  const api = loadPhraseDesk();
  const rows = [];
  for (let i=0;i<6;i++) {
    const a = ('First dialogue '+i+' ').repeat(10).trim();
    const b = ('Second dialogue '+i+' ').repeat(10).trim();
    const source = 'Speaker '+i+' addressed a friend. "'+a+'" Then another listener. "'+b+'"';
    const plan = api.createCanonicalTranslationPlan(source);
    const hash = api.hash(source);
    const record = {schema:1,complete:true,partial:false,engine:'profile',targetLanguage:'ko',source,sourceHash:hash,groups:plan.groups,
      units:plan.items.map(item=>({...item,ko:('말투 '+i+' '+item.quoteId+' ').repeat(20).trim()}))};
    const msg = {name:'ChatCity',mes:source,extra:{phraseDesk:{variants:{[hash]:{original:source,canonical:record}}}}};
    rows.push({msg,source,who:'ChatCity'});
  }
  const ref = api.previousRegisterReference(rows);
  assert.ok(ref.length <= 1200);
  assert.match(ref,/Second dialogue 5/);
  assert.match(ref,/Second dialogue 4/);
  assert.doesNotMatch(ref,/First dialogue 5/);
  assert.doesNotMatch(ref,/Second dialogue 0/);
});
