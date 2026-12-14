/* Stage a complete static Study Desk using only reviewed public inputs. */
import { createHash } from 'node:crypto';
import { copyFile, cp, lstat, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';
import { stageMarkSchemeRuntime } from './stage-mark-scheme-runtime.mjs';
import { withNavigation } from './lib/pages-chrome.mjs';
import { renderArchive } from './lib/pages-archive.mjs';
import { renderLibrary } from './lib/pages-library.mjs';
import { renderPaper, validatedWalkthroughs } from './lib/pages-papers.mjs';
const require = createRequire(import.meta.url);
const { entries, papers, sessions } = require('../assets/js/paper-catalog.js');
const { locators } = require('./mark-scheme-markup.js');
const source = new URL('../public-desk/', import.meta.url);
const out = 'build/pages-desk';
const asset = name => `assets/${name}`;
const js = file => asset(`js/${file}.js`);
const json = name => readFile(new URL(`data/${name}.json`,source),'utf8').then(JSON.parse);
const write = async (file,data) => {
  await mkdir(join(out,dirname(file)),{recursive:true});
  await writeFile(join(out,file),data);
};
const copy = async (url,file) => {
  if (!(await lstat(url)).isFile()) throw Error(`Expected a regular source file: ${url.pathname}`);
  await mkdir(join(out,dirname(file)),{recursive:true});
  await copyFile(url,join(out,file));
};
const esc = value => String(value).replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const data = (key,value) => `window.${key} = ${JSON.stringify(value)};\n`;

// Build only from reviewed Pages data, not preview HTML or any private paper set.
await rm(out,{recursive:true,force:true});
await mkdir(join(out,'assets','css'),{recursive:true});
for (const file of ['assets/css/mark-scheme.css','assets/js/mark-scheme-core.mjs','assets/js/mark-scheme-reader.mjs','assets/data/mark-scheme-locators.json']) {
  await copy(new URL(`../${file}`,import.meta.url),file);
}
await stageMarkSchemeRuntime(out);

const assets = [
  ...['analysis-page','app','bank','calendar','desk','export-shell','logic-lab','past-papers','pseudocode','study-home','study-plan','studio','supplied-plan','workspace'].map(n=>asset(`css/${n}.css`)),
  ...['analysis','store','app','bank','calendar-core','calendar-plan','circuit','exam','logic-core','logic-lab','paper-page','past-papers','progress-page','study-home','study-plan','supplied-plan','timed-practice'].map(js),
  ...['pseudo/editor','pseudo/engine','studio/assembly','studio/library','studio/sandbox','studio/studio','studio/worker'].map(js),
  asset('img/study-mark.svg'),asset('vendor/micropython/LICENSE')
];
await Promise.all(assets.map(file=>copy(new URL(file,source),file)));
// The supplied exports layer app.css under their own styles. Version that import too.
const exportShell = asset('css/export-shell.css');
const appVersion = createHash('sha256').update(await readFile(join(out,asset('css/app.css')))).digest('hex').slice(0,12);
await write(exportShell,(await readFile(join(out,exportShell),'utf8')).replace('url("app.css")',`url("app.css?v=${appVersion}")`));
await copy(new URL('../assets/js/paper-catalog.js',import.meta.url),js('paper-catalog'));
await copy(new URL('../assets/js/personal-notes.js',import.meta.url),js('personal-notes'));
await copy(new URL('../assets/css/personal-notes.css',import.meta.url),asset('css/personal-notes.css'));
await cp('assets/vendor/katex',join(out,'assets/vendor/katex'),{recursive:true});
const runtimeFile = name => asset(`runtime/${name}`);
for (const name of ['sql-wasm.js','sql-wasm.wasm']) await copy(new URL(`../node_modules/sql.js/dist/${name}`,import.meta.url),runtimeFile(name));
await copy(new URL('../node_modules/sql.js/LICENSE',import.meta.url),runtimeFile('sql.js-LICENSE.txt'));
const mp = new URL('../node_modules/@micropython/micropython-webassembly-pyscript/',import.meta.url);
await copy(new URL('micropython.wasm',mp),runtimeFile('micropython.wasm'));
const mpSource = await readFile(new URL('micropython.mjs',mp),'utf8');
const exports = 'export default _createMicroPythonModule;export async function loadMicroPython';
if (!mpSource.includes(exports) || !mpSource.includes('import.meta.url')) throw Error('Update the pinned MicroPython runtime adapter.');
await write(runtimeFile('micropython.js'),'/* Worker adapter. License: assets/vendor/micropython/LICENSE */\n' +
  mpSource.replace(exports,'async function loadMicroPython').replaceAll('import.meta.url','self.location.href'));

const [topics,roadmap,skills,bank,editorial] = await Promise.all(['topics','roadmap','skills','bank','walkthroughs'].map(json));
const worked = validatedWalkthroughs(editorial,entries);
const topicsByPaper = new Map();
for (const q of bank.official) for (const [,slug] of q.variants) {
  if (!topicsByPaper.has(slug)) topicsByPaper.set(slug,new Map());
  topicsByPaper.get(slug).set(q.qn,q.topics[0]);
}
const archiveTopics = Object.fromEntries([...worked].map(([slug,questions])=>[slug,questions.map(q=>q.topic).join(' ')]));
for (const [kind,file] of [['all','past-papers.html'],['worked','worked-solutions.html'],['schemes','mark-schemes/index.html']]) {
  await write(file,renderArchive({kind,entries,sessions,worked,locators,topics:archiveTopics}));
}
for (const e of entries) await write(`papers/${e.slug}.html`,renderPaper(e,worked.get(e.slug),topicsByPaper.get(e.slug)));

const plan = roadmap.topics.map(t=>{
  const i = topics.findIndex(([id])=>id===t.id);
  if (i===-1 || !skills[t.id]) throw Error(`Missing guide: ${t.id}`);
  const [,paper,name,fragment] = topics[i];
  return {...t,...skills[t.id],paper,name,fragment,section:i+1};
});
const tracks = ['sql','assembly','python','pseudocode'].map(name=>require(new URL(`data/studio/${name}.js`,source).pathname));
for (const track of tracks) for (const [slug,q] of track.references) {
  if (!locators[slug]?.questions[q-1]) throw Error(`Unverified lesson reference: ${slug} Q${q}`);
}
const pseudocode = tracks.find(t=>t.id==='pseudocode');
const practice = Object.fromEntries(pseudocode.lessons.map(({id})=>[
  id,require(new URL(`data/studio/pseudocode-practice/${id}.js`,source).pathname)
]));
pseudocode.exerciseIds=Object.values(practice).flatMap(group=>group.map(q=>q.id));
await write(js('studio/practice'),data('PseudocodePractice',practice));
await write(js('studio/lessons'),data('StudioLessons',tracks));
const library = require(new URL('data/studio/library.js',source).pathname);
const libraryExamples = Object.create(null);
for (const group of library) for (const {id,title,source,inputs,files} of group.cards) {
  if (!/^[a-z0-9-]+$/.test(id) || Object.hasOwn(libraryExamples,id)) throw Error(`Invalid library example ID: ${id}`);
  libraryExamples[id] = {title,source,inputs,files};
}
await write(js('studio/library-examples'),data('PseudocodeLibraryExamples',libraryExamples));
await write(js('logic-examples'),data('LogicExamples',[]));
await write(js('paper-coverage'),data('PaperCoverage',{walkthroughs:[...worked.keys()],sourceGuides:Object.keys(locators)}));
// Reuse reviewed originals by exact source fingerprint. Never enumerate the
// private catalogue or publish an exam merely because it has an AI label.
const manifest = await json('practice-catalogue');
const examples = [];
const practiceIds = new Set();
for (const [group,base] of [['studio',new URL('data/practice/',source)],['generated',new URL('../content/exams/',import.meta.url)]]) {
  for (const [id,hash] of Object.entries(manifest[group])) {
    if (!/^[a-z0-9-]+$/.test(id) || practiceIds.has(id)) throw Error(`Invalid public practice key: ${id}`);
    const file = new URL(`${id}.json`,base);
    if (!(await lstat(file)).isFile()) throw Error(`Expected a regular practice file: ${id}`);
    const bytes = await readFile(file);
    if (createHash('sha256').update(bytes).digest('hex')!==hash) throw Error(`Review the changed public practice source: ${id}`);
    const exam = JSON.parse(bytes);
    const provenance = exam.provenance || 'ai-original-legacy';
    const allowed = group==='studio' ? ['studio-original'] : ['ai-original-legacy','ai-original-chapter-quiz','ai-teacher-inspired-mock','ai-prediction-practice'];
    if (exam.id!==id || exam.origin!=='ai' || !allowed.includes(provenance) || !exam.questions?.length) throw Error(`Unexpected public practice source: ${id}`);
    practiceIds.add(id);
    examples.push({...exam,provenance});
  }
}
const exams = Object.fromEntries(examples.map(e=>[e.id,e]));
const paperNotes = [1,2].map(paper=>{
  const sub = plan.filter(t=>t.paper===paper);
  return {paper:`paper-${paper}`,title:papers[paper].title,
    toc:sub.map(t=>({id:t.fragment,title:t.name,level:2})),
    html:sub.map(t=>`<h2 id="${esc(t.fragment)}">${esc(t.name)}</h2><p>${esc(t.focus)}</p><p><b>Try it:</b> ${esc(t.check)}</p><p><a href="study-plan.html#topic-${esc(t.id)}">Full topic guide →</a></p>`).join('\n')};
});
await write('content/data.js',data('CS_EMBEDDED',{index:{exams:examples.map(({questions,...meta})=>({...meta,questions:questions.length}))},exams,notes:paperNotes}));
const topicNames = new Map(topics.map(([id,,name])=>[id,name]));
await write(js('bank-data'),data('StudyBankData',{topics,
  official:bank.official.map(q=>({...q,title:`Question ${q.qn} · ${q.topics.map(t=>topicNames.get(t)).join(' / ')}`})),
  practice:bank.practice.filter(([,id])=>Object.hasOwn(exams,id))}));

const guides = [1,2].map(paper=>`<div class="topic-track"><h3>Paper ${paper}</h3>${plan.filter(t=>t.paper===paper).map(t=>{
  const [example,steps,tip] = t.example;
  const [slug,fragment] = t.worked.split('#');
  return `<details class="plan-topic" id="topic-${esc(t.id)}"><summary><span class="topic-number">§${t.section}</span><span><strong>${esc(t.name)}</strong><small>${esc(t.readiness)}</small></span><span class="topic-icon" aria-hidden="true"></span></summary><div class="topic-body">
  <p>${esc(t.focus)}</p><div class="topic-example"><h4>${esc(example)}</h4><ol>${steps.map(([k,v])=>`<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}</ol><p>${esc(tip)}</p></div>
  <p class="topic-check"><strong>Can you do this without notes?</strong> ${esc(t.check)}</p>
  <ul class="topic-links"><li><a href="notes.html?paper=paper-${paper}#${esc(t.fragment)}">Read notes</a></li><li><a href="papers/${esc(slug)}.html#${esc(fragment)}">${worked.has(slug)?'Worked example':'Paper reference'}</a></li><li><a href="questions.html?paper=${paper}&amp;topic=${esc(t.id)}">Practise</a></li></ul>
  <details class="topic-skill-detail"><summary>Full skill checklist <span data-skill-count="${esc(t.id)}">${t.checklist.length} skills</span></summary><ul>${t.checklist.map(([id,text])=>`<li><label><input type="checkbox" data-plan-skill="${esc(id)}" hidden><span>${esc(text)}</span></label></li>`).join('')}</ul></details>
  <label class="mastery-check" hidden><input type="checkbox" value="${esc(t.id)}"> I passed this check without notes</label></div></details>`;
}).join('\n')}</div>`).join('\n');
const shares = [1,2].map(paper=>`<div class="plan-chart"><h3>Paper ${paper} <span>${roadmap.sample.papersPerComponent} variants</span></h3><ul>${plan.filter(t=>t.paper===paper).sort((a,b)=>b.share-a.share).map(t=>`<li><div><a href="#topic-${esc(t.id)}">${esc(t.name)}</a><strong>${t.share.toFixed(1)}%</strong></div><meter min="0" max="50" value="${t.share}" aria-label="${esc(t.name)} historical share">${t.share}%</meter><small>${t.papers}/${roadmap.sample.papersPerComponent} papers tagged</small></li>`).join('')}</ul></div>`).join('\n');
const pages = ['index','credits','master-plan','analysis','calendar-plan','coding-studio','study-plan','exams','progress','notes','pseudocode','logic-gates','exam','result','builder','questions'];
for (const name of pages) {
  let html = await readFile(new URL(`pages/${name}.html`,source),'utf8');
  if (name==='study-plan') html = html.replace('<!-- plan:topics:start -->\n<!-- plan:topics:end -->',guides)
    .replace('<!-- plan:shares:start -->\n<!-- plan:shares:end -->',shares);
  if (name==='coding-studio') {
    if (!html.includes('<!-- studio:library -->')) throw Error('Missing Studio library slot.');
    html = html.replace('<!-- studio:library -->',()=>renderLibrary(library));
  }
  if (name==='notes') html = html.replace('<div id="notes"></div>',`<div id="notes">${paperNotes.map((note,i)=>`<section class="card"><h2>Paper ${i+1} · ${esc(note.title)}</h2>${note.html}</section>`).join('')}</div>`);
  if (name==='study-plan' && !html.includes('data-plan-skill=')) throw Error('AS roadmap templates did not populate.');
  await write(`${name}.html`,withNavigation(html,name));
}
const rows = Object.keys(papers).map(key=>{
  const group = entries.filter(e=>e.paper===Number(key));
  const supported = group.filter(e=>locators[e.slug]);
  const solutions = group.filter(e=>worked.has(e.slug));
  const questions = supported.reduce((n,e)=>n+locators[e.slug].questions.length,0);
  return `<tr><th scope="row"><a href="past-papers.html?paper=${key}">Paper ${key} · ${esc(papers[key].title)}</a></th><td>${group.length}</td><td>${solutions.length}</td><td>${supported.length}</td><td>${questions}</td></tr>`;
}).join('\n');
await write('paper-coverage.html',withNavigation(`<!doctype html><html lang="en" data-theme="light" data-edition="links"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Paper coverage · CS9618 Study Desk</title>
<script src="assets/js/store.js"></script><link rel="icon" href="assets/img/study-mark.svg"><link rel="stylesheet" href="assets/css/app.css"><link rel="stylesheet" href="assets/css/workspace.css"></head>
<body data-page="paper-coverage"><header id="nav"></header><main class="wrap desk-workspace" id="main-content" tabindex="-1">
<header class="workspace-hero"><div><p class="kicker">PAST-PAPER ARCHIVE</p><h1 class="site-display">Paper coverage</h1><p>See which editions have verified inline marking text when you provide the original PDF. These counts are not a prediction of exam topics, marks or grades.</p></div></header>
<section class="workspace-surface"><h2>Coverage by component</h2><div class="study-table-scroll" style="overflow-x:auto" tabindex="0" role="region" aria-label="Coverage table"><table><thead><tr><th scope="col">Paper</th><th scope="col">References</th><th scope="col">Worked editions</th><th scope="col">Verified PDFs</th><th scope="col">Questions</th></tr></thead><tbody>${rows}</tbody></table></div></section>
<p><a class="btn" href="analysis.html">Open the Analysis dashboard →</a> <a class="btn" href="past-papers.html">Browse paper references →</a></p></main>
<script src="assets/js/app.js"></script></body></html>\n`,'paper-coverage'));
await write('.nojekyll','');
// Version the public scripts and styles so a cached controller can't be paired with a new shell.
const versions = new Map();
const htmlFiles = (await readdir(out,{recursive:true})).filter(name=>name.endsWith('.html'));
const tag = /(<(?:script|link)\b[^>]*?\b(?:src|href)=")((?:\.\.\/)?(?:assets|content)\/[^"?#]+\.(?:m?js|css))(?:\?[^"#]*)?(")/gi;
for (const file of htmlFiles) {
  const html = await readFile(join(out,file),'utf8');
  for (const [,,ref] of html.matchAll(tag)) {
    const path=join(out,dirname(file),ref);
    if (!versions.has(path)) versions.set(path,createHash('sha256').update(await readFile(path)).digest('hex').slice(0,12));
  }
  await write(file,html.replace(tag,(_,left,ref,right)=>`${left}${ref}?v=${versions.get(join(out,dirname(file),ref))}${right}`));
}
console.log(`Staged public Study Desk: ${htmlFiles.length} pages, ${worked.size} worked editions in ${out}.`);
