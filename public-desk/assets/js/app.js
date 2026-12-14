/* app.js — page controllers for exams, notes, pseudocode, progress */
(function (CS) {
  'use strict';

  /* ================================================================== *
   *  NOTES
   * ================================================================== */
  async function initNotes() {
    const params = new URLSearchParams(location.search);
    let paper = params.get('paper') || 'paper-1';
    const host = document.getElementById('notes');
    const idx = await CS.loadIndex();

    host.innerHTML = `<div class="notes-layout">
      <aside class="notes-side card tight"><span class="skeleton" style="width:80%;height:14px"></span>
        ${'<span class="skeleton" style="width:' + '90%' + ';height:11px"></span>'.repeat(8)}</aside>
      <div class="note-body"><span class="skeleton" style="width:60%;height:26px"></span>
        ${'<span class="skeleton" style="width:100%;height:12px"></span>'.repeat(14)}</div>
    </div>`;

    async function render() {
      const note = await CS.getPaperNotes(paper);
      const other = paper === 'paper-1' ? 'paper-2' : 'paper-1';
      if (!note) {
        host.innerHTML = '<div class="empty"><h3>Notes not found</h3><p>Run <span class="mono">node scripts/build-content.js</span> to build them.</p></div>';
        return;
      }
      const prog = CS.noteProgress();
      const sections = note.toc.filter((t) => t.level === 2);
      const doneCount = sections.filter((s) => prog[paper + '#' + s.id] && prog[paper + '#' + s.id].done).length;

      host.innerHTML = `
        <div class="row" style="margin-bottom:18px">
          <div class="chips">
            <a class="chip ${paper === 'paper-1' ? 'on' : ''}" href="notes.html?paper=paper-1">Paper 1 · Theory</a>
            <a class="chip ${paper === 'paper-2' ? 'on' : ''}" href="notes.html?paper=paper-2">Paper 2 · Programming</a>
          </div>
          <span class="spacer"></span>
          <button class="btn btn-sm btn-ghost" id="printNotes">${CS.icon('download')} Print / PDF</button>
        </div>
        <div class="notes-layout">
          <aside class="notes-side card tight">
            <div class="card-meta" style="margin-bottom:8px">CONTENTS</div>
            ${sections.map((s) => `<a href="#${s.id}" data-nav="${s.id}">${CS.esc(s.title)}${prog[paper + '#' + s.id] ? '<span class="dot"></span>' : ''}</a>`).join('')}
            <hr style="border:0;border-top:1px solid var(--border);margin:14px 0">
            <div class="note-progress">
              <div class="progress-bar" style="flex:1"><i style="width:${CS.pct(doneCount, sections.length || 1)}%"></i></div>
              <span class="mono small">${doneCount}/${sections.length}</span>
            </div>
            <p class="small" style="color:var(--fg-dim);margin:8px 0 0">Tick the ✓ beside each section heading when you have revised it.</p>
            <a class="btn btn-sm btn-ghost" style="width:100%;margin-top:10px" href="notes.html?paper=${other}">Switch to ${other === 'paper-1' ? 'Paper 1' : 'Paper 2'}</a>
          </aside>
          <article class="note-body" id="noteBody">${note.html}</article>
        </div>`;

      /* add a tick button to every h2 */
      document.querySelectorAll('#noteBody h2').forEach((h) => {
        const key = paper + '#' + h.id;
        const done = !!(prog[key] && prog[key].done);
        const btn = document.createElement('button');
        btn.className = 'btn btn-sm ' + (done ? 'btn-primary' : 'btn-ghost');
        btn.style.cssText = 'float:right;margin-left:12px;font-size:.72rem;padding:3px 8px';
        btn.innerHTML = done ? '✓ Revised' : 'Mark revised';
        btn.onclick = () => { CS.toggleNoteDone(key); render(); };
        h.appendChild(btn);
        h.style.overflow = 'hidden';
      });

      document.getElementById('printNotes').onclick = () => window.print();
      document.querySelectorAll('[data-nav]').forEach((a) => {
        a.onclick = (ev) => {
          ev.preventDefault();
          const el = document.getElementById(a.dataset.nav);
          if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (CS.navOffset() + 8), behavior: 'smooth' });
        };
      });

      /* deep link, e.g. notes.html?paper=paper-1#info-rep, or a topic id */
      let hash = '';
      try { hash = decodeURIComponent(location.hash.replace('#', '')); } catch (_) { /* ignore invalid fragments */ }
      if (hash && !['my-notes','personal-notes','study-notes','upload-files'].includes(hash)) {
        const el = document.getElementById(hash) ||
          document.getElementById(hash.replace(/^(\d+)-/, '')) ||
          [...document.querySelectorAll('#noteBody h2')].find((h) => h.id.includes(hash));
        if (el) setTimeout(() => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (CS.navOffset() + 8) }), 60);
      }
    }

    render();
  }

  /* ================================================================== *
   *  PSEUDOCODE TRAINING
   * ================================================================== */
  const DRILLS = [
    {
      title: 'Total and average of 10 numbers',
      brief: 'Input 10 numbers and output the total and the average.',
      code: `DECLARE Total : INTEGER
DECLARE Number : INTEGER
DECLARE Index : INTEGER
Total ← 0
FOR Index ← 1 TO 10
    INPUT Number
    Total ← Total + Number
NEXT Index
OUTPUT "Total: ", Total
OUTPUT "Average: ", Total / 10`
    },
    {
      title: 'Positive, negative or zero',
      brief: 'Input a number and state whether it is positive, negative or zero.',
      code: `DECLARE Number : INTEGER
INPUT Number
IF Number > 0 THEN
    OUTPUT "Positive"
ELSE
    IF Number < 0 THEN
        OUTPUT "Negative"
    ELSE
        OUTPUT "Zero"
    ENDIF
ENDIF`
    },
    {
      title: 'Highest and lowest of 20 marks',
      brief: 'Input 20 marks and output the highest and the lowest.',
      code: `DECLARE Mark : INTEGER
DECLARE Highest : INTEGER
DECLARE Lowest : INTEGER
DECLARE Index : INTEGER
INPUT Mark
Highest ← Mark
Lowest ← Mark
FOR Index ← 2 TO 20
    INPUT Mark
    IF Mark > Highest THEN Highest ← Mark ENDIF
    IF Mark < Lowest THEN Lowest ← Mark ENDIF
NEXT Index
OUTPUT "Highest: ", Highest
OUTPUT "Lowest: ", Lowest`
    },
    {
      title: 'Reverse a name',
      brief: 'Read a name and output it reversed, character by character.',
      code: `DECLARE Name : STRING
DECLARE Index : INTEGER
INPUT Name
FOR Index ← LENGTH(Name) TO 1 STEP -1
    OUTPUT MID(Name, Index, 1)
NEXT Index`
    },
    {
      title: 'Count the vowels',
      brief: 'Count how many vowels are in an input string.',
      code: `DECLARE Word : STRING
DECLARE Vowels : INTEGER
DECLARE Index : INTEGER
DECLARE Ch : CHAR
INPUT Word
Vowels ← 0
FOR Index ← 1 TO LENGTH(Word)
    Ch ← LCASE(MID(Word, Index, 1))
    IF Ch = "a" OR Ch = "e" OR Ch = "i" OR Ch = "o" OR Ch = "u" THEN
        Vowels ← Vowels + 1
    ENDIF
NEXT Index
OUTPUT "Vowels: ", Vowels`
    },
    {
      title: 'Store and print in reverse',
      brief: 'Read 10 numbers into an array, then output them in reverse order.',
      code: `DECLARE Nums : ARRAY[1:10] OF INTEGER
DECLARE Index : INTEGER
FOR Index ← 1 TO 10
    INPUT Nums[Index]
NEXT Index
FOR Index ← 10 TO 1 STEP -1
    OUTPUT Nums[Index]
NEXT Index`
    },
    {
      title: 'Linear search',
      brief: 'Search an array of 15 values; output the index found, or "not found".',
      code: `DECLARE Data : ARRAY[1:15] OF INTEGER
DECLARE Target : INTEGER
DECLARE Index : INTEGER
DECLARE Found : BOOLEAN
INPUT Target
Found ← FALSE
Index ← 1
WHILE Index <= 15 AND NOT Found
    IF Data[Index] = Target THEN
        Found ← TRUE
    ELSE
        Index ← Index + 1
    ENDIF
ENDWHILE
IF Found THEN
    OUTPUT "Found at index ", Index
ELSE
    OUTPUT "Not found"
ENDIF`
    },
    {
      title: 'Binary search',
      brief: 'Binary search a sorted array of 20 elements.',
      code: `DECLARE Data : ARRAY[1:20] OF INTEGER
DECLARE Target : INTEGER
DECLARE Low : INTEGER
DECLARE High : INTEGER
DECLARE Mid : INTEGER
DECLARE Found : BOOLEAN
Low ← 1
High ← 20
Found ← FALSE
INPUT Target
WHILE Low <= High AND NOT Found
    Mid ← (Low + High) DIV 2
    IF Data[Mid] = Target THEN
        Found ← TRUE
    ELSE
        IF Target < Data[Mid] THEN
            High ← Mid - 1
        ELSE
            Low ← Mid + 1
        ENDIF
    ENDIF
ENDWHILE
IF Found THEN
    OUTPUT "Found at ", Mid
ELSE
    OUTPUT "Not found"
ENDIF`
    },
    {
      title: 'Bubble sort',
      brief: 'Sort 10 numbers into ascending order using a bubble sort.',
      code: `DECLARE Nums : ARRAY[1:10] OF INTEGER
DECLARE Index : INTEGER
DECLARE Temp : INTEGER
DECLARE Swapped : BOOLEAN
REPEAT
    Swapped ← FALSE
    FOR Index ← 1 TO 9
        IF Nums[Index] > Nums[Index + 1] THEN
            Temp ← Nums[Index]
            Nums[Index] ← Nums[Index + 1]
            Nums[Index + 1] ← Temp
            Swapped ← TRUE
        ENDIF
    NEXT Index
UNTIL NOT Swapped
FOR Index ← 1 TO 10
    OUTPUT Nums[Index]
NEXT Index`
    },
    {
      title: 'Read a CSV file into an array of records',
      brief: 'Read students.txt (id,name,mark per line), store in an array of records, output the average mark.',
      code: `TYPE Student
    DECLARE ID : INTEGER
    DECLARE Name : STRING
    DECLARE Mark : INTEGER
ENDTYPE

DECLARE Pupils : ARRAY[1:100] OF Student
DECLARE Line : STRING
DECLARE Count : INTEGER
DECLARE Total : INTEGER
DECLARE Comma1 : INTEGER
DECLARE Comma2 : INTEGER
DECLARE Index : INTEGER

Count ← 0
OPENFILE "students.txt" FOR READ
WHILE NOT EOF("students.txt")
    READFILE "students.txt", Line
    Count ← Count + 1
    Comma1 ← FIND(Line, ",")
    Comma2 ← FIND(MID(Line, Comma1 + 1, LENGTH(Line)), ",") + Comma1
    Pupils[Count].ID ← STRING_TO_NUM(LEFT(Line, Comma1 - 1))
    Pupils[Count].Name ← MID(Line, Comma1 + 1, Comma2 - Comma1 - 1)
    Pupils[Count].Mark ← STRING_TO_NUM(MID(Line, Comma2 + 1, LENGTH(Line)))
ENDWHILE
CLOSEFILE "students.txt"

Total ← 0
FOR Index ← 1 TO Count
    Total ← Total + Pupils[Index].Mark
NEXT Index
IF Count > 0 THEN
    OUTPUT "Average: ", Total / Count
ENDIF`
    }
  ];

  const REFERENCE = [
    {
      title: 'Declarations & assignment',
      code: `DECLARE Count : INTEGER
DECLARE Price : REAL
DECLARE Name : STRING
DECLARE IsDone : BOOLEAN
DECLARE Marks : ARRAY[1:30] OF INTEGER
DECLARE Grid : ARRAY[1:5, 1:5] OF CHAR
CONSTANT MaxMark = 100

Count ← 10
Name ← "Ariun"`
    },
    {
      title: 'Selection',
      code: `IF Age >= 18 THEN
    OUTPUT "adult"
ELSE
    OUTPUT "minor"
ENDIF

CASE OF Grade
    "A": OUTPUT "Excellent"
    "B": OUTPUT "Good"
    OTHERWISE: OUTPUT "Keep going"
ENDCASE`
    },
    {
      title: 'Iteration',
      code: `FOR Index ← 1 TO 10
    OUTPUT Index
NEXT Index

FOR Index ← 10 TO 1 STEP -1
    OUTPUT Index
NEXT Index

WHILE Count < 10
    Count ← Count + 1
ENDWHILE

REPEAT
    Count ← Count + 1
UNTIL Count = 10`
    },
    {
      title: 'Procedures & functions',
      code: `PROCEDURE ShowLine(Text : STRING)
    OUTPUT Text
ENDPROCEDURE

FUNCTION Square(N : INTEGER) RETURNS INTEGER
    RETURN N * N
ENDFUNCTION

CALL ShowLine("hello")
OUTPUT Square(6)`
    },
    {
      title: 'Parameter passing',
      code: `PROCEDURE Swap(BYREF A : INTEGER, BYREF B : INTEGER)
    DECLARE Temp : INTEGER
    Temp ← A
    A ← B
    B ← Temp
ENDPROCEDURE

// BYVAL protects the original; BYREF lets the subroutine change it`
    },
    {
      title: 'Records & user-defined types',
      code: `TYPE Student
    DECLARE ID : INTEGER
    DECLARE Name : STRING
    DECLARE Mark : REAL
ENDTYPE

DECLARE Pupil : Student
Pupil.ID ← 1
Pupil.Name ← "Ariun"
OUTPUT Pupil.Name

TYPE Colour = (Red, Green, Blue)
DECLARE Chosen : Colour`
    },
    {
      title: 'Files',
      code: `OPENFILE "data.txt" FOR READ
WHILE NOT EOF("data.txt")
    READFILE "data.txt", LineOfText
    OUTPUT LineOfText
ENDWHILE
CLOSEFILE "data.txt"

OPENFILE "out.txt" FOR WRITE
WRITEFILE "out.txt", "new line"
CLOSEFILE "out.txt"`
    },
    {
      title: 'String functions',
      code: `LENGTH(Name)                 // number of characters
LCASE(Name)  /  UCASE(Name)  // change case
LEFT(Name, 3)                // first 3 characters
RIGHT(Name, 3)               // last 3 characters
MID(Name, 2, 4)              // 4 characters from position 2
FIND(Name, ",")              // position of a substring
STRING_TO_NUM("42") / NUM_TO_STRING(42)`
    }
  ];

  function initCode() {
    const host = document.getElementById('codeHost');
    host.innerHTML = `<div class="grid grid-2">${'<div class="card"><span class="skeleton" style="width:40%;height:16px"></span><span class="skeleton" style="width:100%;height:120px"></span></div>'.repeat(4)}</div>`;
    host.innerHTML = `
      <div class="stack">
        <div class="card">
          <div class="row-between">
            <div>
              <h3>${CS.icon('code')} Cambridge pseudocode reference</h3>
              <p class="small" style="color:var(--fg-dim);margin:0">Copy these exactly — Paper 2 rewards Cambridge syntax, not Python.</p>
            </div>
            <label class="field" style="margin:0;min-width:200px">
              <input type="search" id="refSearch" placeholder="Filter reference…">
            </label>
          </div>
        </div>
        <div class="grid grid-2" id="refGrid">
          ${REFERENCE.map((r, i) => `<div class="card" data-ref="${r.title.toLowerCase()}" data-refpad>
            <div class="row-between" style="margin-bottom:8px">
              <h3 style="margin:0;font-size:.95rem">${r.title}</h3>
              <button class="btn btn-sm btn-ghost" data-copy="${i}">Copy</button>
            </div>
            <pre class="pre" style="margin:0">${CS.esc(r.code)}</pre>
          </div>`).join('')}
        </div>

        <div class="section-head" style="margin-top:26px"><h2>Pseudocode drills</h2>
          <span class="sub">10 drills · model answers hidden until you try</span></div>
        <div class="stack" id="drills">
          ${DRILLS.map((d, i) => `<div class="card">
            <div class="row-between">
              <div class="row" style="gap:10px">
                <span class="qnum">Drill ${i + 1}</span>
                <h3 style="margin:0;font-size:.95rem">${d.title}</h3>
              </div>
              <button class="btn btn-sm" data-reveal="${i}">Show model answer</button>
            </div>
            <p class="small" style="color:var(--fg-dim);margin:8px 0 0">${d.brief}</p>
            <div class="hide" data-answer="${i}" style="margin-top:12px">
              <pre class="pre">${CS.esc(d.code)}</pre>
              <button class="btn btn-sm btn-ghost" data-copycode="${i}">Copy answer</button>
            </div>
          </div>`).join('')}
        </div>
      </div>`;

    document.getElementById('refSearch').oninput = CS.debounce((ev) => {
      const q = ev.target.value.toLowerCase();
      document.querySelectorAll('[data-ref]').forEach((card) => {
        card.classList.toggle('hide', !!q && !card.dataset.ref.includes(q));
      });
    }, 100);

    host.querySelectorAll('[data-copy]').forEach((b) => {
      b.onclick = async () => {
        const ok = await CS.copy(REFERENCE[Number(b.dataset.copy)].code);
        CS.toast(ok ? 'Copied' : 'Copy failed', ok ? 'ok' : 'err');
      };
    });
    host.querySelectorAll('[data-reveal]').forEach((b) => {
      b.onclick = () => {
        const i = b.dataset.reveal;
        const box = host.querySelector(`[data-answer="${i}"]`);
        box.classList.toggle('hide');
        b.textContent = box.classList.contains('hide') ? 'Show model answer' : 'Hide model answer';
      };
    });
    host.querySelectorAll('[data-copycode]').forEach((b) => {
      b.onclick = async () => {
        const ok = await CS.copy(DRILLS[Number(b.dataset.copycode)].code);
        CS.toast(ok ? 'Copied' : 'Copy failed', ok ? 'ok' : 'err');
      };
    });
  }

  /* ================================================================== *
   *  BACKUP MODAL
   * ================================================================== */
  CS.openBackup = function () {
    if (document.getElementById('backup-dialog')) return;
    const trigger = document.activeElement;
    const modal = document.createElement('div');
    modal.className = 'modal-back';
    modal.id = 'backup-dialog';
    modal.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="backup-title">
      <h3 id="backup-title">Backup &amp; restore</h3>
      <p class="small" style="color:var(--fg-dim)">Restore a CS9618 backup to copy your saved attempts, drafts and any included timed sets onto this browser. The file is read on your device, not uploaded. Existing records with the same ID are kept.</p>
      <div class="row" style="margin:14px 0">
        <button type="button" class="btn btn-primary" id="expBtn">${CS.icon('download')} Export backup</button>
        <button type="button" class="btn" id="backup-import">${CS.icon('upload')} Import backup</button>
        <input type="file" id="impFile" accept=".json,application/json" hidden>
        <button type="button" class="btn btn-danger" id="resetBtn">${CS.icon('trash')} Reset local study data</button>
      </div>
      <p id="bkMsg" class="small" role="status"></p>
      <p class="small" style="color:var(--fg-dim);margin-top:14px">From the full Study Desk, choose <strong>Export backup with timed sets</strong> to bring the Teacher Mock, chapter quizzes and other local sets. Keep the file private: it can contain classroom questions, answers, and code.</p>
      <div id="bkLinks" class="row" hidden><a class="btn btn-sm" href="exams.html#teacher-quizzes">Open Teacher quizzes</a><a class="btn btn-sm" href="progress.html#history">View attempt history</a></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn btn-ghost" data-close>Close</button></div>
    </div>`;
    const select = id => modal.querySelector(id);
    const buttons = [...modal.querySelectorAll('button')];
    const close = () => { modal.remove(); (trigger?.isConnected ? trigger : document.getElementById('backupBtn') || document.getElementById('nav-backup'))?.focus(); };
    document.body.appendChild(modal);
    buttons[0].focus();
    select('[data-close]').onclick = close;
    modal.onclick = (e) => { if (e.target === modal) close(); };
    modal.onkeydown = e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key !== 'Tab') return;
      if(e.shiftKey && document.activeElement === buttons[0]) { e.preventDefault(); buttons.at(-1).focus(); }
      if(!e.shiftKey && document.activeElement === buttons.at(-1)) { e.preventDefault(); buttons[0].focus(); }
    };
    select('#expBtn').onclick = () => {
      const blob = new Blob([JSON.stringify(CS.exportAll(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'cs9618-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      CS.toast('Backup downloaded', 'ok');
    };
    const importButton=select('#backup-import');
    const links=select('#bkLinks');
    links.addEventListener('click',event=>{ if (event.target.closest('a')) close(); });
    importButton.onclick = () => select('#impFile').click();
    select('#impFile').onchange = async (ev) => {
      const f = ev.target.files[0];
      if (!f || importButton.disabled) return;
      const message = select('#bkMsg');
      importButton.disabled=true;
      links.hidden=true;
      message.textContent='Reading backup on this device…';
      try {
        const {attempts,drafts,timedSets}=CS.importAll(await CS.readBackup(f), 'merge');
        message.textContent = `Imported and merged. Added ${CS.plural(attempts,'attempt')}, ${CS.plural(drafts,'draft')} and ${CS.plural(timedSets,'timed set')}.`;
        links.querySelector('a').hidden=!Object.values(CS.importedExams()).some(e=>e.origin==='teacher');
        links.hidden=false;
        if (document.body.dataset.page === 'progress') await CS.initProgress?.();
        if (document.body.dataset.page === 'exams') await CS.initExams?.();
        window.dispatchEvent(new Event('cs9618:restored'));
      } catch (e) { message.textContent = e.message; }
      finally { ev.target.value = ''; importButton.disabled=false; }
    };
    select('#resetBtn').onclick = () => {
      if (confirm('Delete local timed attempts, drafts, copied timed sets, notes, custom exams, calendar events and checks, and Coding Studio work from this browser?')) {
        CS.resetAll();
        close();
        CS.toast('Local study data cleared');
        setTimeout(() => location.reload(), 400);
      }
    };
  };

  /* ================================================================== *
   *  BOOT
   * ================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    CS.renderChrome();
    const page = document.body.dataset.page;
    const run = { exams: CS.initExams, notes: initNotes, code: initCode, progress: CS.initProgress }[page];
    if (run) {
      Promise.resolve().then(run).catch((e) => {
        console.error(e);
        const host = document.querySelector('main');
        if (host) host.innerHTML = `<div class="empty" role="alert"><h2>This study tool could not load</h2>
          <p>Reload to try again, or return to the <a href="index.html">Study Desk</a>.</p></div>`;
      });
    }
  });

})(window.CS);
