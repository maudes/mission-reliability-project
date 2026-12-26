// Data consistency check: every screen must say the same thing about the same device.
// Run: node check-data.js
'use strict';
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');

let clock = Date.UTC(2030, 0, 1);
const RealDate = Date;
class FakeDate extends RealDate { constructor(...a){ super(...(a.length ? a : [clock])); } static now(){ return clock; } }
const win = { addEventListener(){} };
new Function('window', 'localStorage', 'document', 'setInterval', 'Date', read('mr-store.js'))(
  win, { getItem: () => null, setItem(){}, removeItem(){} }, {}, () => 0, FakeDate);
const MR = win.MR;

const errors = [];

let checks = 0;
const same = (what, got, want) => { checks++; if (String(got) !== String(want)) errors.push(`${what}: shows "${got}", data says "${want}"`); };
const text = h => h.replace(/<[^>]*>/g, '').replace(/&ndash;/g, '–').replace(/&emsp;/g, ' ').trim();

const groups = new Function('MR', 'return ' + /const groups = (\[[\s\S]*?\n  \]);/.exec(read('index.html'))[1])(MR);
const pages = { 'GROUP A': 'group-detail-a.html', 'GROUP B': 'group-detail.html', 'GROUP C': 'group-detail-c.html', 'GROUP D': 'group-detail-d.html', 'GROUP E': 'group-detail-e.html' };

for (const g of groups) {
  const file = pages[g.code], html = read(file);
  same(`${file} site`, text(/<div class="location">(.*?)<\/div>/.exec(html)[1]), MR.SITES[g.code]);
  const banner = /abnormal-stat">(?:<span class="num">)?\s*(\d+)\s*(?:<\/span>)?\s*\/\s*(\d+)/.exec(html);
  same(`${file} abnormal count`, banner[1], g.abnormal);
  same(`${file} device total`, banner[2], g.total);
  same(`index.html ${g.code} flagged devices`, g.abnormal, MR.onsets(g.code).length);

  const rows = html.split(/<div class="dt-row /).slice(1).map(chunk => {
    const cells = chunk.split(/<div class="dt-cell[^"]*"[^>]*>/).slice(1, 9).map(text);
    return { risk: /^risk-(\w+)/.exec(chunk)[1], id: cells[0], conn: cells[3], rec: cells[5], bat: parseInt(cells[6], 10), sync: cells[7] };
  });
  same(`${file} flagged rows`, rows.filter(r => r.risk !== 'normal').length, g.abnormal);

  for (const r of rows) {
    const st = MR.deviceState(r.id), known = !!MR.DIRECTORY[r.id];
    const idle = g.mission === 'off';
    same(`${file} ${r.id} connection`, r.conn, st.conn);
    same(`${file} ${r.id} recording`, r.rec, idle ? 'Off' : st.recording);
    same(`${file} ${r.id} sync`, r.sync, st.sync);
    if (known) same(`${file} ${r.id} battery`, r.bat, st.battery);
    const dot = new RegExp(`data-id="${r.id}"[^>]*>`).exec(html);
    if (dot) for (const [attr, v] of [['conn', r.conn], ['rec', r.rec], ['sync', r.sync], ['bat', r.bat]]) {
      const m = new RegExp(`data-${attr}="([^"]*)"`).exec(dot[0]); if (m) same(`${file} ${r.id} map ${attr}`, m[1], v);
    }
  }
  for (const d of g.devices) {
    const r = rows.find(x => x.id === d.id); if (!r) { errors.push(`index.html ${d.id} is not on ${file}`); continue; }
    same(`index.html ${d.id} connection`, d.connection, r.conn);
    same(`index.html ${d.id} sync`, d.sync, r.sync);
    same(`index.html ${d.id} battery`, d.battery, r.bat);
  }
}

// Written claims: the dashboard and group page say the same, and live faults name a start time, not a duration that goes stale.
for (const g of groups) {
  same(`${pages[g.code]} summary sentence`, text(/<div class="gb-brief">(.*?)<\/div>/.exec(read(pages[g.code]))[1]), g.brief);
  same(`index.html ${g.code} summary has a fixed duration`, /\d+ ?min/.test(g.brief), false);
}
for (const id of Object.keys(MR.DIRECTORY)) {
  const e = MR.latestEvent(id); if (!e) continue;
  for (const t of [e.summary, e.kind].concat(e.hints.map(h => h.t)))
    for (const m of String(t).matchAll(/since (\d\d:\d\d)/g))
      same(`${e.id} ${id} "since" time`, MR.ranges(id, 'hb').concat(MR.ranges(id, 'rec'), MR.ranges(id, 'up')).some(r => MR.fmtTime(r.from) === m[1]), true);
}

for (const id of Object.keys(MR.DIRECTORY)) {
  const e = MR.latestEvent(id); if (!e) continue;
  const starts = ['hb', 'rec', 'up'].flatMap(k => MR.ranges(id, k)).map(r => r.from);
  if (starts.length) same(`${e.id} ${id} "failure began" time`, MR.fmtTime(e.onsetAt), MR.fmtTime(Math.min(...starts)));
}

// Field app, signal history and clips all read the same ranges.
for (const id of Object.keys(MR.DIRECTORY)) {
  const st = MR.deviceState(id), sg = MR.signals(id), last = a => a[a.length - 1].s;
  same(`${id} signal history: heartbeat now`, last(sg.hb) !== 'ok', st.hb.bad);
  if (!st.hb.bad) {
    same(`${id} signal history: recording now`, last(sg.rec) !== 'ok', st.rec.bad);
    same(`${id} signal history: upload now`, last(sg.up) !== 'ok', st.up.bad);
  }
  const gaps = MR.ranges(id, 'rec').concat(MR.ranges(id, 'hb'));
  for (const c of MR.clips(id)) same(`${id} clip ${MR.fmtTime(c.start)}-${MR.fmtTime(c.end)} overlaps a recording gap`,
    gaps.some(g => c.start < (g.to == null ? MR.now() : g.to) && c.end > g.from), false);
}

// "Since" times must not move as the clock runs.
const before = JSON.stringify(Object.keys(MR.DIRECTORY).map(id => MR.ranges(id, 'rec').concat(MR.ranges(id, 'up'))));
clock += 20 * MR.MIN;
same('start times stay fixed after 20 min', JSON.stringify(Object.keys(MR.DIRECTORY).map(id => MR.ranges(id, 'rec').concat(MR.ranges(id, 'up')))), before);

/* leaving the prototype open overnight must not move the simulated day */
const t0 = MR.now(); clock += 20 * 3600000;
same('sim clock after 20 idle hours moves at most 2 minutes', MR.now() - t0 <= 120000, true);
clock -= 20 * 3600000;

/* the accuracy demo must work even when the 4 h window has emptied */
{
  let saved = null; const box = w => new Function('window', 'localStorage', 'document', 'setInterval', 'Date', read('mr-store.js'))(
    w, { getItem: () => saved, setItem(k, v){ saved = v; }, removeItem(){ saved = null; } }, {}, () => 0, FakeDate);
  box({ addEventListener(){} });
  const j = JSON.parse(saved); j.simNow += 5 * 3600000; j.rt = j.lastSeen = clock; saved = JSON.stringify(j);
  const late = { addEventListener(){} }; box(late); late.MR.injectMisses();
  same('accuracy demo reaches breach 5 h into a session', late.MR.metrics(240).manualFrac > 0.15, true);
}

if (errors.length) { console.log(errors.join('\n')); console.log(`\n${errors.length} of ${checks} checks failed`); process.exit(1); }
console.log(`All ${checks} checks passed`);
