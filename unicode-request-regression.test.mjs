import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanContextForPrompt, sliceUnicodeReference, wellFormedRequestText } from './pd-safe-utils.js';
import { loadPhraseDesk } from './test-helpers.mjs';

const hasLoneSurrogate = text => /[\uD800-\uDFFF]/u.test(text);

test('UTF-16 reference cuts never separate a valid surrogate pair', () => {
  assert.equal(sliceUnicodeReference('a😀b', 0, 2), 'a');
  assert.equal(sliceUnicodeReference('a😀b', 2), 'b');
  assert.equal(sliceUnicodeReference('a😀b', -2), 'b');
  assert.equal(sliceUnicodeReference('a😀b', 1, 3), '😀');
  assert.equal(sliceUnicodeReference('a😀b', 0, Infinity), 'a😀b');
  assert.equal(sliceUnicodeReference('a😀b', 2, 2), '');
  assert.equal(sliceUnicodeReference('plain text', 2, 6), 'ain ');
});

test('prompt-context cleaning keeps the 2400 UTF-16-unit budget without invalid Unicode', () => {
  const text = 'a'.repeat(2399) + '🗓️' + 'z';
  const legacy = text.slice(0, 2400);
  assert.equal(hasLoneSurrogate(legacy), true);
  const result = cleanContextForPrompt(text);
  assert.equal(result, 'a'.repeat(2399));
  assert.equal(hasLoneSurrogate(result), false);
  assert.equal(cleanContextForPrompt(text, Infinity), text);
  assert.equal(cleanContextForPrompt('hello 😀 world'), 'hello 😀 world');
});

test('head-and-tail clips preserve valid text and never produce a lone surrogate', () => {
  const api = loadPhraseDesk();
  const original = 'a😀b🗓️c𐐷d '.repeat(45);
  for (let budget=1; budget<180; budget++) {
    const clipped = api.clipReferenceText(original, budget);
    assert.ok(clipped.length <= budget, 'budget ' + budget);
    assert.equal(hasLoneSurrogate(clipped), false, 'budget ' + budget);
  }
  assert.equal(api.clipReferenceText('unchanged 😀', 100), 'unchanged 😀');
});

test('actual character and recent-message references never bisect emoji at budget limits', () => {
  const api = loadPhraseDesk();
  const desc = 'a'.repeat(1786) + '😀' + 'z'.repeat(100);
  api.context.characters = [{ data:{description:desc} }];
  const voice = api.currentCharacterVoiceReference();
  assert.equal(voice, 'Description: ' + 'a'.repeat(1786));
  assert.equal(hasLoneSurrogate(voice), false);
  assert.ok(voice.length <= 1800);
  const msg = { mes:'a'.repeat(2393) + '😀' + 'z'.repeat(100), is_user:true, name:'User' };
  const target = { mes:'Hello', name:'Character' };
  api.context.chat = [msg,target];
  const recent = api.contextLines({targetIndex:1,targetMsg:target});
  assert.equal(recent, 'User: ' + 'a'.repeat(2393));
  assert.equal(hasLoneSurrogate(recent), false);
  assert.ok(recent.length <= 2400);
  assert.equal(api.context.characters[0].data.description, desc);
  assert.equal(api.context.chat[0].mes,'a'.repeat(2393) + '😀' + 'z'.repeat(100));
});

test('outbound sanitizer preserves well-formed input and fixes only pre-existing lone surrogates', () => {
  const good = '한글 English 😀 𐐷 🗓️ [u1]text[/u1] <info>\n';
  assert.equal(wellFormedRequestText(good), good);
  assert.equal(wellFormedRequestText('a\uD83Db\uDC00c😀'), 'a\uFFFDb\uFFFDc😀');
  assert.equal(wellFormedRequestText('\uD83D\uDE00'), '😀');
});

test('actual AI request repairs invalid Unicode once, preserves request budget, results and valid prompts', async () => {
  const api = loadPhraseDesk({seed:{profile:'test'}});
  const requests = [];
  const events = [];
  api.sandbox.slothDebug = { record(type, data) { events.push({type,data}); } };
  api.context.ConnectionManagerRequestService = {
    async sendRequest(profile, messages, tokens, options) {
      const content = messages[0].content;
      if (hasLoneSurrogate(content)) throw new Error('Bad Request: invalid_json');
      requests.push({profile, role:messages[0].role, content, tokens, signal:options.signal});
      return {content:'정상 번역 😀'};
    },
  };
  const prompt = 'Text [u1]a😀\uD83D[/u1]';
  const result = await api.callAI(prompt, 8000, {preserveNonEmptyResponse:true,silentFailure:true});
  assert.equal(result, '정상 번역 😀');
  assert.equal(requests.length,1);
  assert.equal(requests[0].profile,'test');
  assert.equal(requests[0].role,'user');
  assert.equal(requests[0].tokens,8000);
  assert.equal(requests[0].content,'Text [u1]a😀\uFFFD[/u1]');
  assert.equal(prompt,'Text [u1]a😀\uD83D[/u1]');
  const warnings = events.filter(e=>e.type==='prompt-unicode-warning');
  assert.equal(warnings.length,1);
  assert.deepEqual(Object.keys(warnings[0].data).sort(), ['promptLength','type']);
  const valid = 'Input 𐐷😀';
  assert.equal(await api.callAI(valid,3000,{preserveNonEmptyResponse:true,silentFailure:true}), '정상 번역 😀');
  assert.equal(requests.length,2);
  assert.equal(requests[1].tokens,3000);
  assert.equal(requests[1].content,valid);
  assert.equal(events.filter(e=>e.type==='prompt-unicode-warning').length,1);
  const controller = new AbortController();
  controller.abort();
  assert.equal(await api.callAI(prompt,8000,{signal:controller.signal,silentFailure:true}), '');
  assert.equal(requests.length,2);
});
