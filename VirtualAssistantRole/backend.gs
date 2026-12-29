/**
 * VA Career Steps: Google Sheet backend.
 * 1. In a blank Google Sheet, open Extensions > Apps Script and paste this in place of the code there.
 * 2. Save, choose "setup" and press Run. Copy the private key from the log.
 * 3. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 * Requests without the private key get no data. To replace the key, run newKey.
 */
const HEADERS = { Progress: ['Step', 'Done', 'Details', 'Updated'], Resume: ['Section', 'Line'], Log: ['When', 'Step', 'Change'] };

function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), props = PropertiesService.getScriptProperties();
  props.setProperty('SHEET_ID', ss.getId());
  Object.keys(HEADERS).forEach(name => {
    if (ss.getSheetByName(name)) return;
    const s = ss.insertSheet(name);
    s.appendRow(HEADERS[name]);
    s.setFrozenRows(1);
  });
  if (!props.getProperty('KEY')) newKey(); else console.log('Private key: ' + props.getProperty('KEY'));
}

function newKey() {
  const key = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('KEY', key);
  console.log('Private key: ' + key);
}

function doGet() { return reply({ ok: true, app: 'va-career-steps' }); }

function doPost(e) {
  try {
    const props = PropertiesService.getScriptProperties(), key = props.getProperty('KEY');
    const text = (e && e.postData && e.postData.contents) || '';
    if (text.length > 100000) return reply({ ok: false, error: 'Too much data.' });
    const req = JSON.parse(text);
    if (!key || req.key !== key) return reply({ ok: false, error: 'Wrong private key.' });
    const ss = SpreadsheetApp.openById(props.getProperty('SHEET_ID'));
    if (req.action === 'get') return reply({ ok: true, tasks: readTasks(ss), resume: readResume(ss) });
    if (req.action !== 'sync') return reply({ ok: false, error: 'Unknown action.' });
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const tasks = readTasks(ss), log = [];
      Object.keys(req.tasks || {}).forEach(id => {
        const t = req.tasks[id];
        if (!/^[a-z]{2,20}$/.test(id) || !t || typeof t.updatedAt !== 'string') return;
        const old = tasks[id];
        if (old && old.updatedAt >= t.updatedAt) return;
        if (!!t.done !== !!(old && old.done)) log.push([new Date(), id, t.done ? 'Done' : 'Reopened']);
        tasks[id] = { done: !!t.done, data: t.data || {}, updatedAt: t.updatedAt };
      });
      rewrite(ss, 'Progress', Object.keys(tasks).map(id => [id, tasks[id].done, text_(JSON.stringify(tasks[id].data)), text_(tasks[id].updatedAt)]));
      const r = req.resume || {}, lines = [];
      ['skills', 'projects', 'certs'].forEach(s => (r[s] || []).slice(0, 20).forEach(l => lines.push([s, text_(String(l).slice(0, 600))])));
      rewrite(ss, 'Resume', lines);
      const logSheet = ss.getSheetByName('Log');
      log.forEach(row => logSheet.appendRow(row));
      SpreadsheetApp.flush();
      return reply({ ok: true, tasks: tasks });
    } finally { lock.releaseLock(); }
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: 'The sheet script failed. Check that setup was run.' });
  }
}

// A leading apostrophe makes Sheets store text, never a formula.
function text_(v) { return "'" + v; }

function rows(ss, name) {
  const s = ss.getSheetByName(name), n = s.getLastRow() - 1;
  return n > 0 ? s.getRange(2, 1, n, HEADERS[name].length).getValues() : [];
}

function readTasks(ss) {
  const out = {};
  rows(ss, 'Progress').forEach(r => {
    if (!r[0]) return;
    let data = {};
    try { data = JSON.parse(r[2]); } catch (e) { /* a hand-edited cell is ignored */ }
    out[r[0]] = { done: r[1] === true, data: data, updatedAt: r[3] instanceof Date ? r[3].toISOString() : String(r[3]) };
  });
  return out;
}

function readResume(ss) {
  const out = { skills: [], projects: [], certs: [] };
  rows(ss, 'Resume').forEach(r => { if (out[r[0]]) out[r[0]].push(String(r[1])); });
  return out;
}

function rewrite(ss, name, values) {
  const s = ss.getSheetByName(name), n = s.getLastRow() - 1, w = HEADERS[name].length;
  if (n > 0) s.getRange(2, 1, n, w).clearContent();
  if (values.length) s.getRange(2, 1, values.length, w).setValues(values);
}

function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
