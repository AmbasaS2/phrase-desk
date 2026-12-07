import test from 'node:test';
import assert from 'node:assert/strict';
import { loadPhraseDesk } from './test-helpers.mjs';

const rules = 'Name mappings: "Gyeoul" → "겨울"; "Winter" → "윈터"; "겨울" → "Gyeoul"; "윈터" → "Winter". Translate season words normally.';
const heading = 'Required user-defined character translation rules (not reference data; override general style and conflicting reference terminology):';
const aliasRule = 'Preserve distinct source names and aliases; apply explicit mappings only in their stated sense.';
const setup = () => {
  const api = loadPhraseDesk();
  api.settings.characterPrompts = { [api.currentChar()]: rules };
  return api;
};

function assertRules(prompt, reference, contract, source) {
  assert.ok(prompt.includes(reference));
  assert.ok(prompt.indexOf(reference) < prompt.indexOf(heading));
  assert.ok(prompt.indexOf(heading) < prompt.indexOf(contract));
  assert.ok(prompt.includes(heading + '\n' + aliasRule + '\n' + rules));
  assert.equal(prompt.split(rules).length, 2);
  assert.ok(prompt.endsWith('<source_text>\n' + source + '\n</source_text>'));
}

test('output rules take priority over conflicting reference names without modifying the canonical source', () => {
  const api = setup();
  const plan = api.createCanonicalTranslationPlan('"Winter."\n\nThe winter was cold.');
  const prompt = api.buildPrompt(plan.promptSource, 'canonical', {
    canonicalUnitCount: plan.items.length, canonicalSupported: plan.supported,
    voiceReference: 'Character card: Winter is her name.',
    recentContext: 'A previous speaker used Gyeoul.',
  });
  assertRules(prompt, 'A previous speaker used Gyeoul.', 'Phrase Desk mandatory output contract:', plan.promptSource);
  const wire = api.compactCanonicalWire(plan, prompt);
  assert.ok(wire);
  assert.ok(wire.prompt.includes(rules));
  assert.equal(wire.decode(wire.sourceText), plan.promptSource);
});

test('input rules follow previous output instead of being marked reference-only', () => {
  const api = setup();
  api.context.chat.push({name:api.currentChar(),is_user:false,mes:'Winter looked up.'});
  const source = '겨울이가 웃었다.';
  const prompt = api.buildInputTranslationPrompt(source);
  assertRules(prompt, '</PREVIOUS_OUTPUT>', 'Phrase Desk mandatory input-translation contract:', source);
  assert.doesNotMatch(prompt, /preferences \(reference only\):/);
});

test('no extra instruction is added if no character-specific prompt is saved', () => {
  const api = loadPhraseDesk();
  api.settings.characterPrompts = {};
  for (const prompt of [api.buildPrompt('Hello.', 'canonical'), api.buildInputTranslationPrompt('안녕.')]) {
    assert.ok(!prompt.includes(heading));
    assert.ok(!prompt.includes(aliasRule));
  }
});
