/* My notes — a private, browser-local notebook for the Revision notes page. */
(function () {
  'use strict';
  const host = document.getElementById('personal-notes-app');
  if (!host || host.dataset.ready) return;
  host.dataset.ready = 'true';

  const KEY = 'cs9618.personal-notes.v1';
  const FILE_PREFIX = 'cs9618.personal-file.v1:';
  const MAX_FILE = 10 * 1024 * 1024;
  const MAX_TOTAL = 50 * 1024 * 1024;
  const HIGHLIGHT = '#f8d58d';
  const paths = {
    plus: '<path d="M12 5v14M5 12h14"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/>',
    note: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6M8 9h2"/>',
    pin: '<path d="m16 3 5 5-3 1-3 4v3l-2 2-3-3-3-3 2-2h3l4-3zM8 16l-5 5"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M5 16v4h14v-4"/>', upload: '<path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4"/>',
    bold: '<path d="M6 12h8a4 4 0 0 1 0 8H6zM6 4h7a4 4 0 0 1 0 8H6z"/>',
    italic: '<path d="M19 4h-9M14 20H5M15 4 9 20"/>', underline: '<path d="M6 3v7a6 6 0 0 0 12 0V3M4 21h16"/>',
    strike: '<path d="M17 5c-1-2-3-3-5-3-3 0-5 2-5 4 0 2 2 3 5 3M7 19c1 2 3 3 5 3 3 0 5-2 5-4 0-2-2-3-5-3M3 12h18"/>',
    bullets: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="3" cy="6" r=".7"/><circle cx="3" cy="12" r=".7"/><circle cx="3" cy="18" r=".7"/>',
    numbers: '<path d="M10 6h11M10 12h11M10 18h11M3 3h1v6M3 9h3M3 13c0-1 3-2 3 0 0 1-3 3-3 4h3M3 20h3"/>',
    quote: '<path d="M3 13h4v6H3v-6c0-4 2-6 5-7M13 13h4v6h-4v-6c0-4 2-6 5-7"/>',
    link: '<path d="M10 13a5 5 0 0 0 7 .5l3-3a5 5 0 0 0-7-7l-1.5 1.5M14 11a5 5 0 0 0-7-.5l-3 3a5 5 0 0 0 7 7l1.5-1.5"/>',
    highlight: '<path d="m14 3 7 7-8 8H6l-3-3 8-8M11 6l7 7M3 21h18"/>',
    undo: '<path d="M3 10h11a6 6 0 0 1 0 12M3 10l5-5M3 10l5 5"/>', redo: '<path d="M21 10H10a6 6 0 0 0 0 12M21 10l-5-5M21 10l-5 5"/>',
    clear: '<path d="M4 4h16M8 4v16M16 4v8M3 3l18 18"/>', pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>', eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    bulb: '<path d="M9 18h6M10 22h4M8 14a6 6 0 1 1 8 0c-1 1-1 2-1 2H9s0-1-1-2Z"/>',
    eraser: '<path d="m15 3 6 6-10 10H6l-4-4L15 3ZM8 10l6 6M11 19h10"/>', image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m21 15-5-5L5 21"/>'
  };
  const icon = (name, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${paths[name] || paths.file}</svg>`;
  const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id = () => (window.crypto && typeof window.crypto.randomUUID === 'function') ? window.crypto.randomUUID() : `n-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`;
  const validId = value => typeof value === 'string' && /^[a-z0-9_-]{1,100}$/i.test(value);
  const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : new Date().toISOString();
  const titleOf = note => note.title.trim() || 'Untitled note';
  const makeNote = () => { const now = new Date().toISOString(); return { id: id(), title: '', html: '', pinned: false, createdAt: now, updatedAt: now, attachments: [] }; };

  const allowed = new Set(['P','DIV','BR','STRONG','B','EM','I','U','S','STRIKE','UL','OL','LI','H1','H2','H3','H4','H5','H6','BLOCKQUOTE','PRE','CODE','SPAN','MARK','A','FONT']);
  const discard = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','FORM','INPUT','BUTTON','TEMPLATE','NOSCRIPT','VIDEO','AUDIO','IMG']);
  function safeURL(value) {
    if (typeof value !== 'string') return null;
    const raw = value.trim();
    if (!raw) return null;
    try { const url = new URL(raw, 'https://example.invalid/'); return ['https:','http:','mailto:'].includes(url.protocol) && !/^[\s\u0000-\u001f]*javascript:/i.test(raw) ? raw : null; } catch (_) { return null; }
  }
  function sanitize(html) {
    if (typeof html !== 'string' || !html) return '';
    const template = document.createElement('template');
    template.innerHTML = html;
    const clean = node => {
      if (node.nodeType === 3) return document.createTextNode(node.nodeValue || '');
      if (node.nodeType !== 1) return document.createDocumentFragment();
      const tag = node.tagName.toUpperCase();
      if (discard.has(tag)) return document.createDocumentFragment();
      if (!allowed.has(tag)) { const fragment = document.createDocumentFragment(); for (const child of [...node.childNodes]) fragment.appendChild(clean(child)); return fragment; }
      const out = document.createElement(tag === 'FONT' ? 'span' : tag.toLowerCase());
      if (tag === 'A') { const href = safeURL(node.getAttribute('href')); if (href) { out.setAttribute('href', href); out.setAttribute('rel','noopener noreferrer'); out.setAttribute('target','_blank'); } }
      if (tag === 'OL' && Number.isInteger(Number(node.getAttribute('start'))) && Number(node.getAttribute('start')) > 0) out.setAttribute('start', node.getAttribute('start'));
      if (tag === 'LI' && Number.isInteger(Number(node.getAttribute('value'))) && Number(node.getAttribute('value')) > 0) out.setAttribute('value', node.getAttribute('value'));
      const style = node.style || {};
      const align = style.textAlign;
      if (['left','center','right','justify'].includes(align)) out.style.textAlign = align;
      if (style.fontWeight && /^(bold|700|600|800|900)$/.test(style.fontWeight)) out.style.fontWeight = 'bold';
      if (style.fontStyle === 'italic') out.style.fontStyle = 'italic';
      if (style.textDecoration && /underline|line-through/.test(style.textDecoration)) out.style.textDecoration = style.textDecoration.includes('underline') ? 'underline' : 'line-through';
      const bg = style.backgroundColor || '';
      if (bg && /^(#f8d58d|rgb\(\s*248[, ]+213[, ]+141\s*\)|rgba\(\s*248[, ]+213[, ]+141[, ]+1\s*\))$/i.test(bg.replace(/\s+/g,' '))) { out.style.backgroundColor = HIGHLIGHT; out.style.color = '#311c14'; }
      if (tag === 'FONT' && (node.getAttribute('color') === HIGHLIGHT || node.getAttribute('color') === 'yellow')) { out.style.backgroundColor = HIGHLIGHT; out.style.color = '#311c14'; }
      for (const child of [...node.childNodes]) out.appendChild(clean(child));
      return out;
    };
    const result = document.createElement('div');
    for (const node of [...template.content.childNodes]) result.appendChild(clean(node));
    return result.innerHTML;
  }
  function plain(html) {
    const box = document.createElement('div');
    box.innerHTML = sanitize(html).replace(/<br\s*\/?\s*>|<\/(?:p|div|h[1-6]|li|blockquote|pre)>/gi, ' ');
    return (box.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (saved && saved.version === 1 && Array.isArray(saved.notes)) {
        const seen = new Set();
        const notes = saved.notes.filter(n => n && validId(n.id) && !seen.has(n.id) && seen.add(n.id)).map(n => ({
          id: n.id, title: typeof n.title === 'string' ? n.title.slice(0, 120) : '', html: sanitize(n.html), pinned: n.pinned === true,
          createdAt: date(n.createdAt), updatedAt: date(n.updatedAt), attachments: Array.isArray(n.attachments) ? n.attachments.filter(f => f && validId(f.id) && typeof f.name === 'string' && Number.isFinite(f.size) && f.size >= 0 && f.size <= MAX_FILE).map(f => ({ id:f.id, name:f.name.slice(0, 255), type:typeof f.type === 'string' ? f.type.slice(0, 150) : '', size:f.size, addedAt:date(f.addedAt) })) : []
        }));
        if (notes.length) return { notes, active: notes.some(n => n.id === saved.active) ? saved.active : notes[0].id };
      }
    } catch (_) { /* An invalid or unavailable store must not block the editor. */ }
    const note = makeNote(); return { notes: [note], active: note.id };
  }
  let state = load();
  const active = () => state.notes.find(n => n.id === state.active) || state.notes[0];
  let filter = 'all', search = '', range = null, savedTimer = null, noticeTimer = null;
  let dbPromise = null, fileMode = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      let request;
      try { request = window.indexedDB.open('cs9618-personal-notes', 1); } catch (error) { reject(error); return; }
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('files')) request.result.createObjectStore('files'); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Could not open file storage'));
      request.onblocked = () => reject(new Error('File storage is blocked'));
    });
    return dbPromise;
  }
  function dbOperation(mode, action) {
    return openDB().then(db => new Promise((resolve, reject) => {
      let value;
      const tx = db.transaction('files', mode);
      const request = action(tx.objectStore('files'));
      if (request) request.onsuccess = () => { value = request.result; };
      tx.oncomplete = () => resolve(value);
      tx.onerror = () => reject(tx.error || new Error('File storage failed'));
      tx.onabort = () => reject(tx.error || new Error('File storage was interrupted'));
    }));
  }
  const fileData = file => new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(reader.error || new Error('Could not read file')); reader.readAsDataURL(file); });
  function blobFromData(data) {
    const match = /^data:([^;,]*)(?:;charset=[^;,]+)?;base64,(.*)$/i.exec(data || '');
    if (!match) return null;
    const binary = atob(match[2]); const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: match[1] || 'application/octet-stream' });
  }
  const files = {
    async put(key, file) {
      try { await dbOperation('readwrite', store => store.put(file, key)); fileMode = 'indexed'; return; }
      catch (_) { fileMode = 'fallback'; const data = await fileData(file); try { localStorage.setItem(FILE_PREFIX + key, data); } catch (error) { throw new Error('This browser could not save that file. Storage may be full; try a smaller file.'); } }
    },
    async get(key) {
      try { const value = await dbOperation('readonly', store => store.get(key)); if (value instanceof Blob) return value; }
      catch (_) { /* Fall back to small locally stored files. */ }
      try { return blobFromData(localStorage.getItem(FILE_PREFIX + key)); } catch (_) { return null; }
    },
    async remove(key) {
      try { await dbOperation('readwrite', store => store.delete(key)); } catch (_) { /* Fallback key is cleaned below. */ }
      try { localStorage.removeItem(FILE_PREFIX + key); } catch (_) { /* Nothing else to clean. */ }
    }
  };

  host.innerHTML = `
    <div class="personal-notice" id="personal-notice" role="status" aria-live="polite"></div>
    <div class="personal-layout">
      <aside class="personal-sidebar" aria-label="Notebook">
        <div class="personal-side-heading"><h2>Your notebook</h2><span id="personal-total">0 notes</span></div>
        <button type="button" class="personal-button primary personal-new" id="personal-new">${icon('plus')} New note</button>
        <div class="personal-search">${icon('search')}<input type="search" id="personal-search" placeholder="Find a note…" aria-label="Search notes"></div>
        <div class="personal-filters" aria-label="Filter notes"><button type="button" class="personal-filter" data-personal-filter="all" aria-pressed="true">All notes</button><button type="button" class="personal-filter" data-personal-filter="pinned" aria-pressed="false">Pinned</button></div>
        <div class="personal-note-list" id="personal-note-list" aria-label="Your notes"></div>
        <div class="personal-side-tip">${icon('bulb')}<div><strong>A little goes a long way.</strong><p>Use headings and short lists for quick revision. Pin the notes you return to most.</p></div></div>
      </aside>
      <div class="personal-work">
        <article class="personal-editor" aria-label="Note editor">
          <header class="personal-editor-header"><div class="personal-editor-meta"><span>Personal note</span><span class="personal-save" id="personal-save" data-state="saved" role="status">Saved on this device</span></div><div class="personal-title-row"><input type="text" id="personal-title" maxlength="120" placeholder="Untitled note" aria-label="Note title"><div class="personal-title-actions"><button type="button" class="personal-icon" id="personal-pin" title="Pin note" aria-label="Pin note" aria-pressed="false">${icon('pin')}</button><button type="button" class="personal-icon danger" id="personal-delete" title="Delete note" aria-label="Delete note">${icon('trash')}</button></div></div></header>
          <div class="personal-toolbar" role="toolbar" aria-label="Text formatting">
            <div class="personal-tool-group"><select class="personal-format" id="personal-format" aria-label="Text style"><option value="p">Normal text</option><option value="h1">Heading 1</option><option value="h2">Heading 2</option><option value="h3">Heading 3</option><option value="blockquote">Quote</option><option value="pre">Code block</option></select></div>
            <div class="personal-tool-group"><button type="button" class="personal-icon" data-format="bold" aria-label="Bold" title="Bold (Ctrl/⌘ + B)" aria-pressed="false">${icon('bold')}</button><button type="button" class="personal-icon" data-format="italic" aria-label="Italic" title="Italic (Ctrl/⌘ + I)" aria-pressed="false">${icon('italic')}</button><button type="button" class="personal-icon" data-format="underline" aria-label="Underline" title="Underline (Ctrl/⌘ + U)" aria-pressed="false">${icon('underline')}</button><button type="button" class="personal-icon" data-format="strikeThrough" aria-label="Strikethrough" title="Strikethrough" aria-pressed="false">${icon('strike')}</button></div>
            <div class="personal-tool-group"><button type="button" class="personal-icon" data-format="insertUnorderedList" aria-label="Bullet list" title="Bullet list" aria-pressed="false">${icon('bullets')}</button><button type="button" class="personal-icon" data-format="insertOrderedList" aria-label="Numbered list" title="Numbered list" aria-pressed="false">${icon('numbers')}</button><button type="button" class="personal-icon" data-format="highlight" aria-label="Highlight" title="Highlight" aria-pressed="false">${icon('highlight')}</button><button type="button" class="personal-icon" id="personal-link" aria-label="Insert link" title="Insert link">${icon('link')}</button></div>
            <div class="personal-tool-group"><button type="button" class="personal-icon" data-format="undo" aria-label="Undo" title="Undo">${icon('undo')}</button><button type="button" class="personal-icon" data-format="redo" aria-label="Redo" title="Redo">${icon('redo')}</button><button type="button" class="personal-icon" data-format="removeFormat" aria-label="Clear formatting" title="Clear formatting">${icon('clear')}</button></div>
          </div>
          <div class="personal-editor-body" id="personal-editor" contenteditable="true" role="textbox" aria-label="Note content" aria-multiline="true" aria-placeholder="Start writing here…" data-placeholder="Start writing here…&#10;Use headings, lists and highlights to make it yours." spellcheck="true"></div>
          <footer class="personal-editor-footer"><span id="personal-word-count">0 words · 0 characters</span><div class="personal-footer-actions"><button type="button" class="personal-button" id="personal-draw">${icon('pen')} Write / draw</button><button type="button" class="personal-button" id="personal-export" title="Download this note as a formatted HTML file; download attachments separately.">${icon('download')} Export note</button></div></footer>
        </article>
        <aside class="personal-files" id="upload-files" aria-label="Upload files">
          <div class="personal-files-header"><h2>Upload files</h2><span id="personal-file-count">0 files</span></div><p>Keep resources with this note.</p>
          <div class="personal-drop" id="personal-drop"><span class="personal-upload-icon">${icon('upload')}</span><strong>Drop files here</strong><small>PDFs, images, documents and more<br>Up to 10 MB each · 50 MB per note</small><button type="button" class="personal-button" id="personal-browse">Browse files</button><input type="file" id="personal-file-input" multiple hidden></div>
          <div class="personal-files-note">${icon('lock')}<span>Files stay on this device; nothing is sent to a server.</span></div><div class="personal-files-list" id="personal-files-list"></div>
        </aside>
      </div>
    </div>
    <dialog class="personal-dialog" id="personal-link-dialog" aria-labelledby="personal-link-title"><header class="personal-dialog-header"><h2 id="personal-link-title">Insert a link</h2><button type="button" class="personal-icon" data-close="personal-link-dialog" aria-label="Close link dialog">${icon('close')}</button></header><form class="personal-dialog-content" id="personal-link-form"><p>Link to a resource or reference you want to revisit.</p><label>Text<input type="text" id="personal-link-text" placeholder="Optional link text"></label><label>URL<input type="text" id="personal-link-url" placeholder="https://example.com" required></label><p class="personal-dialog-error" id="personal-link-error" role="alert"></p><div class="personal-dialog-actions"><button type="button" class="personal-button" data-close="personal-link-dialog">Cancel</button><button type="submit" class="personal-button primary">Add link</button></div></form></dialog>
    <dialog class="personal-dialog personal-draw-dialog" id="personal-draw-dialog" aria-labelledby="personal-draw-title"><header class="personal-dialog-header"><h2 id="personal-draw-title">Write or draw</h2><button type="button" class="personal-icon" data-close="personal-draw-dialog" aria-label="Close drawing dialog">${icon('close')}</button></header><div class="personal-dialog-content"><p>Use a mouse, touch or stylus. Your drawing is saved as a PNG attachment to this note.</p><div class="personal-draw-tools"><button type="button" class="personal-icon" id="personal-pen" title="Pen" aria-label="Pen" aria-pressed="true">${icon('pen')}</button><button type="button" class="personal-icon" id="personal-eraser" title="Eraser" aria-label="Eraser" aria-pressed="false">${icon('eraser')}</button><button type="button" class="personal-color" data-pen-color="#311c14" style="--pen:#311c14" aria-label="Brown pen" aria-pressed="true"><span></span></button><button type="button" class="personal-color" data-pen-color="#a43d15" style="--pen:#a43d15" aria-label="Orange pen" aria-pressed="false"><span></span></button><button type="button" class="personal-color" data-pen-color="#1e5f45" style="--pen:#1e5f45" aria-label="Green pen" aria-pressed="false"><span></span></button><button type="button" class="personal-color" data-pen-color="#245d94" style="--pen:#245d94" aria-label="Blue pen" aria-pressed="false"><span></span></button><select id="personal-pen-size" aria-label="Pen width"><option value="2">Thin</option><option value="4" selected>Medium</option><option value="8">Thick</option></select><span class="personal-spacer"></span><button type="button" class="personal-icon" id="personal-draw-undo" title="Undo stroke" aria-label="Undo stroke">${icon('undo')}</button><button type="button" class="personal-icon danger" id="personal-draw-clear" title="Clear drawing" aria-label="Clear drawing">${icon('trash')}</button></div><canvas class="personal-drawing" id="personal-drawing" width="900" height="480" aria-label="Drawing canvas">Your browser does not support drawing. You can upload a photo of your notes instead.</canvas><div class="personal-dialog-actions"><button type="button" class="personal-button" data-close="personal-draw-dialog">Cancel</button><button type="button" class="personal-button primary" id="personal-draw-save" disabled>${icon('download')} Save drawing</button></div></div></dialog>
    <dialog class="personal-dialog personal-preview-dialog" id="personal-preview-dialog" aria-labelledby="personal-preview-title"><header class="personal-dialog-header"><h2 id="personal-preview-title">File preview</h2><button type="button" class="personal-icon" data-close="personal-preview-dialog" aria-label="Close file preview">${icon('close')}</button></header><div class="personal-dialog-content" id="personal-preview-content"></div></dialog>`;

  const $ = selector => host.querySelector(selector);
  const editor = $('#personal-editor'), title = $('#personal-title'), list = $('#personal-note-list');
  const fileList = $('#personal-files-list'), fileInput = $('#personal-file-input'), drop = $('#personal-drop');
  const saveLabel = $('#personal-save'), notice = $('#personal-notice'), count = $('#personal-word-count');
  const dialog = name => $(`#personal-${name}-dialog`);
  const openDialog = name => { const box = dialog(name); if (typeof box.showModal === 'function') box.showModal(); else box.setAttribute('open',''); };
  const closeDialog = name => { const box = dialog(name); if (typeof box.close === 'function') box.close(); else box.removeAttribute('open'); };
  host.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => closeDialog(button.dataset.close.replace('personal-','').replace('-dialog',''))));
  function notify(message, kind = 'success') {
    clearTimeout(noticeTimer); notice.textContent = message; notice.dataset.kind = kind;
    if (kind !== 'error') noticeTimer = setTimeout(() => { notice.textContent = ''; delete notice.dataset.kind; }, 4000);
  }
  function saveStatus(status = 'saved') {
    saveLabel.dataset.state = status;
    saveLabel.textContent = status === 'error' ? 'Could not save on this device' : status === 'saving' ? 'Saving…' : 'Saved on this device';
  }
  function persist() {
    clearTimeout(savedTimer);
    try { localStorage.setItem(KEY, JSON.stringify({version: 1, notes: state.notes, active: state.active})); saveStatus(); return true; }
    catch (_) { saveStatus('error'); return false; }
  }
  function changed() {
    const note = active(); note.updatedAt = new Date().toISOString();
    const ok = persist(); if (ok) { saveStatus('saving'); savedTimer = setTimeout(() => saveStatus(), 300); }
    renderList(); updateCounts();
  }
  function formatDate(value) { try { return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' }).format(new Date(value)); } catch (_) { return ''; } }
  function formatSize(size) { if (size < 1024) return `${size} B`; if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`; return `${(size / 1024 / 1024).toFixed(size < 10 * 1024 * 1024 ? 1 : 0)} MB`; }
  function renderList() {
    const matching = state.notes.filter(n => (filter !== 'pinned' || n.pinned) && (!search || (titleOf(n) + ' ' + plain(n.html)).toLowerCase().includes(search))).sort((a,b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    list.innerHTML = matching.length ? matching.map(n => `<button type="button" class="personal-note-item" data-personal-note="${esc(n.id)}" aria-current="${n.id === state.active}">${icon('note')}<span><strong>${esc(titleOf(n))}</strong><small>${esc(plain(n.html).slice(0, 45) || 'No content yet · ' + formatDate(n.updatedAt))}</small></span>${n.pinned ? icon('pin','class="personal-note-pin"') : ''}</button>`).join('') : `<p class="personal-empty">${search ? 'No matching notes.' : 'No pinned notes yet.'}</p>`;
    $('#personal-total').textContent = `${state.notes.length} ${state.notes.length === 1 ? 'note' : 'notes'}`;
    const badge = document.getElementById('revision-note-count'); if (badge) badge.textContent = state.notes.length;
  }
  function updateCounts() {
    const text = plain(editor.innerHTML); const words = text ? text.split(/\s+/).length : 0;
    count.textContent = `${words} ${words === 1 ? 'word' : 'words'} · ${text.length} ${text.length === 1 ? 'character' : 'characters'}`;
  }
  function refreshPin() { const pin = $('#personal-pin'), note = active(); pin.setAttribute('aria-pressed', String(note.pinned)); pin.title = note.pinned ? 'Unpin note' : 'Pin note'; pin.setAttribute('aria-label', pin.title); }
  function renderFiles() {
    const attached = active().attachments;
    $('#personal-file-count').textContent = `${attached.length} ${attached.length === 1 ? 'file' : 'files'}`;
    fileList.innerHTML = attached.map(f => `<div class="personal-file">${icon(previewable(f) === 'image' ? 'image' : 'file')}<span title="${esc(f.name)}"><strong>${esc(f.name)}</strong><small>${esc(formatSize(f.size))} · ${esc(formatDate(f.addedAt))}</small></span><div class="personal-file-actions">${previewable(f) ? `<button type="button" class="personal-icon" data-file-action="preview" data-file-id="${esc(f.id)}" aria-label="Preview ${esc(f.name)}" title="Preview">${icon('eye')}</button>` : ''}<button type="button" class="personal-icon" data-file-action="download" data-file-id="${esc(f.id)}" aria-label="Download ${esc(f.name)}" title="Download">${icon('download')}</button><button type="button" class="personal-icon danger" data-file-action="remove" data-file-id="${esc(f.id)}" aria-label="Remove ${esc(f.name)}" title="Remove">${icon('trash')}</button></div></div>`).join('');
  }
  function showNote() {
    const note = active(); title.value = note.title; editor.innerHTML = sanitize(note.html); range = null;
    refreshPin(); renderList(); renderFiles(); updateCounts(); updateFormat();
  }
  function selectNote(noteId) {
    if (!state.notes.some(n => n.id === noteId)) return;
    state.active = noteId; persist(); showNote();
  }
  function newNote() {
    const note = makeNote(); state.notes.push(note); state.active = note.id; filter = 'all'; search = ''; $('#personal-search').value = ''; updateFilters(); persist(); showNote(); title.focus(); title.select();
  }
  function updateFilters() { host.querySelectorAll('[data-personal-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.personalFilter === filter))); }
  $('#personal-new').addEventListener('click', newNote);
  list.addEventListener('click', event => { const button = event.target.closest('[data-personal-note]'); if (button) selectNote(button.dataset.personalNote); });
  $('#personal-search').addEventListener('input', event => { search = event.target.value.trim().toLowerCase(); renderList(); });
  host.querySelectorAll('[data-personal-filter]').forEach(button => button.addEventListener('click', () => { filter = button.dataset.personalFilter; updateFilters(); renderList(); }));
  title.addEventListener('input', () => { active().title = title.value.slice(0, 120); changed(); });
  editor.addEventListener('input', () => { active().html = sanitize(editor.innerHTML); changed(); });
  $('#personal-pin').addEventListener('click', () => { const note = active(); note.pinned = !note.pinned; changed(); refreshPin(); notify(note.pinned ? 'Note pinned.' : 'Note unpinned.'); });
  $('#personal-delete').addEventListener('click', () => {
    const note = active(); if (!window.confirm(`Delete “${titleOf(note)}” and its attachments? This cannot be undone.`)) return;
    for (const file of note.attachments) files.remove(file.id).catch(() => {});
    state.notes = state.notes.filter(n => n.id !== note.id); if (!state.notes.length) state.notes.push(makeNote()); state.active = state.notes[0].id; persist(); showNote(); notify('Note deleted.');
  });

  function rememberSelection() { const selection = window.getSelection(); if (selection && selection.rangeCount && editor.contains(selection.anchorNode) && editor.contains(selection.focusNode)) range = selection.getRangeAt(0).cloneRange(); }
  function restoreSelection() {
    editor.focus(); const selection = window.getSelection(); if (!selection) return;
    if (range && editor.contains(range.commonAncestorContainer)) { selection.removeAllRanges(); selection.addRange(range); }
    else { const end = document.createRange(); end.selectNodeContents(editor); end.collapse(false); selection.removeAllRanges(); selection.addRange(end); }
  }
  function currentFormat() { const selection = window.getSelection(); if (!selection || !selection.rangeCount || !editor.contains(selection.anchorNode)) return 'p'; let node = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement; while (node && node !== editor) { if (['H1','H2','H3','P','BLOCKQUOTE','PRE'].includes(node.tagName)) return node.tagName.toLowerCase(); node = node.parentElement; } return 'p'; }
  function updateFormat() {
    $('#personal-format').value = currentFormat();
    host.querySelectorAll('[data-format][aria-pressed]').forEach(button => { let on = false; try { if (button.dataset.format === 'highlight') { const selection = window.getSelection(); let node = selection?.anchorNode?.nodeType === 1 ? selection.anchorNode : selection?.anchorNode?.parentElement; while (node && node !== editor) { if (node.tagName === 'MARK' || node.style?.backgroundColor) { on = true; break; } node = node.parentElement; } } else if (typeof document.queryCommandState === 'function') on = document.queryCommandState(button.dataset.format); } catch (_) { /* unsupported in some browsers */ } button.setAttribute('aria-pressed', String(!!on)); });
  }
  function setHighlight() {
    const selection = window.getSelection(); if (!selection || !selection.rangeCount) return;
    const selected = selection.getRangeAt(0); if (selected.collapsed) { if (typeof document.execCommand === 'function') document.execCommand('hiliteColor', false, HIGHLIGHT); return; }
    let node = selection.anchorNode.nodeType === 1 ? selection.anchorNode : selection.anchorNode.parentElement;
    while (node && node !== editor && node.tagName !== 'MARK') node = node.parentElement;
    if (node && node !== editor && node.tagName === 'MARK') { const parent = node.parentNode; while (node.firstChild) parent.insertBefore(node.firstChild, node); parent.removeChild(node); return; }
    const mark = document.createElement('mark'); try { mark.appendChild(selected.extractContents()); selected.insertNode(mark); selection.removeAllRanges(); const after = document.createRange(); after.selectNodeContents(mark); selection.addRange(after); } catch (_) { if (typeof document.execCommand === 'function') document.execCommand('hiliteColor', false, HIGHLIGHT); }
  }
  function command(name, value = null) {
    restoreSelection();
    if (name === 'highlight') setHighlight(); else if (typeof document.execCommand === 'function') document.execCommand(name, false, value);
    rememberSelection(); active().html = sanitize(editor.innerHTML); changed(); updateFormat();
  }
  const toolbar = $('.personal-toolbar');
  toolbar.addEventListener('mousedown', event => { if (event.target.closest('button')) event.preventDefault(); });
  toolbar.addEventListener('click', event => { const button = event.target.closest('[data-format]'); if (button) command(button.dataset.format); });
  $('#personal-format').addEventListener('change', event => command('formatBlock', event.target.value));
  document.addEventListener('selectionchange', () => { rememberSelection(); if (editor.contains(window.getSelection()?.anchorNode)) updateFormat(); });
  editor.addEventListener('keyup', () => { rememberSelection(); updateFormat(); });
  editor.addEventListener('mouseup', () => { rememberSelection(); updateFormat(); });
  editor.addEventListener('paste', event => {
    if (event.clipboardData?.files?.length) { event.preventDefault(); addFiles(event.clipboardData.files); return; }
    const html = event.clipboardData?.getData('text/html'), text = event.clipboardData?.getData('text/plain');
    if (!html && !text) return; event.preventDefault(); restoreSelection();
    if (html) { if (typeof document.execCommand === 'function') document.execCommand('insertHTML', false, sanitize(html)); else { const selection = window.getSelection(); if (selection?.rangeCount) { const fragment = selection.getRangeAt(0).createContextualFragment(sanitize(html)); selection.getRangeAt(0).deleteContents(); selection.getRangeAt(0).insertNode(fragment); } } }
    else if (typeof document.execCommand === 'function') document.execCommand('insertText', false, text);
    else { const selection = window.getSelection(); if (selection?.rangeCount) { const range = selection.getRangeAt(0); range.deleteContents(); range.insertNode(document.createTextNode(text)); } }
    active().html = sanitize(editor.innerHTML); changed(); rememberSelection();
  });
  editor.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); persist(); notify('Note saved on this device.'); } });

  $('#personal-link').addEventListener('mousedown', event => event.preventDefault());
  $('#personal-link').addEventListener('click', () => {
    rememberSelection(); const selected = window.getSelection()?.toString() || ''; $('#personal-link-text').value = selected; $('#personal-link-url').value = ''; $('#personal-link-error').textContent = ''; openDialog('link'); $('#personal-link-url').focus();
  });
  $('#personal-link-form').addEventListener('submit', event => {
    event.preventDefault(); let value = $('#personal-link-url').value.trim(); if (value && !/^[a-z][a-z\d+.-]*:/i.test(value)) value = 'https://' + value;
    const href = safeURL(value); if (!href || !/^(https?:\/\/|mailto:)/i.test(href)) { $('#personal-link-error').textContent = 'Enter a valid https://, http:// or mailto: link.'; return; }
    const text = $('#personal-link-text').value.trim() || value; closeDialog('link'); restoreSelection();
    const selection = window.getSelection(); const selected = selection?.rangeCount ? selection.getRangeAt(0) : null;
    if (selected && !selected.collapsed && (!text || text === selection.toString())) { if (typeof document.execCommand === 'function') document.execCommand('createLink', false, href); }
    else { if (typeof document.execCommand === 'function') document.execCommand('insertHTML', false, `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(text)}</a>`); else if (selected) { const link = document.createElement('a'); link.href = href; link.textContent = text; selected.deleteContents(); selected.insertNode(link); } }
    active().html = sanitize(editor.innerHTML); changed(); rememberSelection();
  });

  function previewable(file) { if (['image/png','image/jpeg','image/gif','image/webp','image/avif','image/bmp'].includes(file.type.toLowerCase()) || /\.(png|jpe?g|gif|webp|avif|bmp)$/i.test(file.name)) return 'image'; if (file.type.toLowerCase() === 'application/pdf' || /\.pdf$/i.test(file.name)) return 'pdf'; return null; }
  function download(blob, name) { const url = URL.createObjectURL(blob); const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
  function fileName(title, suffix) { return (title.trim().replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').replace(/\s+/g,'-').slice(0, 75) || 'untitled-note') + suffix; }
  $('#personal-export').addEventListener('click', () => {
    const note = active(), content = sanitize(editor.innerHTML); const attachments = note.attachments.length ? `<h2>Attachments</h2><ul>${note.attachments.map(f => `<li>${esc(f.name)}</li>`).join('')}</ul><p>Download attachments separately from the notebook.</p>` : '';
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titleOf(note))}</title><style>body{max-width:760px;margin:4rem auto;padding:0 1.2rem;font:16px/1.7 system-ui;color:#311c14}h1,h2,h3{line-height:1.25}a{color:#a43d15}mark{background:#f8d58d;color:#311c14}blockquote{border-left:3px solid #a43d15;padding-left:1rem}pre{white-space:pre-wrap}</style></head><body><h1>${esc(titleOf(note))}</h1>${content}${attachments}</body></html>`;
    download(new Blob([html], {type:'text/html;charset=utf-8'}), fileName(titleOf(note), '.html')); notify('Note downloaded. Attachments are separate.');
  });
  async function addFiles(incoming, noteId = state.active) {
    const note = state.notes.find(n => n.id === noteId); if (!note) return;
    const items = Array.from(incoming || []); if (!items.length) return;
    let added = 0, rejected = 0; const messages = [];
    for (const item of items) {
      if (item.size > MAX_FILE) { rejected++; messages.push(`${item.name}: exceeds 10 MB.`); continue; }
      if (note.attachments.reduce((sum, f) => sum + f.size, 0) + item.size > MAX_TOTAL) { rejected++; messages.push('This note has reached its 50 MB file limit.'); break; }
      if (note.attachments.some(f => f.name === item.name && f.size === item.size)) { rejected++; messages.push(`${item.name}: already attached.`); continue; }
      const fileId = id(); try { await files.put(fileId, item); note.attachments.push({id:fileId,name:item.name || 'attachment',type:item.type || '',size:item.size,addedAt:new Date().toISOString()}); added++; }
      catch (error) { rejected++; messages.push(error.message || `Could not save ${item.name}.`); }
    }
    if (added) { note.updatedAt = new Date().toISOString(); persist(); if (state.active === note.id) { renderFiles(); renderList(); } }
    if (rejected) notify(messages.join(' '), 'error'); else if (added) notify(`${added} ${added === 1 ? 'file' : 'files'} added to this note.`);
    return added;
  }
  $('#personal-browse').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', () => { addFiles(fileInput.files); fileInput.value = ''; });
  drop.addEventListener('dragover', event => { if (Array.from(event.dataTransfer?.types || []).includes('Files')) { event.preventDefault(); drop.classList.add('dragging'); } });
  drop.addEventListener('dragleave', event => { if (!drop.contains(event.relatedTarget)) drop.classList.remove('dragging'); });
  drop.addEventListener('drop', event => { event.preventDefault(); drop.classList.remove('dragging'); addFiles(event.dataTransfer?.files); });
  let previewURL = null;
  fileList.addEventListener('click', async event => {
    const button = event.target.closest('[data-file-action]'); if (!button) return;
    const file = active().attachments.find(f => f.id === button.dataset.fileId); if (!file) return;
    if (button.dataset.fileAction === 'remove') { active().attachments = active().attachments.filter(f => f.id !== file.id); await files.remove(file.id); changed(); renderFiles(); notify('File removed.'); return; }
    const blob = await files.get(file.id); if (!blob) { notify('This file is no longer available in this browser. Upload it again to restore it.', 'error'); return; }
    if (button.dataset.fileAction === 'download') { download(blob, file.name); return; }
    const type = previewable(file); if (!type) return;
    if (previewURL) URL.revokeObjectURL(previewURL); previewURL = URL.createObjectURL(blob); const content = $('#personal-preview-content'); content.innerHTML = '';
    if (type === 'image') { const image = document.createElement('img'); image.src = previewURL; image.alt = file.name; content.appendChild(image); }
    else { const frame = document.createElement('iframe'); frame.src = previewURL; frame.title = file.name; content.appendChild(frame); }
    $('#personal-preview-title').textContent = file.name; openDialog('preview');
  });
  dialog('preview').addEventListener('close', () => { if (previewURL) { URL.revokeObjectURL(previewURL); previewURL = null; } $('#personal-preview-content').innerHTML = ''; });

  const canvas = $('#personal-drawing'); const context = typeof canvas.getContext === 'function' ? canvas.getContext('2d') : null;
  let drawing = false, last = null, strokes = [], pen = '#311c14', tool = 'pen', drawNote = null;
  function drawingPoint(event) { const rect = canvas.getBoundingClientRect(); return { x:(event.clientX - rect.left) * canvas.width / (rect.width || canvas.width), y:(event.clientY - rect.top) * canvas.height / (rect.height || canvas.height) }; }
  function resetCanvas() { if (!context) return; context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height); strokes = []; $('#personal-draw-save').disabled = true; }
  function snapshot() { if (context) { strokes.push(context.getImageData(0, 0, canvas.width, canvas.height)); if (strokes.length > 30) strokes.shift(); } }
  function drawLine(from, to) { if (!context) return; context.strokeStyle = tool === 'eraser' ? '#ffffff' : pen; context.fillStyle = context.strokeStyle; context.lineWidth = tool === 'eraser' ? 24 : Number($('#personal-pen-size').value); context.lineCap = 'round'; context.lineJoin = 'round'; context.beginPath(); if (from.x === to.x && from.y === to.y) { context.arc(to.x, to.y, context.lineWidth / 2, 0, Math.PI * 2); context.fill(); } else { context.moveTo(from.x, from.y); context.lineTo(to.x, to.y); context.stroke(); } }
  function chooseTool(value) { tool = value; $('#personal-pen').setAttribute('aria-pressed', String(value === 'pen')); $('#personal-eraser').setAttribute('aria-pressed', String(value === 'eraser')); }
  $('#personal-draw').addEventListener('click', () => { if (!context) { notify('Drawing is unavailable here. You can upload a photo of your handwritten notes instead.', 'error'); return; } drawNote = state.active; resetCanvas(); chooseTool('pen'); openDialog('draw'); });
  $('#personal-pen').addEventListener('click', () => chooseTool('pen')); $('#personal-eraser').addEventListener('click', () => chooseTool('eraser'));
  host.querySelectorAll('[data-pen-color]').forEach(button => button.addEventListener('click', () => { pen = button.dataset.penColor; chooseTool('pen'); host.querySelectorAll('[data-pen-color]').forEach(b => b.setAttribute('aria-pressed', String(b === button))); }));
  canvas.addEventListener('pointerdown', event => { if (!context || (event.pointerType === 'mouse' && event.button !== 0)) return; event.preventDefault(); snapshot(); drawing = true; last = drawingPoint(event); canvas.setPointerCapture?.(event.pointerId); drawLine(last, last); $('#personal-draw-save').disabled = false; });
  canvas.addEventListener('pointermove', event => { if (!drawing) return; event.preventDefault(); const point = drawingPoint(event); drawLine(last, point); last = point; });
  const stopDrawing = () => { drawing = false; last = null; };
  canvas.addEventListener('pointerup', stopDrawing); canvas.addEventListener('pointercancel', stopDrawing); canvas.addEventListener('lostpointercapture', stopDrawing);
  $('#personal-draw-undo').addEventListener('click', () => { if (context && strokes.length) { context.putImageData(strokes.pop(), 0, 0); $('#personal-draw-save').disabled = !strokes.length; } });
  $('#personal-draw-clear').addEventListener('click', resetCanvas);
  $('#personal-draw-save').addEventListener('click', () => { if (!context || !canvas.toBlob) return; canvas.toBlob(async blob => { if (!blob) return; const file = new File([blob], fileName(titleOf(state.notes.find(n => n.id === drawNote) || active()), '-drawing.png'), {type:'image/png'}); const added = await addFiles([file], drawNote); if (added) closeDialog('draw'); }, 'image/png'); });

  function initialView() { const params = new URLSearchParams(location.search); const explicit = params.get('view'); if (explicit === 'my-notes' || explicit === 'study-notes') return explicit; if (params.has('paper')) return 'study-notes'; if (['my-notes','personal-notes','upload-files'].includes(location.hash.slice(1))) return 'my-notes'; if (location.hash) return 'study-notes'; return 'my-notes'; }
  function setView(view, update = false) {
    document.body.dataset.revisionView = view; const personal = document.getElementById('personal-notes'), study = document.getElementById('study-notes'); if (personal) personal.hidden = view !== 'my-notes'; if (study) study.hidden = view !== 'study-notes';
    document.querySelectorAll('.revision-tabs [data-revision-view]').forEach(link => { if (link.dataset.revisionView === view) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current'); });
    if (update) { const url = new URL(location.href); url.searchParams.delete('paper'); url.searchParams.set('view', view); url.hash = ''; history.replaceState(null, '', url.pathname + url.search); }
  }
  document.querySelectorAll('.revision-tabs [data-revision-view]').forEach(link => link.addEventListener('click', event => { if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); setView(link.dataset.revisionView, true); }));
  window.addEventListener('popstate', () => setView(initialView()));
  window.addEventListener('pagehide', persist);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') persist(); });
  if (location.hash === '#upload-files') setTimeout(() => $('#upload-files')?.scrollIntoView({block:'nearest'}), 50);
  setView(initialView()); showNote(); persist();
})();
