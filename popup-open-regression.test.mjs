import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('./index.js',import.meta.url),'utf8');
const section=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b,source.indexOf(a)+1));
test('notebook and save windows precede the first storage wait and prevent stale actions',()=>{
    const notebook=section('async function openNotebook()','function noteCopyText');
    assert.ok(notebook.indexOf("$('body').append(html)")<notebook.indexOf('await ensureLearningStorageReady()'));
    assert.ok(notebook.includes("[data-close-pop]"));
    assert.match(notebook,/await ensureLearningStorageReady\(\)[\s\S]*request !== notebookOpenRequest[\s\S]*pdChatWorkCurrent\(scope\)/);
    const save=section('async function openSaveModal(','function openEditNoteModal(');
    assert.ok(save.indexOf('showModal(')<save.indexOf('await ensureLearningStorageReady()'));
    assert.match(save,/button\.prop\('disabled', !ready\)[\s\S]*await ensureLearningStorageReady\(\)[\s\S]*pdModalWorkCurrent\(work\)/);
});
test('history bodies are rendered only on opening a record',()=>{
    const history=section('function openQuizHistory(){','function payloadFromEventArgs');
    assert.ok(history.indexOf('showModal(')<history.indexOf('if (!details.open) return;'));
    assert.ok(history.indexOf('if (!details.open) return;')<history.indexOf('body.innerHTML'));
    assert.match(history,/if \(!body \|\| body\.dataset\.rendered\) return;/);
});
