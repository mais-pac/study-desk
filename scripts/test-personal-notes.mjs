import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

const key = 'cs9618.personal-notes.v1';
const code = await readFile('assets/js/personal-notes.js', 'utf8');
const source = file => readFile(file, 'utf8');
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function until(check) { for (let i = 0; i < 40; i++) { if (check()) return; await wait(15); } assert.fail('Condition did not become true'); }
async function page(file = 'notes.html', suffix = '', setup = () => {}) {
  const dom = new JSDOM(await source(file), {url:`https://example.test/notes.html${suffix}`,runScripts:'outside-only',pretendToBeVisual:true});
  const w = dom.window, d = w.document;
  w.confirm = () => true; w.scrollTo = () => {}; w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.URL.createObjectURL = blob => { w.lastBlob = blob; return 'blob:test'; }; w.URL.revokeObjectURL = () => {};
  const anchorClick = w.HTMLAnchorElement.prototype.click;
  w.HTMLAnchorElement.prototype.click = function () { if (this.hasAttribute('download')) w.lastDownload = this.download; else anchorClick.call(this); };
  w.fetch = () => assert.fail('Personal notes must not make a network request');
  setup(w,d); w.eval(code); return dom;
}
const input = (w, el, value) => { el.value = value; el.dispatchEvent(new w.Event('input',{bubbles:true})); };
const editorInput = (w, d, html) => { const editor = d.getElementById('personal-editor'); editor.innerHTML = html; editor.dispatchEvent(new w.Event('input',{bubbles:true})); };
const stored = w => JSON.parse(w.localStorage.getItem(key));

for (const file of ['notes.html','public-desk/pages/notes.html']) {
  test(`${file}: personal notes are the default and study links stay separate`, async () => {
    const dom = await page(file); const w = dom.window, d = w.document;
    try {
      assert.equal(d.getElementById('personal-notes').hidden,false);
      assert.equal(d.getElementById('study-notes').hidden,true);
      assert.equal(d.querySelector('.revision-tabs a[aria-current]').dataset.revisionView,'my-notes');
      assert.equal(d.getElementById('personal-editor').getAttribute('contenteditable'),'true');
      assert(d.querySelector('#personal-file-input[multiple]'));
      assert.equal(stored(w).notes.length,1);
      d.querySelector('[data-revision-view="study-notes"]').click();
      assert.equal(d.getElementById('personal-notes').hidden,true);
      assert.equal(d.getElementById('study-notes').hidden,false);
      assert.equal(new URL(w.location.href).searchParams.get('view'),'study-notes');
      d.querySelector('[data-revision-view="my-notes"]').click();
      assert.equal(d.getElementById('personal-notes').hidden,false);
      assert.equal(d.getElementById('study-notes').hidden,true);
    } finally { w.close(); }
  });
}

test('paper and topic deep links still open study notes; a direct upload link opens My notes', async () => {
  for (const [suffix, expected] of [['?paper=paper-2','study-notes'],['?view=study-notes','study-notes'],['#study-notes','study-notes'],['#info-rep','study-notes'],['#upload-files','my-notes'],['?view=my-notes','my-notes']]) {
    const dom = await page('notes.html',suffix); const w = dom.window, d = w.document;
    try { assert.equal(d.body.dataset.revisionView,expected,suffix); assert.equal(d.getElementById(expected === 'my-notes' ? 'personal-notes' : 'study-notes').hidden,false,suffix); }
    finally { w.close(); }
  }
});

test('notes autosave, pin, search and remain independent after reload', async () => {
  const dom = await page(); const w = dom.window, d = w.document;
  try {
    input(w,d.getElementById('personal-title'),'Binary and hexadecimal');
    editorInput(w,d,'<h2>Conversions</h2><p>Use <strong>four bits</strong> per hex digit.</p>');
    assert.match(d.getElementById('personal-word-count').textContent,/7 words/);
    assert.equal(stored(w).notes[0].title,'Binary and hexadecimal');
    assert.match(stored(w).notes[0].html,/<strong>four bits<\/strong>/);
    d.getElementById('personal-pin').click();
    assert.equal(stored(w).notes[0].pinned,true);
    d.getElementById('personal-new').click(); input(w,d.getElementById('personal-title'),'Logic gates'); editorInput(w,d,'<p>AND needs both inputs.</p>');
    assert.equal(stored(w).notes.length,2);
    d.querySelector('[data-personal-filter="pinned"]').click();
    assert.equal(d.querySelectorAll('[data-personal-note]').length,1);
    assert.match(d.querySelector('[data-personal-note]').textContent,/Binary and hexadecimal/);
    d.querySelector('[data-personal-filter="all"]').click();
    input(w,d.getElementById('personal-search'),'four bits');
    assert.equal(d.querySelectorAll('[data-personal-note]').length,1);
    input(w,d.getElementById('personal-search'),'no such note'); assert.match(d.getElementById('personal-note-list').textContent,/No matching notes/);
    input(w,d.getElementById('personal-search'),'');
    const serialized = w.localStorage.getItem(key);
    const second = await page('notes.html','',win => win.localStorage.setItem(key,serialized));
    try { assert.equal(second.window.document.getElementById('personal-title').value,'Logic gates'); assert.match(second.window.document.getElementById('personal-editor').textContent,/AND needs both inputs/); assert.equal(second.window.document.querySelectorAll('[data-personal-note]').length,2); }
    finally { second.window.close(); }
  } finally { w.close(); }
});

test('stored and pasted HTML strips executable content but keeps safe formatting and links', async () => {
  const data = {version:1,active:'n-one',notes:[{id:'n-one',title:'Safe note',html:'<p onclick="alert(1)">Hello <strong>world</strong><script>bad()</script><a href="javascript:alert(1)">bad link</a><a href="https://example.test/resource">safe link</a><img src="x" onerror="alert(1)"></p>',pinned:false,createdAt:'2026-01-01',updatedAt:'2026-01-01',attachments:[]}]};
  const dom = await page('notes.html','',w => w.localStorage.setItem(key,JSON.stringify(data))); const w = dom.window, d = w.document;
  try {
    const editor = d.getElementById('personal-editor'); assert(editor.querySelector('strong')); assert(!editor.querySelector('script,img,[onclick]')); assert(!editor.querySelector('a[href^="javascript:"]')); assert(editor.querySelector('a[href="https://example.test/resource"]'));
    editorInput(w,d,'<p><b>Bold</b><iframe src="https://example.test"></iframe></p>'); assert(!stored(w).notes[0].html.includes('iframe')); assert.match(stored(w).notes[0].html,/<b>Bold<\/b>/);
  } finally { w.close(); }
});

test('formatting and link controls use the editor and preserve a safe selection', async () => {
  const dom = await page('notes.html','',w => { w.document.execCommand = (command,show,value) => { w.commands ||= []; w.commands.push([command,value]); const selection = w.getSelection(); if (selection.rangeCount) { const r = selection.getRangeAt(0); if (command === 'insertHTML') { r.deleteContents(); r.insertNode(r.createContextualFragment(value)); } if (command === 'createLink') { const link = w.document.createElement('a'); link.href = value; link.appendChild(r.extractContents()); r.insertNode(link); } } }; }); const w = dom.window, d = w.document;
  try {
    const editor = d.getElementById('personal-editor'); editor.innerHTML = '<p>Important</p>'; const range = d.createRange(); range.selectNodeContents(editor.firstChild); const selection = w.getSelection(); selection.removeAllRanges(); selection.addRange(range); d.dispatchEvent(new w.Event('selectionchange'));
    d.querySelector('[data-format="bold"]').click(); assert.deepEqual(w.commands.at(-1),['bold',null]);
    const style = d.getElementById('personal-format'); style.value = 'h2'; style.dispatchEvent(new w.Event('change')); assert.deepEqual(w.commands.at(-1),['formatBlock','h2']);
    d.getElementById('personal-link').click(); assert(d.getElementById('personal-link-dialog').hasAttribute('open')); input(w,d.getElementById('personal-link-url'),'javascript:alert(1)'); d.getElementById('personal-link-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true})); assert.match(d.getElementById('personal-link-error').textContent,/valid/);
    input(w,d.getElementById('personal-link-url'),'example.test/guide'); d.getElementById('personal-link-form').dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true})); assert.equal(d.getElementById('personal-link-dialog').hasAttribute('open'),false); assert(editor.querySelector('a[href="https://example.test/guide"]'));
  } finally { w.close(); }
});

test('file uploads are local, persist after reload, download and can be removed', async () => {
  const dom = await page(); const w = dom.window, d = w.document;
  try {
    const upload = d.getElementById('personal-file-input'); const file = new w.File(['revision content'],'lesson.txt',{type:'text/plain'});
    Object.defineProperty(upload,'files',{configurable:true,value:[file]}); upload.dispatchEvent(new w.Event('change'));
    await until(() => d.querySelectorAll('.personal-file').length === 1);
    assert.match(d.getElementById('personal-file-count').textContent,/1 file/); assert.equal(stored(w).notes[0].attachments[0].name,'lesson.txt');
    const fileId = stored(w).notes[0].attachments[0].id; assert(w.localStorage.getItem(`cs9618.personal-file.v1:${fileId}`));
    const serialized = w.localStorage.getItem(key), bytes = w.localStorage.getItem(`cs9618.personal-file.v1:${fileId}`);
    const second = await page('notes.html','',win => { win.localStorage.setItem(key,serialized); win.localStorage.setItem(`cs9618.personal-file.v1:${fileId}`,bytes); });
    try { assert.match(second.window.document.querySelector('.personal-file').textContent,/lesson.txt/); second.window.document.querySelector('[data-file-action="download"]').click(); await until(() => second.window.lastDownload); assert.equal(second.window.lastDownload,'lesson.txt'); assert.equal(second.window.lastBlob.size,file.size); }
    finally { second.window.close(); }
    d.querySelector('[data-file-action="remove"]').click(); await until(() => d.querySelectorAll('.personal-file').length === 0); assert.equal(w.localStorage.getItem(`cs9618.personal-file.v1:${fileId}`),null);
  } finally { w.close(); }
});

test('deleting the final note creates a blank notebook and export downloads formatted HTML', async () => {
  const dom = await page(); const w = dom.window, d = w.document;
  try {
    input(w,d.getElementById('personal-title'),'Test note'); editorInput(w,d,'<p><strong>Keep this</strong></p>'); d.getElementById('personal-export').click(); assert.equal(w.lastDownload,'Test-note.html'); assert.equal(w.lastBlob.type,'text/html;charset=utf-8');
    d.getElementById('personal-delete').click(); assert.equal(stored(w).notes.length,1); assert.equal(d.getElementById('personal-title').value,''); assert.equal(d.getElementById('personal-editor').innerHTML,'');
  } finally { w.close(); }
});
