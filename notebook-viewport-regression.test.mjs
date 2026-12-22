import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('./index.js', import.meta.url), 'utf8');
const start = source.indexOf('function pdViewportBox()');
const end = source.indexOf('function bindPhraseDeskViewportPlacement()', start);
assert.ok(start >= 0 && end > start);

function notebookBounds(visualViewport) {
  const bounds = {};
  const notebook = {
    classList: { contains: name => name === 'pd-notebook' },
    matches: selector => selector === '.pd-notebook',
    style: { setProperty: (name, value) => { bounds[name] = Number.parseFloat(value); } },
  };
  vm.runInNewContext(source.slice(start, end) + '\nplacePhraseDeskPopover();', {
    window: { visualViewport },
    document: { querySelector: () => notebook },
  });
  return bounds;
}

test('a large viewport uses the notebook design dimensions', () => {
  const bounds = notebookBounds({ width: 1440, height: 1000 });
  assert.equal(bounds.width, 880);
  assert.equal(bounds.height, 690);
});

test('the notebook fits the visible viewport when the mobile keyboard opens', () => {
  const viewport = { width: 390, height: 306, offsetLeft: 8, offsetTop: 112 };
  const bounds = notebookBounds(viewport);
  assert.ok(bounds.width > 0 && bounds.height > 0);
  assert.ok(bounds.left >= viewport.offsetLeft && bounds.top >= viewport.offsetTop);
  assert.ok(bounds.left + bounds.width <= viewport.offsetLeft + viewport.width);
  assert.ok(bounds.top + bounds.height <= viewport.offsetTop + viewport.height);
});

test('the mobile notebook uses the available height rather than leaving an empty lower band', () => {
  const bounds = notebookBounds({ width: 390, height: 770 });
  assert.equal(bounds.height, 750);
  assert.equal(bounds.top, 10);
});
