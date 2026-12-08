/**
 * Photobook study backend (Google Apps Script web app).
 * Bound to a NEW Google Sheet. Tabs are created automatically:
 *   Participants  one row per participant (upserted by pid + session_id)
 *   Events        one row per logged event (append only)
 *   Sandbox       one row per Case Lab run and one per finished case (append only)
 *   Dictionary    column definitions (written once)
 * Deploy: Deploy > New deployment > Web app > Execute as: Me, Who has access: Anyone.
 * After editing this file: Deploy > Manage deployments > Edit > Version: New version > Deploy.
 */
var TOKEN = 'change-me';   // must match CONFIG.TOKEN in index.html. A spam filter only (visible in page source).
var CELLS_FALLBACK = null;
var ALLOWED_SHEETS = ['Sandbox'];   // only these tabs can be written through type 'rows'

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'assign') {
    if (p.token !== TOKEN) return out({ ok: false, error: 'token' });
    var cells = (p.cells || '').split(',').filter(String);
    if (!cells.length) return out({ ok: false, error: 'cells' });
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var counts = {}; cells.forEach(function (c) { counts[c] = 0; });
      var sh = sheet_('Participants', ['pid', 'session_id', 'cell', 'status']);
      var hdr = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var ci = hdr.indexOf('cell'), si = hdr.indexOf('status'), n = sh.getLastRow() - 1;
      if (n > 0) {
        var vals = sh.getRange(2, 1, n, sh.getLastColumn()).getValues();
        vals.forEach(function (r) {
          var st = String(r[si]);
          if (st === 'screened_out' || st === 'withdrawn') return;      // do not count people who did not do the task
          if (counts.hasOwnProperty(r[ci])) counts[r[ci]]++;
        });
      }
      // Cells already handed out in the last 20 minutes but not yet in the sheet are tracked in the cache.
      var cache = CacheService.getScriptCache();
      cells.forEach(function (c) { counts[c] += Number(cache.get('pend_' + c) || 0); });
      var min = Math.min.apply(null, cells.map(function (c) { return counts[c]; }));
      var pool = cells.filter(function (c) { return counts[c] === min; });
      var pick = pool[Math.floor(Math.random() * pool.length)];
      cache.put('pend_' + pick, String(Number(cache.get('pend_' + pick) || 0) + 1), 1200);
      return out({ ok: true, cell: pick });
    } finally { lock.releaseLock(); }
  }
  return out({ ok: true });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.token !== TOKEN) return out({ ok: false, error: 'token' });
    if (d.type === 'events') { appendEvents_(d.rows || []); }
    else if (d.type === 'summary') { upsert_(d.row || {}); }
    else if (d.type === 'rows' && ALLOWED_SHEETS.indexOf(d.sheet) >= 0) { appendRows_(d.sheet, d.rows || []); }
    return out({ ok: true });
  } catch (err) { return out({ ok: false, error: String(err) }); }
  finally { lock.releaseLock(); }
}

function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function safe_(v) {            // stop spreadsheet formula injection from free text
  if (v === null || v === undefined) return '';
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  var s = String(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function sheet_(name, cols) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.getRange(1, 1, 1, cols.length).setValues([cols]); sh.setFrozenRows(1); }
  return sh;
}

function ensureCols_(sh, keys) {                  // add any new column the client sends
  var last = sh.getLastColumn();
  var hdr = last ? sh.getRange(1, 1, 1, last).getValues()[0] : [];
  var add = keys.filter(function (k) { return hdr.indexOf(k) < 0; });
  if (add.length) { sh.getRange(1, hdr.length + 1, 1, add.length).setValues([add]); hdr = hdr.concat(add); }
  return hdr;
}

function appendRows_(name, rows) {
  if (!rows.length) return;
  var sh = sheet_(name, ['row_type', 'pid', 'session_id', 'ts', 'case_id']);
  var hdr = ensureCols_(sh, Object.keys(rows[0]));
  rows.forEach(function (r) { hdr = ensureCols_(sh, Object.keys(r)); });
  var data = rows.map(function (r) { return hdr.map(function (h) { return safe_(r[h]); }); });
  sh.getRange(sh.getLastRow() + 1, 1, data.length, hdr.length).setValues(data);
}

function appendEvents_(rows) {
  if (!rows.length) return;
  var sh = sheet_('Events', ['pid', 'session', 'seq', 't_ms', 'ts', 'screen', 'verb', 'object', 'result']);
  var hdr = ensureCols_(sh, Object.keys(rows[0]));
  var data = rows.map(function (r) { return hdr.map(function (h) { return safe_(r[h]); }); });
  sh.getRange(sh.getLastRow() + 1, 1, data.length, hdr.length).setValues(data);
}

function upsert_(row) {
  var sh = sheet_('Participants', ['pid', 'session_id']);
  var hdr = ensureCols_(sh, Object.keys(row));
  var pi = hdr.indexOf('pid') + 1, si = hdr.indexOf('session_id') + 1, n = sh.getLastRow() - 1, at = 0;
  if (n > 0) {
    var ids = sh.getRange(2, 1, n, Math.max(pi, si)).getValues();
    for (var i = 0; i < ids.length; i++) { if (ids[i][pi - 1] === row.pid && ids[i][si - 1] === row.session_id) { at = i + 2; break; } }
  }
  var vals = hdr.map(function (h) { return safe_(row[h]); });
  if (at) {                                          // keep earlier values when a later summary leaves a field blank
    var old = sh.getRange(at, 1, 1, hdr.length).getValues()[0];
    vals = vals.map(function (v, j) { return (v === '' && old[j] !== '') ? old[j] : v; });
    sh.getRange(at, 1, 1, hdr.length).setValues([vals]);
  } else { sh.getRange(sh.getLastRow() + 1, 1, 1, hdr.length).setValues([vals]); }
}

/** Run once from the editor to confirm permissions and write the Dictionary tab. */
function setup() {
  sheet_('Participants', ['pid', 'session_id']); sheet_('Sandbox', ['row_type', 'pid', 'session_id', 'ts', 'case_id']); sheet_('Events', ['pid', 'session', 'seq', 't_ms', 'ts', 'screen', 'verb', 'object', 'result']);
  var d = sheet_('Dictionary', ['column', 'meaning']);
  var rows = [
    ['cell', 'pathway.violation.remediation, for example direct.A2.B4'], ['scene_id', 'Pre-made background scene used for this participant (for example festival_3, cafe_2), or procedural if scenes were unavailable'], ['cutout_adjust / cutout_adjust_taps / cutout_confirmed', 'Participant edge setting (-3 looser to +3 tighter), number of taps, and whether they confirmed the cutout'], ['cutout_method', 'model = on-device person segmentation, oval = fallback mask, none = no cutout'], ['pathway', 'status_quo or direct reporting menu'],
    ['violation', 'A2 fabricated scene, A3 commercial ad'], ['remed', 'B1 no action, B2 removal, B3 removal plus sanction, B4 removal plus sanction plus notification'],
    ['decision_ms', 'Primary timing: report menu opened to first option selected (hidden-tab time removed)'],
    ['report_total_ms', 'Report menu opened to report submitted'], ['task_total_ms', 'Entered Photobook to submit or give up'],
    ['banner_to_report_open_ms', 'Friend message shown to report menu opened'], ['first_path / final_path', 'First and last reporting option chosen'],
    ['path_changes / back_count', 'Option switches and Back taps inside the report flow'], ['option_order', 'Order the options were shown, top to bottom'],
    ['policy_opens / policy_dwell_ms', 'Community Guidelines opens and total time open'], ['gave_up', '1 if the participant chose I would stop here'],
    ['accept / desir', 'Acceptability and desirability (1 to 5)'], ['j1..j3, just_mean', 'Justice restoration items and mean (1 to 5)'],
    ['comp1_ok / comp2_ok', 'Comprehension checks (1 correct)'], ['tech_check_ok', 'Generative AI overview check (1 correct)'],
    ['assign_source', 'server, client_fallback or preview'],
    ['age_ok / birth_year', '1 if the typed birth year passed the 18 or older check. Year is saved only when eligible'],
    ['task_complete / reported_correct_post', '1 if the participant submitted a report on the target post'],
    ['first_report_on_target', '1 if the first post they opened a report on was the target, 0 if another post'],
    ['wrong_post_opens / wrong_post_submits', 'Other posts opened for reporting, and other posts actually reported'],
    ['found_via', 'How the target was first reached: feed, message, profile, search, or other view name'],
    ['app_to_post_open_ms / app_clicks / app_path / views_visited / scroll_max_px', 'Time to first open of the target, click count, ordered list of views, distinct views, deepest scroll'],
    ['message_reports / message_blocks / dm_opens / remix_clicks', 'Counts of actions in Messages and the Remix button'],
    ['recall_truth / recall_response / recall_exact / recall_hits_of_3', 'What the platform really did, what the participant said it did, exact match (1/0), and number of the three actions (removed, suspended, evidence) they got right'],
    ['accept_alex / accept_poster', 'Acceptability of the image (1 to 5) and of the person who posted it (1 to 5)'],
    ['skipped_questions / skip_prompts / skipped_by_screen', 'Unanswered questions the participant continued past, times the popup appeared, and counts by screen'],
    ['sb_*', 'Case Lab: opened, cases opened, cases finished, completion rate, runs, time, clicks, cases with two or more stars, best stars by case'],
    ['Sandbox.row_type', 'run = one simulation run, case_done = one finished case with total case time'],
    ['Sandbox.harm / harm_cut_pct / justice / reach / belief / stars', 'Simulated outputs (0 to 100). Stars 2 or more count as goal met. These come from simple rules, not data'],
    ['Sandbox.levers_path', 'Ordered list of every choice changed before the run'],
    ['Sandbox.backstory_text', 'Free text written by the participant (400 characters at most). Treat as participant data']
  ];
  d.getRange(2, 1, rows.length, 2).setValues(rows);
}
