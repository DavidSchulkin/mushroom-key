/* Mushroom Key: offline Arora quick key, David/Claude species key, and book page gallery. */
'use strict';

const BOOK_LAST_PAGE = 263;
const KEYS = { arora: 'keys/arora.json', dc: 'keys/dc.json' };
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- Storage (IndexedDB) ---------- */
const db = (() => {
  let p;
  const open = () => p ||= new Promise((res, rej) => {
    const r = indexedDB.open('mushroom-key', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pages', { keyPath: 'page' });
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const tx = async (mode, fn) => {
    const d = await open();
    return new Promise((res, rej) => {
      const t = d.transaction('pages', mode);
      const out = fn(t.objectStore('pages'));
      t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    put: rec => tx('readwrite', s => s.put(rec)),
    get: page => tx('readonly', s => s.get(page)),
    del: page => tx('readwrite', s => s.delete(page)),
    keys: () => tx('readonly', s => s.getAllKeys()),
  };
})();

let pageSet = new Set();
async function refreshPageSet() { pageSet = new Set(await db.keys()); }

const urlCache = new Map();
async function pageURL(n) {
  if (urlCache.has(n)) return urlCache.get(n);
  const rec = await db.get(n);
  if (!rec) return null;
  const u = URL.createObjectURL(rec.blob);
  urlCache.set(n, u);
  return u;
}
function dropURL(n) { if (urlCache.has(n)) { URL.revokeObjectURL(urlCache.get(n)); urlCache.delete(n); } }

/* Resize a photo to a legible but compact JPEG. */
async function shrink(file, maxEdge = 2000) {
  const img = await new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i); i.onerror = rej;
    i.src = URL.createObjectURL(file);
  });
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  URL.revokeObjectURL(img.src);
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
}

/* ---------- Keys ---------- */
const keyCache = {};
async function loadKey(id) {
  if (!keyCache[id]) keyCache[id] = await (await fetch(KEYS[id])).json();
  return keyCache[id];
}
function pagesOf(ending) {
  if (!ending.pages) return [];
  const [a, b] = ending.pages, out = [];
  for (let p = a; p <= b; p++) out.push(p);
  for (const p of ending.also || []) if (!out.includes(p)) out.push(p);
  return out;
}

/* ---------- Walk state (survives app restarts) ---------- */
const WALK_KEY = 'walk-v1';
let walk = JSON.parse(localStorage.getItem(WALK_KEY) || 'null'); // {key, path:[{node, choice}], at}
const saveWalk = () => walk ? localStorage.setItem(WALK_KEY, JSON.stringify(walk)) : localStorage.removeItem(WALK_KEY);

/* ---------- Navigation ---------- */
let tab = 'identify';
const view = $('#view');

function setNav(title, back, right = '') {
  document.body.classList.toggle('has-nav', !!(back || right));
  $('#nav-title').textContent = title;
  const b = $('#nav-back');
  b.hidden = !back;
  if (back) { $('#nav-back-label').textContent = back.label; b.onclick = back.fn; }
  $('#nav-right').innerHTML = right;
}

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2600);
}

document.querySelectorAll('.tab').forEach(b => b.onclick = () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tab').forEach(x => x.classList.toggle('active', x === b));
  render();
});

function render() {
  window.scrollTo(0, 0);
  if (tab === 'identify') return walk ? renderWalk() : renderIdentifyHome();
  if (tab === 'pages') return renderPages();
  if (tab === 'glossary') return renderGlossary();
  return renderAbout();
}

/* ---------- Glossary ---------- */
const ALIASES = GLOSSARY.flatMap(g => g.match.map(a => ({ a: a.toLowerCase(), id: g.id }))).sort((x, y) => y.a.length - x.a.length);
const ALIAS_RE = new RegExp('\\b(' + ALIASES.map(x => x.a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'gi');

/* Escape text and turn the first mention of each glossary term on the screen into a tappable link. */
function linkify(text, used) {
  if (!text) return '';
  let out = '', last = 0;
  for (const m of text.matchAll(ALIAS_RE)) {
    const id = ALIASES.find(x => x.a === m[0].toLowerCase()).id;
    if (used.has(id)) continue;
    used.add(id);
    out += esc(text.slice(last, m.index)) + `<span class="term" role="button" data-term="${id}">${esc(m[0])}</span>`;
    last = m.index + m[0].length;
  }
  return out + esc(text.slice(last));
}

function photoHTML(ph, alt, sameAs) {
  if (!ph) return '';
  const cap = ph.caption && ph.caption !== sameAs ? ph.caption : '';
  return `<figure class="gphoto"><img src="${esc(ph.src)}" alt="${esc(alt)}" loading="lazy"><figcaption>${esc(cap)}${cap ? ' · ' : ''}Photo: ${esc(ph.credit)}, <a href="${esc(ph.url)}" target="_blank" rel="noopener">${esc(ph.license)}</a></figcaption></figure>`;
}
function openTerm(id) {
  const g = GLOSS_BY_ID[id];
  if (!g) return;
  const ph = (typeof PHOTOS !== 'undefined') && PHOTOS[id];
  const pic = ph ? photoHTML(ph, g.term) : (g.fig ? FIG[g.fig] : '');
  $('#sheet-body').innerHTML = `<h2>${esc(g.term)}</h2>${pic}<p>${esc(g.def)}</p>${g.warn ? `<div class="warn">${esc(g.warn)}</div>` : ''}`;
  $('#sheet').hidden = false;
}
const closeTerm = () => { $('#sheet').hidden = true; };
$('#sheet-close').onclick = closeTerm;
$('#sheet-backdrop').onclick = closeTerm;
view.addEventListener('click', e => {
  const t = e.target.closest('.term');
  if (!t) return;
  e.preventDefault(); e.stopPropagation();
  openTerm(t.dataset.term);
}, true);

let glossQuery = '';
function renderGlossary() {
  setNav('');
  const q = glossQuery.toLowerCase();
  const list = GLOSSARY.filter(g => !q || g.term.toLowerCase().includes(q) || g.def.toLowerCase().includes(q))
    .sort((a, b) => a.term.localeCompare(b.term));
  view.innerHTML = `
    <h1 class="large">Glossary</h1>
    <input class="search" id="gq" type="search" placeholder="Search terms" value="${esc(glossQuery)}">
    <div class="group">${list.map(g => `
      <button class="row" data-g="${g.id}">
        <span class="gthumb">${(typeof PHOTOS !== 'undefined' && PHOTOS[g.id]) ? `<img src="${esc(PHOTOS[g.id].src)}" alt="" loading="lazy">` : (g.fig ? FIG[g.fig] : '')}</span>
        <div class="grow"><div>${esc(g.term)}</div><div class="detail">${esc(g.def.split('. ')[0].replace(/\.$/, ''))}.</div></div>
        <span class="chev">›</span>
      </button>`).join('') || '<div class="row"><div class="grow detail">No matches</div></div>'}
    </div>
    <p class="footnote">In the key, underlined words with ⓘ open these definitions.</p>`;
  view.querySelectorAll('[data-g]').forEach(b => b.onclick = () => openTerm(b.dataset.g));
  const gq = $('#gq');
  gq.oninput = () => { glossQuery = gq.value; const pos = gq.selectionStart; renderGlossary(); const n = $('#gq'); n.focus(); n.setSelectionRange(pos, pos); };
}

/* ---------- Identify ---------- */
function renderIdentifyHome() {
  setNav('');
  view.innerHTML = `
    <h1 class="large">Identify</h1>
    <p class="sub">Step through a key one question at a time. Works offline.</p>
    <div class="section-h">Choose a key</div>
    <div class="group">
      <button class="row" id="start-arora">
        <div class="grow"><div>Arora quick key</div><div class="detail">Original key from the book, ends at the book's page range</div></div>
        <span class="chev">›</span>
      </button>
      <button class="row" id="start-dc">
        <div class="grow"><div>David/Claude key</div><div class="detail">Arora's key carried down to about 150 Northern California species</div></div>
        <span class="chev">›</span>
      </button>
    </div>
    <p class="footnote">The key narrows things down. It never confirms a mushroom is safe to eat.</p>`;
  $('#start-arora').onclick = () => { walk = { key: 'arora', path: [], at: null }; saveWalk(); render(); };
  $('#start-dc').onclick = () => { walk = { key: 'dc', path: [], at: null }; saveWalk(); render(); };
}

async function renderWalk() {
  const key = await loadKey(walk.key);
  const at = walk.at || key.start;
  const backFn = () => {
    if (!walk.path.length) { walk = null; saveWalk(); return render(); }
    const last = walk.path.pop();
    walk.at = last.node; saveWalk(); render();
  };
  const right = `<button id="restart" class="pill">Start over</button>`;

  if (key.endings[at]) return renderEnding(key, at, backFn, right);

  const node = key.nodes[at];
  const used = new Set();
  setNav(key.title, { label: walk.path.length ? 'Back' : 'Keys', fn: backFn }, right);
  view.innerHTML = `
    ${crumbs(key)}
    <div class="q">${esc(node.q)}</div>
    ${node.detail ? `<p class="qdetail">${linkify(node.detail, used)}</p>` : ''}
    ${node.warn ? `<div class="warn">⚠️ ${esc(node.warn)}</div>` : ''}
    <div id="opts" class="group">${node.options.map((o, i) => `
      <button class="opt" data-i="${i}"><div class="grow"><div class="t">${linkify(o.text, used)}</div>${o.detail ? `<div class="d">${linkify(o.detail, used)}</div>` : ''}</div><span class="chev">›</span></button>`).join('')}
    </div>
    <div id="help" class="help" hidden>${linkify(node.help || 'Look again with a hand lens, check a younger and an older specimen, and take a spore print. You can come back to this step any time; the app remembers where you are.', used)}</div>
    <button class="unsure" id="unsure">Not sure?</button>`;
  view.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    const o = node.options[+b.dataset.i];
    walk.path.push({ node: at, choice: o.text });
    walk.at = o.next; saveWalk(); render();
  });
  $('#unsure').onclick = () => { $('#help').hidden = !$('#help').hidden; };
  $('#restart').onclick = () => { walk = { key: walk.key, path: [], at: null }; saveWalk(); render(); };
}

function crumbs() {
  if (!walk.path.length) return '';
  const short = t => t.length > 26 ? t.slice(0, 24).replace(/[\s,;:]+\S*$/, '') + '…' : t;
  return `<div class="crumbs">${walk.path.map(p => esc(short(p.choice))).join(' <span class="sep">›</span> ')}</div>`;
}

const LEVEL = { deadly: ['Deadly', 'deadly'], toxic: ['Toxic', 'toxic'], inedible: ['Not edible', 'inedible'], caution: ['Experts only', 'caution'], edible: ['Edible', 'edible'] };

function badgeHTML(key, b) {
  const d = key.badges?.[b];
  return d ? `<span class="badge b-${b}">${esc(d.label)}</span>` : '';
}

function speciesHTML(key, id, e) {
  const used = new Set();
  const checks = (walk.checks ||= {})[id] ||= [];
  const list = e.checklist || [];
  const all = list.length && list.every((_, i) => checks[i]);
  let h = '';
  if (list.length) {
    h += `<div class="section-h">Must have all of these</div>
      <div class="group checklist">${list.map((c, i) => `
        <label class="row check"><input type="checkbox" data-c="${i}" ${checks[i] ? 'checked' : ''}><div class="grow">${linkify(c, used)}</div></label>`).join('')}
      </div>
      <p class="footnote" id="checkmsg">${all
        ? '✓ Every feature matches. Check the lookalikes and the book page.'
        : `${list.filter((_, i) => checks[i]).length} of ${list.length} checked`}</p>`;
  }
  if (e.features?.length) {
    h += `<div class="section-h">How to recognize it</div>
      <div class="group">${e.features.map(f => `<div class="row"><div class="grow">${linkify(f, used)}</div></div>`).join('')}</div>`;
  }
  if (e.lookalikes?.length) {
    h += `<div class="section-h">Lookalikes to rule out</div>
      <div class="group">${e.lookalikes.map(l => {
        const [lab, cls] = LEVEL[l.level] || LEVEL.inedible;
        return `<div class="row look"><div class="grow">
          <div><b>${esc(l.name)}</b>${l.sci ? ` <i class="sci">${esc(l.sci)}</i>` : ''} <span class="lv lv-${cls}">${lab}</span></div>
          <div class="detail">${linkify(l.tell, used)}</div></div></div>`;
      }).join('')}</div>`;
  }
  return h;
}

function sourcesHTML(key, e) {
  if (!e.src?.length) return '';
  return `<div class="section-h">Sources</div>
    <div class="group">${e.src.map(sid => key.sources[sid]).filter(Boolean).map(s =>
      `<a class="row src" href="${esc(s.u)}" target="_blank" rel="noopener"><div class="grow detail">${esc(s.t)}</div><span class="chev">↗</span></a>`).join('')}</div>`;
}

async function renderEnding(key, id, backFn, right) {
  const e = key.endings[id];
  const kind = e.kind || 'group';
  const pages = pagesOf(e);
  setNav('Result', { label: 'Back', fn: backFn }, right);
  await refreshPageSet();
  const have = pages.filter(p => pageSet.has(p)).length;
  const badge = e.badge && key.badges?.[e.badge];
  view.innerHTML = `
    ${crumbs(key)}
    <div class="result-kicker">${kind === 'species' ? 'Species' : kind === 'pending' ? 'Paused' : 'Go to'}</div>
    <div class="result-name">${esc(e.name)}</div>
    ${e.sci ? `<div class="sci-line"><i>${esc(e.sci)}</i></div>` : ''}
    ${photoHTML((typeof SPECIES_PHOTOS !== 'undefined') && SPECIES_PHOTOS[id], e.name, e.sci)}
    ${badge ? `<div class="badge-row">${badgeHTML(key, e.badge)}<span class="badge-desc">${esc(badge.desc)}</span></div>` : ''}
    ${pages.length ? `<div class="sub">${e.pages[0] === e.pages[1] ? `Page ${e.pages[0]}` : `Pages ${e.pages[0]}–${e.pages[1]}`}${e.also ? ` · also ${e.also.join(', ')}` : ''}</div>` : ''}
    ${e.danger ? `<div class="danger-box">☠️ ${esc(e.danger)}</div>` : ''}
    ${e.note ? `<div class="help">${esc(e.note)}</div>` : ''}
    ${kind === 'species' ? speciesHTML(key, id, e) : ''}
    ${pages.length ? `
    <div class="section-h">Book pages</div>
    <div class="carousel" id="car">${pages.map(p => pageSet.has(p)
      ? `<button class="slide" data-p="${p}"><img data-p="${p}" alt="Page ${p}"><span class="pn">p. ${p}</span></button>`
      : `<div class="slide missing">Page ${p}<br>not loaded yet</div>`).join('')}
    </div>
    <div class="dots">${have} of ${pages.length} pages loaded · swipe to browse, tap to zoom</div>
    ${have < pages.length ? `<button class="btn secondary" id="goload">Add book pages</button>` : ''}` : ''}
    ${sourcesHTML(key, e)}
    ${kind === 'pending' ? '' : '<p class="footnote">Study aid only. Confirm with the book and a spore print before eating anything.</p>'}
    <button class="btn" id="newwalk">New identification</button>`;
  view.querySelectorAll('img[data-p]').forEach(async img => { img.src = await pageURL(+img.dataset.p); });
  view.querySelectorAll('.slide[data-p]').forEach(s => s.onclick = () => openViewer(pages, +s.dataset.p));
  view.querySelectorAll('input[data-c]').forEach(cb => cb.onchange = () => {
    walk.checks[id][+cb.dataset.c] = cb.checked; saveWalk();
    const y = window.scrollY; renderEnding(key, id, backFn, right).then(() => window.scrollTo(0, y));
  });
  $('#newwalk').onclick = () => { walk = { key: walk.key, path: [], at: null }; saveWalk(); render(); };
  $('#restart').onclick = $('#newwalk').onclick;
  const gl = $('#goload'); if (gl) gl.onclick = () => document.querySelector('[data-tab=pages]').click();
}

/* ---------- Book pages ---------- */
let staged = null; // {files:[File], start:Number, order:'selected'|'name'}

async function renderPages() {
  if (staged) return renderStaging();
  await refreshPageSet();
  const key = await loadKey('arora');
  const groups = [];
  const seen = new Set();
  for (const e of Object.values(key.endings)) {
    const label = `${e.name} · pp. ${e.pages[0]}–${e.pages[1]}`;
    if (seen.has(label)) continue; seen.add(label);
    groups.push({ label, pages: pagesOf({ pages: e.pages }) });
  }
  groups.sort((a, b) => a.pages[0] - b.pages[0]);
  const total = pageSet.size;
  setNav('');
  view.innerHTML = `
    <h1 class="large">Book Pages</h1>
    <p class="sub">Photos of your book stay on this phone. ${total} of ${BOOK_LAST_PAGE} pages loaded.</p>
    <div class="meter"><div style="width:${Math.min(100, total / BOOK_LAST_PAGE * 100)}%"></div></div>
    <div class="section-h">Add pages</div>
    <div class="group">
      <button class="row tint" id="bulk"><div class="grow"><div>Import a batch of pages</div><div class="detail">Shoot pages in order, pick them all, set the first page number</div></div><span class="chev">›</span></button>
      <button class="row tint" id="one"><div class="grow"><div>Add or replace one page</div></div><span class="chev">›</span></button>
    </div>
    ${groups.map(g => {
      const n = g.pages.filter(p => pageSet.has(p)).length;
      return `<div class="section-h">${esc(g.label)} (${n}/${g.pages.length})</div>
      <div class="group"><div class="page-grid">${g.pages.map(p => pageSet.has(p)
        ? `<button class="pg have" data-p="${p}" data-g="${g.pages.join(',')}"><img data-p="${p}" loading="lazy" alt=""><span class="pn">${p}</span></button>`
        : `<div class="pg">${p}</div>`).join('')}</div></div>`;
    }).join('')}`;
  view.querySelectorAll('.pg img[data-p]').forEach(async img => { img.src = await pageURL(+img.dataset.p); });
  view.querySelectorAll('.pg.have').forEach(b => b.onclick = () =>
    openViewer(b.dataset.g.split(',').map(Number).filter(p => pageSet.has(p)), +b.dataset.p, true));
  $('#bulk').onclick = () => $('#file-bulk').click();
  $('#one').onclick = () => {
    const n = parseInt(prompt('Which page number is this photo?') || '', 10);
    if (!(n >= 1 && n <= BOOK_LAST_PAGE + 20)) return;
    $('#file-one').dataset.page = n;
    $('#file-one').click();
  };
}

$('#file-bulk').onchange = e => {
  const files = [...e.target.files];
  e.target.value = '';
  if (!files.length) return;
  staged = { files, start: 1, order: 'selected' };
  tab = 'pages'; render();
};

$('#file-one').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const page = +e.target.dataset.page;
  await db.put({ page, blob: await shrink(f), added: Date.now() });
  dropURL(page);
  toast(`Saved page ${page}`);
  render();
};

function orderedStaged() {
  const f = [...staged.files];
  if (staged.order === 'name') f.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  return f;
}

async function renderStaging() {
  await refreshPageSet();
  const files = orderedStaged();
  const nums = files.map((_, i) => staged.start + i);
  const clash = nums.filter(n => pageSet.has(n)).length;
  setNav('Import', { label: 'Cancel', fn: () => { staged = null; render(); } });
  view.innerHTML = `
    <h1 class="large">${files.length} photos</h1>
    <div class="group">
      <label class="row"><div class="grow">First page number</div><input class="field" id="start" type="number" inputmode="numeric" min="1" value="${staged.start}"></label>
      <label class="row"><div class="grow">Order</div>
        <select class="field" id="order"><option value="selected">As selected</option><option value="name">By file name</option></select></label>
    </div>
    <p class="footnote">Pages ${nums[0]}–${nums[nums.length - 1]}.${clash ? ` ${clash} already loaded and will be replaced.` : ''} Check the first few below match their numbers.</p>
    <div class="stage-grid">${files.map((f, i) => `<div class="pg have"><img data-i="${i}" alt=""><span class="pn">${nums[i]}</span></div>`).join('')}</div>
    <button class="btn" id="save">Save ${files.length} pages</button>`;
  view.querySelectorAll('.stage-grid img').forEach(img => {
    img.src = URL.createObjectURL(files[+img.dataset.i]);
    img.onload = () => URL.revokeObjectURL(img.src);
  });
  $('#order').value = staged.order;
  $('#start').onchange = e => { staged.start = Math.max(1, parseInt(e.target.value, 10) || 1); renderStaging(); };
  $('#order').onchange = e => { staged.order = e.target.value; renderStaging(); };
  $('#save').onclick = async () => {
    const btn = $('#save'); btn.disabled = true;
    for (let i = 0; i < files.length; i++) {
      btn.textContent = `Saving ${i + 1} of ${files.length}…`;
      await db.put({ page: nums[i], blob: await shrink(files[i]), added: Date.now() });
      dropURL(nums[i]);
    }
    staged = null;
    toast(`Saved pages ${nums[0]}–${nums[nums.length - 1]}`);
    render();
  };
}

/* ---------- Full-screen page viewer with swipe + pinch zoom ---------- */
const V = { list: [], idx: 0, s: 1, x: 0, y: 0, canDelete: false };
const vImg = $('#viewer-img'), vStage = $('#viewer-stage');

async function openViewer(list, page, canDelete = false) {
  V.list = list; V.idx = Math.max(0, list.indexOf(page)); V.canDelete = canDelete;
  $('#viewer').hidden = false;
  document.body.style.overflow = 'hidden';
  await showViewerPage();
}
function closeViewer() { $('#viewer').hidden = true; document.body.style.overflow = ''; }
function applyT() { vImg.style.transform = `translate(${V.x}px, ${V.y}px) scale(${V.s})`; }

async function showViewerPage() {
  const p = V.list[V.idx];
  V.s = 1; V.x = 0; V.y = 0; applyT();
  $('#viewer-label').textContent = `Page ${p}`;
  $('#viewer-count').textContent = `${V.idx + 1} / ${V.list.length}`;
  $('#viewer-prev').disabled = V.idx === 0;
  $('#viewer-next').disabled = V.idx === V.list.length - 1;
  $('#viewer-del').hidden = !V.canDelete;
  const url = await pageURL(p);
  vImg.hidden = !url;
  $('#viewer-missing').hidden = !!url;
  if (url) vImg.src = url; else $('#viewer-missing').textContent = `Page ${p} is not loaded yet.`;
}
const step = d => { const n = V.idx + d; if (n >= 0 && n < V.list.length) { V.idx = n; showViewerPage(); } };

$('#viewer-close').onclick = closeViewer;
$('#viewer-prev').onclick = () => step(-1);
$('#viewer-next').onclick = () => step(1);
$('#viewer-del').onclick = async () => {
  const p = V.list[V.idx];
  if (!confirm(`Delete page ${p} from this phone?`)) return;
  await db.del(p); dropURL(p);
  V.list.splice(V.idx, 1);
  if (!V.list.length) { closeViewer(); return render(); }
  V.idx = Math.min(V.idx, V.list.length - 1);
  showViewerPage(); render();
};

(() => {
  let start = null, lastTap = 0;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  vStage.addEventListener('touchstart', e => {
    const t = e.touches;
    if (t.length === 2) start = { mode: 'pinch', d: dist(t), s: V.s };
    else if (t.length === 1) start = { mode: 'pan', x: t[0].clientX, y: t[0].clientY, ox: V.x, oy: V.y, t: Date.now() };
  }, { passive: true });
  vStage.addEventListener('touchmove', e => {
    if (!start) return;
    e.preventDefault();
    const t = e.touches;
    if (start.mode === 'pinch' && t.length === 2) { V.s = Math.min(5, Math.max(1, start.s * dist(t) / start.d)); if (V.s === 1) { V.x = V.y = 0; } applyT(); }
    else if (start.mode === 'pan' && t.length === 1 && V.s > 1) { V.x = start.ox + t[0].clientX - start.x; V.y = start.oy + t[0].clientY - start.y; applyT(); }
  }, { passive: false });
  vStage.addEventListener('touchend', e => {
    if (!start) return;
    if (start.mode === 'pan' && e.changedTouches.length) {
      const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
      if (V.s === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
        const now = Date.now();
        if (now - lastTap < 300) { V.s = V.s > 1 ? 1 : 2.5; V.x = V.y = 0; applyT(); lastTap = 0; } else lastTap = now;
      }
    }
    if (e.touches.length === 0) start = null;
  });
  ['gesturestart', 'gesturechange'].forEach(ev => vStage.addEventListener(ev, e => e.preventDefault()));
  document.addEventListener('keydown', e => {
    if ($('#viewer').hidden) return;
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'Escape') closeViewer();
  });
})();

/* ---------- About ---------- */
async function renderAbout() {
  setNav('');
  let usage = '';
  if (navigator.storage?.estimate) {
    const { usage: u } = await navigator.storage.estimate();
    usage = `${(u / 1048576).toFixed(1)} MB used on this phone`;
  }
  const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : false;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  view.innerHTML = `
    <h1 class="large">About</h1>
    <div class="group">
      <div class="row"><div class="grow">Installed to Home Screen</div><span class="val">${standalone ? 'Yes' : 'No'}</span></div>
      <div class="row"><div class="grow">Storage</div><span class="val">${persisted ? 'Protected' : 'Standard'}</span></div>
      <div class="row"><div class="grow">Offline</div><span class="val">${'serviceWorker' in navigator && navigator.serviceWorker.controller ? 'Ready' : 'Loading…'}</span></div>
    </div>
    <p class="footnote">${usage}</p>
    ${standalone ? '' : `<div class="help">To install: tap the Share button in Safari, then <b>Add to Home Screen</b>. Open it from the Home Screen once while online so it can save itself for offline use.</div>`}
    <div class="section-h">Safety</div>
    <div class="group"><div class="row"><div class="grow detail">This app is a study aid. A key narrows a mushroom down to a group; it never confirms that one is safe to eat. Confirm every find with the book, a spore print, and every lookalike, and when in doubt, throw it out.</div></div></div>
    <div class="section-h">Source</div>
    <div class="group"><div class="row"><div class="grow detail">Key adapted from the quick keys in David Arora's <i>All That the Rain Promises and More</i> (Ten Speed Press, 1991). Species characters in the David/Claude key come from <i>California Fungi</i> (MykoWeb), MushroomExpert, and the Bay Area Mycological Society; each species card lists its sources. Book page photos are your own and never leave this phone.</div></div></div>
    <p class="footnote">Mushroom Key · species key v1</p>`;
}

/* ---------- Boot ---------- */
(async () => {
  if ('serviceWorker' in navigator) {
    /* When a new version finishes installing, reload once so updates show up on the first open. */
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js').then(r => r.update()).catch(() => {});
  }
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  await refreshPageSet();
  render();
})();
