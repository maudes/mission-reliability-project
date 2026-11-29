/* Mission Reliability — urgent broadcast panel for the command center.
   Adds a button and a side panel to any page that loads mr-store.js.
   Sends an urgent message to a group, then shows who has answered. Emergencies themselves are
   triggered on radios and cameras; this makes sure every officer sees the message and responds. */
(function(){
'use strict';
if (!window.MR) return;

var OPERATOR = 'Sammy Leung (CC)';
var PRESETS = ['Officer down · 2F OB · Blue code. Nearest units respond.', 'Armed person reported at the main entrance. Hold position and confirm on radio.'];

function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function groups(){ var seen = {}, out = []; Object.keys(MR.DIRECTORY).forEach(function(d){ var g = MR.DIRECTORY[d].group; if (!seen[g]) { seen[g] = 1; out.push(g); } }); return out.sort(); }
function pageGroup(){ var m = /GROUP ([A-E])/i.exec(document.title); var g = m ? 'GROUP ' + m[1].toUpperCase() : 'GROUP B'; return groups().indexOf(g) > -1 ? g : groups()[0]; }
function ago(t){ var m = Math.max(0, Math.round((MR.now() - t) / 60000)); return m < 1 ? 'just now' : m + ' min ago'; }

var css = '' +
'#mrbBtn{position:fixed;right:20px;bottom:20px;z-index:900;background:#fff;color:#C62222;border:2px solid #C62222;border-radius:999px;padding:11px 18px;font:700 13.5px "IBM Plex Sans",sans-serif;cursor:pointer;box-shadow:0 6px 20px rgba(17,24,39,.18);display:flex;align-items:center;gap:8px}' +
'#mrbBtn.live{background:#C62222;color:#fff}' +
'#mrbBtn .n{background:#fff;color:#C62222;border-radius:999px;min-width:20px;height:20px;display:none;align-items:center;justify-content:center;font-size:12px;padding:0 6px}' +
'#mrbBtn.live .n{display:inline-flex}' +
'#mrbPanel{position:fixed;top:0;right:0;bottom:0;width:440px;max-width:100vw;background:#fff;z-index:950;box-shadow:-8px 0 32px rgba(17,24,39,.2);display:none;flex-direction:column;font-family:"IBM Plex Sans",sans-serif;color:#111827}' +
'#mrbPanel.open{display:flex}' +
'#mrbPanel header{display:flex;align-items:center;justify-content:space-between;padding:16px 20px;border-bottom:1px solid #E5E7EB}' +
'#mrbPanel header b{font-size:16px}' +
'#mrbPanel header button{background:none;border:0;font-size:22px;cursor:pointer;color:#6B7280}' +
'#mrbPanel .body{overflow-y:auto;padding:16px 20px 28px;flex:1}' +
'#mrbPanel h4{margin:18px 0 8px;font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#6B7280}' +
'#mrbPanel h4:first-child{margin-top:0}' +
'#mrbPanel label{display:block;font-size:12.5px;font-weight:600;margin:10px 0 4px}' +
'#mrbPanel select,#mrbPanel textarea{width:100%;border:1px solid #D1D5DB;border-radius:8px;padding:9px 10px;font:14px "IBM Plex Sans",sans-serif;box-sizing:border-box}' +
'#mrbPanel textarea{min-height:76px;resize:vertical}' +
'#mrbPanel .seg{display:flex;gap:6px}' +
'#mrbPanel .seg button{flex:1;border:1px solid #D1D5DB;background:#fff;border-radius:8px;padding:9px 8px;font:600 13px "IBM Plex Sans",sans-serif;cursor:pointer}' +
'#mrbPanel .seg button.on{border-color:#C62222;background:#FFF0F0;color:#C62222}' +
'#mrbPanel .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}' +
'#mrbPanel .chips button{border:1px solid #D1D5DB;background:#F9FAFB;border-radius:999px;padding:5px 10px;font:12px "IBM Plex Sans",sans-serif;cursor:pointer;text-align:left}' +
'#mrbPanel .send{width:100%;margin-top:14px;background:#C62222;color:#fff;border:0;border-radius:10px;padding:12px;font:700 14px "IBM Plex Sans",sans-serif;cursor:pointer}' +
'#mrbPanel .send:disabled{opacity:.45;cursor:default}' +
'#mrbPanel .hint{font-size:12px;color:#6B7280;line-height:1.5;margin:8px 0 18px}' +
'#mrbPanel .card{border:1px solid #E5E7EB;border-radius:12px;padding:14px;margin-bottom:12px}' +
'#mrbPanel .card.open{border-color:#C62222;box-shadow:0 0 0 3px #FFF0F0}' +
'#mrbPanel .meta{display:flex;justify-content:space-between;font-size:12px;color:#6B7280}' +
'#mrbPanel .txt{font-size:15px;font-weight:600;margin:6px 0 8px;line-height:1.35}' +
'#mrbPanel .sum{font-size:13px;margin:8px 0;display:flex;gap:10px;flex-wrap:wrap}' +
'#mrbPanel .sum span b{font-weight:700}' +
'#mrbPanel table{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0 10px}' +
'#mrbPanel td{padding:6px 4px;border-top:1px solid #F3F4F6;vertical-align:middle}' +
'#mrbPanel td.a{color:#6B7280;font-size:12px}' +
'#mrbPanel .chip{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:600;white-space:nowrap}' +
'#mrbPanel .chip.going{background:#E1F5EE;color:#0F7B5F}' +
'#mrbPanel .chip.ack{background:#E6F0FF;color:#0B57B7}' +
'#mrbPanel .chip.cant{background:#FFF4E0;color:#A86400}' +
'#mrbPanel .chip small{font-weight:500;opacity:.8}#mrbPanel select.rs{border:1px solid #D1D5DB;border-radius:6px;padding:3px 4px;font:12px "IBM Plex Sans",sans-serif;color:#4B5563;width:auto}' +
'#mrbPanel .chip.none{background:#fff;color:#C62222;border:1px solid #F3B5B5}' +
'#mrbPanel .acts{display:flex;gap:8px;flex-wrap:wrap}' +
'#mrbPanel .acts button{border:1px solid #D1D5DB;background:#fff;border-radius:8px;padding:8px 12px;font:600 12.5px "IBM Plex Sans",sans-serif;cursor:pointer}' +
'#mrbPanel .acts button.d{border-color:#111827;background:#111827;color:#fff}' +
'#mrbPanel .acts button:disabled{opacity:.45;cursor:default}' +
'#mrbPanel .empty{color:#6B7280;font-size:13px;padding:6px 0}' +
'#mrbPanel .closed{font-size:12.5px;color:#6B7280;padding:6px 0;border-top:1px solid #F3F4F6}';

var kind = 'respond';

function build(){
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  var btn = document.createElement('button'); btn.id = 'mrbBtn'; btn.innerHTML = 'Urgent broadcast <span class="n" id="mrbN">0</span>'; document.body.appendChild(btn);
  var p = document.createElement('div'); p.id = 'mrbPanel';
  p.innerHTML = '<header><b>Urgent broadcast</b><button id="mrbX" aria-label="Close">×</button></header><div class="body">' +
    '<h4>New broadcast</h4>' +
    '<label for="mrbG">Group</label><select id="mrbG">' + groups().map(function(g){ return '<option>' + g + '</option>'; }).join('') + '</select>' +
    '<label for="mrbA">Area</label><select id="mrbA"></select>' +
    '<label>Type</label><div class="seg" id="mrbK"><button data-k="respond" class="on">Needs responders</button><button data-k="info">Information only</button></div>' +
    '<label for="mrbT">Message</label><textarea id="mrbT" placeholder="What happened, where, what you need"></textarea>' +
    '<div class="chips" id="mrbP">' + PRESETS.map(function(t){ return '<button type="button" data-t="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
    '<button class="send" id="mrbS" disabled>Send to group</button>' +
    '<div class="hint">Emergencies are triggered on the radio or camera. Every officer sees it full-screen and answers in one tap. If someone answers on the radio, log it from their row (Radio…) and their phone updates itself.</div>' +
    '<div id="mrbList"></div></div>';
  document.body.appendChild(p);

  var g = $('mrbG'); g.value = pageGroup();
  function fillAreas(){ var seen = {}; $('mrbA').innerHTML = '<option value="">Whole group</option>' + MR.roster(g.value).filter(function(r){ if (seen[r.area]) return false; seen[r.area] = 1; return true; }).map(function(r){ return '<option>' + esc(r.area) + '</option>'; }).join(''); $('mrbS').textContent = 'Send to ' + g.value; }
  fillAreas();
  g.addEventListener('change', fillAreas);
  $('mrbT').addEventListener('input', function(){ $('mrbS').disabled = !this.value.trim(); });
  $('mrbK').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; kind = b.getAttribute('data-k'); [].forEach.call(this.children, function(c){ c.classList.toggle('on', c === b); }); });
  $('mrbP').addEventListener('click', function(e){ var b = e.target.closest('button'); if (!b) return; $('mrbT').value = b.getAttribute('data-t'); $('mrbS').disabled = false; });
  $('mrbS').addEventListener('click', function(){
    var t = $('mrbT').value.trim(); if (!t) return;
    MR.sendBroadcast({group: g.value, area: $('mrbA').value, text: t, from: OPERATOR, kind: kind});
    $('mrbT').value = ''; this.disabled = true; paint(true);
  });
  btn.addEventListener('click', function(){ p.classList.add('open'); paint(true); });
  $('mrbX').addEventListener('click', function(){ p.classList.remove('open'); });
  $('mrbList').addEventListener('change', function(e){
    var sel = e.target.closest('select.rs'); if (!sel || !sel.value) return;
    var v = sel.value.split(':');
    MR.respondBroadcast(sel.getAttribute('data-bc'), sel.getAttribute('data-who'), {state: v[0], eta: v[1] ? +v[1] : null, src: 'radio', by: OPERATOR}); paint(true);
  });
  $('mrbList').addEventListener('click', function(e){
    var b = e.target.closest('button[data-bc]'); if (!b || b.disabled) return;
    MR.broadcastAction(b.getAttribute('data-bc'), OPERATOR, b.getAttribute('data-do')); paint(true);
  });
}
function $(id){ return document.getElementById(id); }

function chip(r){
  if (!r) return '<span class="chip none">No response</span>';
  var rd = r.src === 'radio' ? ' <small>radio</small>' : '';
  if (r.state === 'going') return '<span class="chip going">Going · ETA ' + r.eta + ' min' + rd + '</span>';
  if (r.state === 'ack') return '<span class="chip ack">Received' + rd + '</span>';
  return '<span class="chip cant">Not nearby' + rd + '</span>';
}
function radioSel(b, who){
  return '<select class="rs" data-bc="' + b.id + '" data-who="' + esc(who) + '" aria-label="Log radio reply for ' + esc(who) + '"><option value="">Radio…</option>' +
    (b.kind === 'respond' ? '<option value="going:1">Going · 1 min</option><option value="going:2">Going · 2 min</option><option value="going:5">Going · 5 min</option><option value="cant">Not nearby</option>' : '') + '<option value="ack">Received</option></select>';
}
function card(b){
  var ro = MR.roster(b.group), cnt = {going: 0, ack: 0, cant: 0, none: 0};
  ro.forEach(function(r){ var x = b.resp[r.officer]; cnt[x ? x.state : 'none']++; });
  var rows = ro.map(function(r){ var x = b.resp[r.officer]; return '<tr><td>' + esc(r.officer) + '</td><td class="a">' + esc(r.area) + '</td><td>' + chip(x) + '</td><td>' + radioSel(b, r.officer) + '</td></tr>'; }).join('');
  return '<div class="card open"><div class="meta"><span>' + b.id + ' · ' + esc(b.group) + (b.area ? ' · ' + esc(b.area) : '') + '</span><span>' + ago(b.at) + '</span></div>' +
    '<div class="txt">' + esc(b.text) + '</div>' +
    '<div class="sum">' + (b.kind === 'respond' ? '<span><b>' + cnt.going + '</b> going</span>' : '') + '<span><b>' + cnt.ack + '</b> received</span>' + (b.kind === 'respond' ? '<span><b>' + cnt.cant + '</b> not nearby</span>' : '') + '<span><b>' + cnt.none + '</b> no response</span></div>' +
    '<table>' + rows + '</table>' +
    '<div class="acts"><button data-bc="' + b.id + '" data-do="remind"' + (cnt.none ? '' : ' disabled') + '>Remind ' + cnt.none + ' who have not answered</button>' +
    (b.kind === 'respond' ? '<button data-bc="' + b.id + '" data-do="enough"' + (b.enough ? ' disabled' : '') + '>' + (b.enough ? 'Enough units marked' : 'Enough units') + '</button>' : '') +
    '<button class="d" data-bc="' + b.id + '" data-do="close">Close</button></div></div>';
}
var last = '';
function paint(force){
  var all = MR.broadcasts(), open = all.filter(function(b){ return b.status === 'open'; });
  var sig = JSON.stringify(all.map(function(b){ return [b.id, b.status, b.enough, b.reminds, b.resp]; }));
  var btn = $('mrbBtn'); btn.className = open.length ? 'live' : ''; $('mrbN').textContent = open.length;
  if (!force && sig === last) return; last = sig;
  var closed = all.filter(function(b){ return b.status === 'closed'; }).slice(0, 4);
  $('mrbList').innerHTML = '<h4>Active</h4>' + (open.length ? open.map(card).join('') : '<div class="empty">No active broadcast.</div>') +
    (closed.length ? '<h4>Closed</h4>' + closed.map(function(b){ return '<div class="closed">' + b.id + ' · ' + esc(b.group) + ' · ' + esc(b.text) + ' · ' + Object.keys(b.resp).length + ' answered</div>'; }).join('') : '');
}

build();
paint(true);
setInterval(function(){ paint(false); }, 1000);
window.addEventListener('storage', function(){ paint(false); });
})();
