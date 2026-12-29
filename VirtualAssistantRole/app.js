'use strict';
const { STEPS, problem, resumeLines, merge, typingScore, typingPass } = window.VA;
const STORE = 'va-progress', CONN = 'va-connection';
const URL_OK = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
const PASSAGE = 'Good morning. I have moved your ten o\'clock meeting to Thursday and sent the new invitation to everyone. The travel details are in your calendar, along with the hotel address and flight times. Three emails need your answer today, so I marked them at the top of your inbox. I also updated the expense sheet and saved the receipts in the shared folder. Please let me know if you would like any changes before the team call this afternoon. I will send a short summary of the notes when the call is over, with a list of who is doing what and when each item is due.';

const $ = id => document.getElementById(id);
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } };
let tasks = read(STORE, {}), conn = read(CONN, null), openId = null, busy = false, again = false;

function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const k in props || {}) k in n ? n[k] = props[k] : n.setAttribute(k, props[k]);
  n.append(...kids.filter(k => k != null));
  return n;
}
const isDone = s => !!(tasks[s.id] && tasks[s.id].done);
const dataOf = id => (tasks[id] && tasks[id].data) || {};
const store = () => localStorage.setItem(STORE, JSON.stringify(tasks));

function save(id, data, done) {
  tasks[id] = { done, data, updatedAt: new Date().toISOString() };
  store();
  sync();
}

/* ---------- Google Sheet ---------- */
function status(text, bad) { $('status').textContent = text; $('status').classList.toggle('bad', !!bad); }

async function call(c, body) {
  // text/plain avoids a CORS preflight, which Apps Script can't answer.
  const r = await fetch(c.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ key: c.key }, body)) });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || 'The sheet refused the request.');
  return j;
}

async function sync() {
  if (!conn) return status('Saved on this device only');
  if (busy) { again = true; return; }
  busy = true;
  status('Saving to Google Sheet...');
  try {
    const start = JSON.stringify(tasks);
    let rounds = 0, before;
    do {
      again = false;
      before = JSON.stringify(resumeLines(tasks));
      const j = await call(conn, { action: 'sync', tasks, resume: resumeLines(tasks) });
      tasks = merge(tasks, j.tasks || {});
      store();
      if (JSON.stringify(resumeLines(tasks)) !== before) again = true;
    } while (again && ++rounds < 5);
    status('Saved to Google Sheet, ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
    // Redraw only if another device changed something, and never over unfinished work.
    const inUse = [...document.querySelectorAll('.body textarea')].some(t => t.value) || document.querySelector('.body :focus, .body input[type=radio]:checked');
    if (JSON.stringify(tasks) !== start && !inUse) render();
  } catch (e) {
    status('Saved on this device. Google Sheet: ' + e.message, true);
  } finally { busy = false; }
}

/* ---------- Steps ---------- */
function field(f, data) {
  if (f.type === 'checks') {
    return el('fieldset', {}, el('legend', {}, f.label), ...f.options.map(o =>
      el('label', { className: 'check' }, el('input', { type: 'checkbox', name: f.id, value: o, checked: (data[f.id] || []).includes(o) }), el('span', {}, o))));
  }
  const v = data[f.id] == null ? '' : data[f.id];
  let input;
  if (f.type === 'select') {
    input = el('select', { name: f.id }, el('option', { value: '' }, 'Choose...'), ...f.options.map(o => el('option', { value: o }, o)));
    input.value = v;
  } else if (f.type === 'textarea') input = el('textarea', { name: f.id, rows: 4, value: v, maxLength: 1500 });
  else {
    input = el('input', { type: f.type, name: f.id, value: v, placeholder: f.placeholder || (f.type === 'url' ? 'https://' : ''), maxLength: 300 });
    if (f.type === 'number') { input.min = f.min; input.max = f.max; }
  }
  return el('label', { className: 'field' }, el('span', {}, f.label), input);
}

function formBody(step) {
  const data = dataOf(step.id), msg = el('p', { className: 'msg', role: 'alert' });
  const form = el('form', { noValidate: true }, ...step.fields.map(f => field(f, data)), msg,
    el('button', { type: 'submit', className: 'primary' }, isDone(step) ? 'Save changes' : 'Mark as done'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const out = {};
    for (const f of step.fields) {
      out[f.id] = f.type === 'checks' ? [...form.querySelectorAll('input[name="' + f.id + '"]:checked')].map(x => x.value) : form.elements[f.id].value.trim();
    }
    const p = problem(step, out);
    msg.textContent = p;
    if (!p) finish(step, out);
  });
  return form;
}

function quizBody(step) {
  const msg = el('p', { className: 'msg', role: 'alert' });
  const form = el('form', {}, ...step.questions.map((q, i) =>
    el('fieldset', { id: step.id + i }, el('legend', {}, (i + 1) + '. ' + q.q), ...(q.choices || step.choices).map((c, n) =>
      el('label', { className: 'check' }, el('input', { type: 'radio', name: 'q' + i, value: n }), el('span', {}, c))))),
    msg, el('button', { type: 'submit', className: 'primary' }, 'Check my answers'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const picks = step.questions.map((q, i) => form.querySelector('input[name="q' + i + '"]:checked'));
    if (picks.some(p => !p)) { msg.textContent = 'Answer every question first.'; return; }
    let score = 0;
    picks.forEach((p, i) => {
      const ok = Number(p.value) === step.questions[i].a;
      if (ok) score++;
      form.querySelector('#' + step.id + i).className = ok ? 'right' : 'wrong';
    });
    if (score >= step.pass) finish(step, { score, of: step.questions.length });
    else msg.textContent = score + ' of ' + step.questions.length + ' right. Change the ones marked in red and try again.';
  });
  return form;
}

function typingBody(step) {
  const best = dataOf(step.id), out = el('p', { className: 'msg', role: 'status' }), box = el('textarea', { rows: 5, spellcheck: false, disabled: true });
  box.setAttribute('aria-label', 'Type the passage here');
  box.setAttribute('autocomplete', 'off'); box.setAttribute('autocorrect', 'off'); box.setAttribute('autocapitalize', 'off');
  box.addEventListener('paste', e => e.preventDefault());
  const go = el('button', { type: 'button', className: 'primary' }, 'Start 60-second test');
  if (best.wpm) out.textContent = 'Best so far: ' + best.wpm + ' wpm at ' + best.accuracy + '%.';
  let timer = null, started = 0, running = false;
  const end = () => {
    if (!running) return;
    clearInterval(timer); running = false; box.readOnly = true;
    go.textContent = 'Try again';
    if (!box.value.trim()) { out.textContent = 'Nothing was typed. Press Try again to restart.'; return; }
    const r = typingScore(PASSAGE, box.value, (Date.now() - started) / 1000), old = dataOf(step.id);
    const better = !typingPass(old) ? (typingPass(r) || r.wpm > (old.wpm || 0)) : (typingPass(r) && r.wpm > old.wpm);
    const result = 'Your result: ' + r.wpm + ' wpm at ' + r.accuracy + '% accuracy. ';
    if (typingPass(r)) {
      if (better) return finish(step, r, result + 'Passed!');
      out.textContent = result + 'Passed! Your best is still ' + old.wpm + ' wpm.';
      return;
    }
    out.textContent = result + (r.wpm < 40 ? 'You need 40 wpm to pass.' : 'You need 92% accuracy to pass.') + ' Try again, or do another step and come back later.';
    if (better) save(step.id, r, false);
  };
  go.addEventListener('click', () => {
    if (running) return end();
    running = true; started = 0;
    box.value = ''; box.disabled = false; box.readOnly = false; box.focus();
    go.textContent = 'Finish';
    out.textContent = 'The clock starts when you type.';
  });
  box.addEventListener('input', () => {
    if (!running) return;
    if (!started) {
      started = Date.now();
      timer = setInterval(() => {
        if (!box.isConnected) { clearInterval(timer); return; }
        const left = 60 - Math.floor((Date.now() - started) / 1000);
        left <= 0 ? end() : out.textContent = left + ' seconds left';
      }, 250);
    }
    if (box.value.length >= PASSAGE.length) end();
  });
  return el('div', {}, el('p', { className: 'passage' }, PASSAGE), box, out, go);
}

function finish(step, data, note) {
  save(step.id, data, true);
  const next = STEPS.find(s => !isDone(s));
  openId = next ? next.id : null;
  render();
  $('notice').textContent = note || '';
  $('notice').hidden = !note;
  $('announce').textContent = step.title + ' is done.' + (next ? ' Next: ' + next.title + '.' : ' Every step is complete.');
  const n = next && $('head-' + next.id);
  if (n) n.focus();
}

function render() {
  const count = STEPS.filter(isDone).length, next = STEPS.find(s => !isDone(s));
  $('bar').max = STEPS.length; $('bar').value = count;
  $('count').textContent = count + ' of ' + STEPS.length + ' steps done';
  $('steps').replaceChildren(...STEPS.map((s, i) => {
    const open = openId === s.id, done = isDone(s);
    const head = el('button', { type: 'button', id: 'head-' + s.id, className: 'head', 'aria-expanded': String(open) },
      el('span', { className: 'num', 'aria-hidden': 'true' }, done ? '\u2713' : String(i + 1)),
      el('span', { className: 'name' }, s.title, el('small', {}, done ? 'Done' : (s === next ? 'Next \u00b7 ' : '') + s.time)));
    head.addEventListener('click', () => { openId = open ? null : s.id; render(); $('head-' + s.id).focus(); });
    const li = el('li', { className: (done ? 'done ' : '') + (s === next ? 'next' : '') }, head);
    if (open) {
      const body = el('div', { className: 'body' }, el('p', {}, s.help));
      if (s.links) body.append(el('p', {}, ...s.links.flatMap(([t, u], k) => [k ? ' \u00b7 ' : '', el('a', { href: u, target: '_blank', rel: 'noopener' }, t)])));
      body.append(el('p', { className: 'adds' }, 'Adds to resume: ' + s.adds));
      body.append(s.widget === 'typing' ? typingBody(s) : s.widget === 'quiz' ? quizBody(s) : formBody(s));
      if (done) {
        const undo = el('button', { type: 'button', className: 'link' }, 'Mark as not done');
        undo.addEventListener('click', () => { save(s.id, dataOf(s.id), false); render(); });
        body.append(undo);
      }
      li.append(body);
    }
    return li;
  }));
  const r = resumeLines(tasks), groups = [['Skills', r.skills], ['Projects and freelance work', r.projects], ['Certifications', r.certs]].filter(g => g[1].length);
  $('preview').replaceChildren(...(groups.length
    ? groups.flatMap(([t, lines]) => [el('h3', {}, t), el('ul', {}, ...lines.map(l => el('li', {}, l.replace(/\*\*/g, ''))))])
    : [el('p', {}, 'Finish the first step to see it here.')]));
}

/* ---------- Connect and export ---------- */
function showConnection() {
  $('url').value = conn ? conn.url : ''; $('key').value = conn ? conn.key : '';
  $('disconnect').hidden = !conn;
}
$('connect').addEventListener('submit', async e => {
  e.preventDefault();
  const c = { url: $('url').value.trim(), key: $('key').value.trim() }, m = $('connect-msg');
  if (!URL_OK.test(c.url)) { m.textContent = 'The web app link should start with https://script.google.com/macros/s/ and end with /exec.'; return; }
  if (!c.key) { m.textContent = 'Paste the private key.'; return; }
  m.textContent = 'Checking...';
  try {
    await call(c, { action: 'get' });
    conn = c; localStorage.setItem(CONN, JSON.stringify(c));
    m.textContent = 'Connected.'; showConnection(); await sync();
  } catch (err) { m.textContent = 'Could not connect: ' + err.message + ' Check the key, and that access is set to Anyone.'; }
});
$('disconnect').addEventListener('click', () => { conn = null; localStorage.removeItem(CONN); showConnection(); $('connect-msg').textContent = 'Disconnected. Your sheet was not changed.'; sync(); });
$('copy').addEventListener('click', async () => {
  try { const r = await fetch('backend.gs'); if (!r.ok) throw 0; await navigator.clipboard.writeText(await r.text()); $('copy').textContent = 'Copied'; }
  catch { location.href = 'backend.gs'; }
});
$('download').addEventListener('click', () => {
  const u = URL.createObjectURL(new Blob([JSON.stringify({ tasks, resume: resumeLines(tasks) }, null, 2)], { type: 'application/json' }));
  el('a', { href: u, download: 'va-progress.json' }).click();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
});

const first = STEPS.find(s => !isDone(s));
openId = first ? first.id : null;
showConnection(); render(); sync();
