// Screens and taps. Data shapes come from logic.js, network from data.js.
'use strict';
const $ = s => document.querySelector(s), view = $('#view'), esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LG = {}, LGS = {}; LEAGUES.forEach(([id, slug, name, cup, logo]) => { const o = { id, slug, name: name === 'LALIGA' ? 'La Liga' : name, cup, logo: logo ? 'https://a.espncdn.com/i/leaguelogos/soccer/500/' + logo + '.png' : '' }; LG[id] = o; LGS[slug] = o; });
const POP = ['uefa.champions', 'esp.1', 'eng.1', 'ita.1', 'ger.1', 'fra.1', 'uefa.europa', 'uefa.europa.conf', 'fifa.world', 'uefa.euro', 'conmebol.america', 'uefa.nations', 'esp.copa_del_rey', 'esp.super_cup', 'eng.fa', 'eng.league_cup', 'ned.1', 'por.1', 'usa.1', 'mex.1', 'bra.1', 'arg.1', 'ksa.1', 'tur.1', 'conmebol.libertadores', 'uefa.wchampions', 'eng.w.1', 'usa.nwsl'];

// ---- Saved choices
const DEF = { main: { id: '86', name: 'Real Madrid', slug: 'esp.1' }, teams: { 86: { name: 'Real Madrid' } }, leagues: {}, team: { goal: true, kick: true, full: true, red: true, lineup: true }, league: { goal: true, kick: false, full: false, red: false, lineup: false }, alerts: true, spoiler: false, diary: {}, preds: {}, open: {}, setup: false };
let S = (() => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('golazo') || '{}') }; } catch (e) { return { ...DEF }; } })();
const N = window.Android || null; // the phone's side: alerts, settings, opening links
function save(tell) { try { localStorage.setItem('golazo', JSON.stringify(S)); } catch (e) { toast('Your phone is out of space, so that was not saved'); }
  if (tell && N) N.save(JSON.stringify({ alerts: S.alerts, spoiler: S.spoiler, main: S.main.id, teams: Object.keys(S.teams), leagues: Object.keys(S.leagues).map(s => (LGS[s] || {}).id).filter(Boolean), team: S.team, league: S.league })); }

// ---- Small pieces
const I = { search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>', gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/>', back: '<path d="M20 12H5M11 5l-7 7 7 7"/>', star: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>', eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>', noeye: '<path d="M4 4l16 16M9.5 5.8A11 11 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17 17 0 0 1-3 3.7M6 7.5A17 17 0 0 0 2 12s3.6 6.5 10 6.5a10 10 0 0 0 4-.8"/>', x: '<path d="M5 5l14 14M19 5 5 19"/>', cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', matches: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14M2.5 9.5H6v5H2.5M21.5 9.5H18v5h3.5"/>', team: '<path d="M4 18.5h16M4 18.5 3 8l5 3.5L12 5l4 6.5L21 8l-1 10.5"/>', tables: '<path d="M4 6h16M4 12h16M4 18h16M9 6v12"/>', news: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7"/>', ball: '<circle cx="12" cy="12" r="9"/><path d="m12 7.5 4.3 3.1-1.6 5h-5.4l-1.6-5zM12 7.5V3M16.3 10.6l4.2-1.5M14.7 15.6l2.6 3.7M9.3 15.6l-2.6 3.7M7.7 10.6 3.5 9.1"/>', cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>', down: '<path d="m6 9 6 6 6-6"/>', up: '<path d="m6 15 6-6 6 6"/>' };
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const btn = (act, inner, cls, label, more) => `<button data-a="${act}" class="${cls || ''}"${label ? ` aria-label="${esc(label)}"` : ''} ${more || ''}>${inner}</button>`;
const dk = h => { const n = parseInt(h, 16) || 0; return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
const loaded = new Set(); // crests already shown, so a refresh does not make them blink
const small = (u, s) => /a\.espncdn\.com\/i\//.test(u) ? u.replace(/^https:\/\/a\.espncdn\.com\/i\//, 'https://a.espncdn.com/combiner/i?img=/i/') + (s > 40 ? '&w=160&h=160' : '&w=80&h=80') : u;
const crest = (t, s) => { const c = /^[0-9a-f]{6}$/i.test(t.color || '') ? t.color : '444444', u = t.logo && /^https:/.test(t.logo) ? small(t.logo, s) : '', ok = loaded.has(u); return `<span class="crest${ok ? ' ok' : ''}" style="--s:${s || 24}px;--b:#${c};--f:${dk(c) ? '#111' : '#fff'}" aria-hidden="true"><span>${esc((t.abbr || t.name || '').slice(0, 3))}</span>${u ? `<img src="${esc(u)}" alt=""${ok ? ' decoding="sync"' : ' loading="lazy"'}>` : ''}</span>`; };
document.addEventListener('load', e => { const i = e.target; if (i.tagName === 'IMG' && i.parentNode.classList.contains('crest')) { i.parentNode.classList.add('ok'); loaded.add(i.getAttribute('src')); } }, true);
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);
const T = (d, o) => new Date(d).toLocaleString([], o), clock = d => T(d, { hour: 'numeric', minute: '2-digit' }), day = d => T(d, { weekday: 'short', month: 'short', day: 'numeric' });
const ago = t => { const s = Math.max(0, Math.round((Date.now() - new Date(t)) / 1000)); return s < 60 ? s + ' seconds ago' : s < 3600 ? Math.round(s / 60) + ' min ago' : s < 86400 ? Math.round(s / 3600) + ' h ago' : Math.round(s / 86400) + ' days ago'; };
const until = d => { const m = Math.max(0, Math.round((new Date(d) - Date.now()) / 60000)); if (m < 60) return m + ' min'; if (m < 1440) return Math.floor(m / 60) + ' h ' + m % 60 + ' min'; const n = Math.round((new Date(d).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return n === 1 ? 'Tomorrow' : n + ' days'; };
const dateFrom = d => { const t = new Date(); t.setHours(12, 0, 0, 0); t.setDate(t.getDate() + d); return t; };
let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 2600); }
const starBtn = (kind, id, name) => { const on = kind === 't' ? S.teams[id] : S.leagues[id]; return btn('star', ic('star'), 'ic star' + (on ? ' on' : ''), (on ? 'Remove ' : 'Add ') + name + (on ? ' from' : ' to') + ' favorites', `data-k="${kind}" data-id="${esc(id)}" data-n="${esc(name)}" aria-pressed="${!!on}"`); };
const fresh = r => r ? `<p class="fresh${r.stale ? ' old' : ''}" data-at="${r.at}" data-stale="${r.stale ? 1 : ''}">${freshText(r.at, r.stale)}</p>` : '';
const freshText = (at, st) => st ? 'No connection. Saved ' + ago(at) : Date.now() - at < 10e3 ? 'Updated just now' : 'Updated ' + ago(at);
const shown = new Set(); // matches the person chose to reveal in no-spoiler mode
const hid = e => S.spoiler && e.state !== 'pre' && !shown.has(e.id);
const rc = v => v >= 8.5 ? 'r5' : v >= 7.3 ? 'r4' : v >= 6.6 ? 'r3' : v >= 6 ? 'r2' : 'r1';
const lname = id => (LG[id] || {}).name || 'Other matches';

function statusText(e) {
  if (L.isOff(e)) return /postpon/i.test(e.status) ? 'PST' : /cancel/i.test(e.status) ? 'CAN' : 'Off';
  if (e.state === 'pre') return '';
  if (e.state === 'post') return e.h.pens != null && e.h.pens + e.a.pens ? 'Pens' : /AET|extra/i.test(e.status + e.statusName) ? 'AET' : 'FT';
  return /half ?time/i.test(e.status) ? 'HT' : e.clock || 'Live';
}
const seen = new Map(); // last score shown for each match, so a new goal can light up
const flash = e => { const k = (e.h.score || 0) + '-' + (e.a.score || 0), o = seen.get(e.id); if (e.state !== 'in') { seen.set(e.id, { k, t: 0 }); return false; } if (!o) { seen.set(e.id, { k, t: 0 }); return false; } if (o.k !== k) { o.k = k; o.t = Date.now(); } return Date.now() - o.t < 6000; };
function row(e, dated) {
  const live = e.state === 'in', off = L.isOff(e), hide = hid(e), pre = e.state === 'pre' || off, w = L.isStale(e) ? 'No data' : off ? e.status : e.timeOk ? clock(e.date) : 'TBC';
  const sc = pre ? w : hide ? 'Show' : `${e.h.score || 0} - ${e.a.score || 0}`, d = (e.h.score || 0) - (e.a.score || 0), b = (s, on) => on ? `<b>${esc(s)}</b>` : `<span>${esc(s)}</span>`, red = n => hide ? '' : '<i class="rc"></i>'.repeat(Math.min(n || 0, 3));
  return btn('match', `<span class="st">${dated === true ? esc(T(e.date, { month: 'short', day: 'numeric' })) : esc(statusText(e))}</span><span class="t hm">${red(e.h.red)}${b(e.h.name, !hide && e.state === 'post' && d > 0)}${crest(e.h)}</span><span class="s${pre ? ' tm' : ''}">${esc(sc)}</span><span class="t">${crest(e.a)}${b(e.a.name, !hide && e.state === 'post' && d < 0)}${red(e.a.red)}</span>`, 'row' + (live ? ' live' : '') + (live && !hide && flash(e) ? ' flash' : '') + (off ? ' off' : ''), '', `data-id="${e.id}"`);
}
const names = e => `${e.h.name} v ${e.a.name}`;

// ---- Where we are
let R = { p: 'matches' }, V = {}, seq = 0, timer = null;
const TABS = [['matches', 'Matches', 'matches'], ['team', '', 'team'], ['tables', 'Tables', 'tables'], ['news', 'News', 'news']];
function parse() { const [p, id, tab] = location.hash.slice(1).split('/'); return { p: p || 'matches', id, tab }; }
function go(p, id, tab, replace) { const h = '#' + [p, id, tab].filter(x => x != null && x !== '').join('/'); if (replace) { history.replaceState(null, '', h); route(); } else if (location.hash === h) { view.scrollTop = 0; route(); } else location.hash = h; }
const kept = new Map(), trail = []; let here = null;
function route() {
  const hash = location.hash || '#matches', old = R; R = parse(); const key = R.p + '/' + (R.id || ''), same = here === key;
  if (!same) {
    if (here) { kept.delete(here); kept.set(here, { V, y: view.scrollTop, at: Date.now() }); if (kept.size > 12) kept.delete(kept.keys().next().value); }
    const back = trail.length > 1 && trail[trail.length - 2] === key, k = kept.get(key), ok = k && Date.now() - k.at < 10 * 60e3 && !k.V.err; if (back) trail.pop(); else trail.push(key);
    V = ok ? k.V : {}; here = key; route.y = ok && back ? k.y : 0; route.warm = !!ok;
  }
  closeSheet(); endReplay(); const root = ['matches', 'team', 'tables', 'news'].includes(R.p) && !(R.p === 'team' && R.id && R.id !== S.main.id);
  $('#tabs').classList.toggle('sub', !root); nav();
  const P = PAGE[R.p] || PAGE.matches; if (!same) { view.classList.remove('scr'); if (route.warm && P.can()) { draw(); view.scrollTop = route.y; onScroll(); } else view.scrollTop = 0; }
  load(!same && !(route.warm && P.can()));
}
// The menu: a bar at the bottom of a phone, a side column on a computer (which also lists what you starred).
function nav() {
  const on = (p, id) => R.p === p && (id ? R.id === id : p !== 'team' || !R.id || R.id === S.main.id), cur = x => x ? 'aria-current="page"' : '';
  const teams = Object.entries(S.teams).filter(([id]) => id !== S.main.id).slice(0, 8), lgs = Object.keys(S.leagues).map(k => LGS[k]).filter(Boolean), pop = lgs.length ? lgs.slice(0, 10) : POP.slice(0, 6).map(k => LGS[k]).filter(Boolean);
  $('#tabs').innerHTML = '<p class="wx brand"><img src="icon.svg" alt="" width="34" height="34">Golazo Noir</p>' + TABS.map(([p, n, i]) => btn('tab', ic(i) + `<span>${esc(n || shortTeam())}</span>`, on(p) ? 'on' : '', '', `data-p="${p}" ${cur(on(p))}`)).join('')
    + [['search', 'Search'], ['settings', 'Settings', 'gear']].map(([p, n, i]) => btn('go', ic(i || p) + `<span>${n}</span>`, 'wx' + (on(p) ? ' on' : ''), '', `data-p="${p}" ${cur(on(p))}`)).join('')
    + (teams.length ? '<p class="wx cap">Your teams</p>' : '') + teams.map(([id, t]) => btn('team', crest({ name: t.name, logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/' + id + '.png' }, 24) + `<span>${esc(t.name)}</span>`, 'wx' + (on('team', id) ? ' on' : ''), '', `data-id="${id}" ${cur(on('team', id))}`)).join('')
    + `<p class="wx cap">${lgs.length ? 'Your competitions' : 'Competitions'}</p>` + pop.map(l => btn('league', `${l.logo ? `<img src="${esc(l.logo)}" alt="" width="24" height="24" class="lg">` : ''}<span>${esc(l.name)}</span>`, 'wx' + (on('league', l.slug) ? ' on' : ''), '', `data-id="${l.slug}" ${cur(on('league', l.slug))}`)).join('');
}
// On big screens, cards sit in two columns. Phones never get here.
const WIDE = matchMedia('(min-width:760px)'); WIDE.addEventListener('change', () => { if (V) draw(); });
function arrange() {
  view.dataset.p = R.p; view.dataset.t = R.p === 'team' ? TT[R.id || S.main.id] || 'over' : R.tab || ''; if (!WIDE.matches) return;
  const main = view.querySelector('main'), t = view.dataset.t; if (!main || R.p === 'news' || R.p === 'tables' || R.p === 'search' || R.p === 'match' && ['h2h', 'commentary', 'table'].includes(t) || t === 'bracket') return;
  const cs = [...main.children].filter(x => x.matches('.card:not(.lu),.hero,.btn')); if (cs.length < 2) return;
  const box = document.createElement('div'), [l, r] = [0, 1].map(() => box.appendChild(document.createElement('div'))); box.className = 'cols'; cs[0].before(box);
  const side = R.p === 'matches' ? x => x.matches('.hero,.sd') : R.p === 'team' && t === 'table' ? x => !x.querySelector('table') : null;
  if (side && cs.some(side) && !cs.every(side)) { box.classList.add('aside'); cs.forEach(x => (side(x) ? r : l).append(x)); return; }
  cs.forEach(x => l.append(x)); const hs = cs.map(x => x.offsetHeight + 16); let a = 0, b = 0; cs.forEach((x, i) => { if (a <= b) a += hs[i]; else { b += hs[i]; r.append(x); } });
}
const shortTeam = () => S.main.name.replace(/^Real (Madrid|Betis|Sociedad)$/, '$1').slice(0, 14);
const PAGE = {}, skeleton = '<main aria-label="Loading">' + '<div class="sk" style="height:132px"></div>' + '<div class="sk" style="height:230px"></div>'.repeat(3) + '</main>';
// The big match and team headers slide away; a small score bar takes their place.
function onScroll() { view.classList.toggle('scr', (R.p === 'match' || R.p === 'team') && view.scrollTop > 92); }
view.addEventListener('scroll', onScroll, { passive: true });
async function load(first) {
  const my = ++seq, P = PAGE[R.p] || PAGE.matches; clearTimeout(timer);
  if (first) view.innerHTML = '<div class="wrap">' + (P.head ? P.head() : '') + skeleton + '</div>', centre(true);
  try { await P.load(first ? 0 : 1); if (my !== seq) return; V.err = null; } catch (e) { if (my !== seq) return; V.err = e; console.warn(e); }
  draw(); if (my === seq) plan(P);
}
// Keeps the chosen day in the middle of the date strip.
function centre(always) { const ds = view.querySelector('.dates'), on = ds && ds.querySelector('.on'); if (!on || !always && centre.day === on.dataset.d) return; ds.scrollLeft = on.offsetLeft - ds.offsetLeft - ds.clientWidth / 2 + on.offsetWidth / 2; centre.day = on.dataset.d; }
function plan(P) { clearTimeout(timer); const s = P.every ? P.every() : 0; if (s && !document.hidden) timer = setTimeout(() => load(false), s * 1000); }
// Says what actually went wrong, so there is something to act on.
const why = e => navigator.onLine === false ? 'You look offline.' : e.code === 403 || e.code === 451 ? 'ESPN refused this connection. If you use a VPN, try turning it off.' : e.code === 504 ? 'Could not reach ESPN. Check your internet, or your VPN if you use one.' : e.code ? `ESPN had a problem (code ${esc(e.code)}). Try again in a minute.` : e.name === 'AbortError' ? 'ESPN took too long to answer.' : 'The reply could not be read.';
function draw() { const P = PAGE[R.p] || PAGE.matches, y = view.scrollTop, sx = [...view.querySelectorAll('.dates,.brk,.chips,.seg')].map(x => x.scrollLeft), f = document.activeElement && document.activeElement.id, had = view.querySelector('.dates');
  let h; try { h = V.err && !P.can() ? P.head() + `<div class="empty"><p class="b">Couldn't load this</p><p>${why(V.err)}</p><br>${btn('retry', 'Try again', 'btn', '', 'style="margin:auto"')}</div>` : P.draw(); } catch (e) { console.error(e); h = P.head() + `<div class="empty">Something went wrong showing this page.<br><br>${btn('retry', 'Try again', 'btn', '', 'style="margin:auto"')}</div>`; }
  view.innerHTML = '<div class="wrap">' + h + '</div>'; arrange(); view.scrollTop = y; view.querySelectorAll('.dates,.brk,.chips,.seg').forEach((x, i) => { if (sx[i] != null) x.scrollLeft = sx[i]; });
  const seg = view.querySelector('.seg .on'); if (seg) { const q = seg.parentNode, l = seg.offsetLeft - q.offsetLeft; if (l < q.scrollLeft + 20 || l + seg.offsetWidth > q.scrollLeft + q.clientWidth - 20) q.scrollLeft = l - (q.clientWidth - seg.offsetWidth) / 2; }
  centre(!had);
  if (f && $('#' + f)) { const i = $('#' + f); i.focus(); if (i.setSelectionRange && i.type !== 'date') i.setSelectionRange(i.value.length, i.value.length); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else if (!endReplay.on) load(false); });
setInterval(() => document.querySelectorAll('.fresh').forEach(f => f.textContent = freshText(+f.dataset.at, f.dataset.stale)), 5000);
const topbar = (title, right) => `<header class="top"><div class="bar"><h1>${title}</h1>${right || ''}</div>`;

// ---- Matches
let dayOff = 0, liveOnly = false;
PAGE.matches = {
  head() { const lab = d => d === 0 ? 'Today' : d === -1 ? 'Yesterday' : d === 1 ? 'Tomorrow' : day(dateFrom(d)); const r = []; for (let i = Math.min(-3, dayOff - 2); i <= Math.max(4, dayOff + 2); i++) if (Math.abs(i - dayOff) < 5 || Math.abs(i) < 2) r.push(i);
    const n = V.day && dayOff === 0 && V.forDay === 0 ? V.day.data.filter(e => e.state === 'in').length : 0; return topbar('Matches', btn('live', '<i class="dot"></i>Live' + (n ? ' ' + n : ''), 'pill lv' + (n ? ' some' : '') + (liveOnly ? ' on' : ''), '', `aria-pressed="${liveOnly}"`) + btn('cal', ic('cal'), 'ic', 'Pick a date') + btn('go', ic('search'), 'ic', 'Search', 'data-p="search"') + btn('go', ic('gear'), 'ic', 'Settings', 'data-p="settings"')) + `<div class="dates">${r.map(i => btn('day', lab(i), i === dayOff ? 'on' : '', '', `data-d="${i}"`)).join('')}</div></header>`; },
  can: () => V.day,
  async load(again) { const d = dayOff; const near = Math.abs(d) < 2, v = V;
    if (WIDE.matches && !again) D.team(S.main.id).then(async t => { const s = t.data.slug; if (!s) return; const g = (await D.table(s)).data.find(x => x.rows.some(q => q.id === S.main.id)); if (g) { v.side = { name: (LGS[s] || {}).name || '', rows: g.rows }; if (V === v && V.day) draw(); } }).catch(() => {});
    const [a, b, c] = await Promise.allSettled([D.day(dateFrom(d), again ? near ? 8 : 60 : near ? 5 : 300), D.fixtures(S.main.id), D.results(S.main.id)]);
    if (d !== dayOff) return; if (b.status === 'fulfilled') V.fx = b.value.data; if (c.status === 'fulfilled') V.rs = c.value.data;
    if (a.status === 'rejected') { V.day = V.forDay === d ? V.day : null; throw a.reason; } V.day = a.value; V.forDay = d; settle(V.day.data); if (V.rs) settle(V.rs); },
  every() { if (dayOff !== 0 || !V.day) return 0; const es = V.day.data; return es.some(e => e.state === 'in') ? 10 : es.some(e => e.state === 'pre' && new Date(e.date) - Date.now() < 15 * 60e3 && !L.isStale(e)) ? 30 : 180; },
  draw() {
    if (V.forDay !== dayOff) return this.head() + skeleton;
    let es = V.day.data; const mine = es.filter(e => S.teams[e.h.id] || S.teams[e.a.id]);
    let h = this.head() + '<main>';
    if (dayOff === 0 && !liveOnly || WIDE.matches) h += hero(dayOff === 0 && mine.find(e => e.h.id === S.main.id || e.a.id === S.main.id)) + (WIDE.matches && V.side && !S.spoiler ? tableCard({ name: V.side.name, rows: V.side.rows }, [S.main.id]).replace('class="card', 'class="card sd') : '');
    if (liveOnly) es = es.filter(e => e.state === 'in');
    const pred = `<section class="card">`;
    if (mine.length && !liveOnly) { const rest = mine.filter(e => dayOff !== 0 || !(e.h.id === S.main.id || e.a.id === S.main.id)); if (rest.length) h += `${pred}<h2><span>Your teams</span></h2>${rest.map(e => row(e)).join('')}</section>`; }
    const g = {}; es.forEach(e => (g[e.lid] = g[e.lid] || []).push(e));
    const rank = id => { const s = (LG[id] || {}).slug, i = POP.indexOf(s); return S.leagues[s] ? -100 + (i < 0 ? 50 : i) : i < 0 ? 999 : i; };
    const ids = Object.keys(g).sort((a, b) => rank(a) - rank(b) || lname(a).localeCompare(lname(b)));
    ids.forEach((id, n) => { const l = LG[id] || {}, k = l.slug || id, open = liveOnly || (S.open[k] != null ? S.open[k] : rank(id) < 999 || ids.length < 6), sorted = g[id].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.h.name.localeCompare(b.h.name)), lv = sorted.filter(e => e.state === 'in').length;
      h += `<section class="card"><h2>${btn('fold', `${l.logo ? `<img src="${esc(l.logo)}" alt="" loading="lazy">` : ''}<span style="flex:1">${esc(lname(id))}</span>${open ? '' : `<span class="mute sm">${lv ? lv + ' live' : sorted.length}</span>`}<span class="mute" style="width:20px;display:grid">${ic(open ? 'up' : 'down').replace('<svg', '<svg style="width:20px;fill:none;stroke:currentColor;stroke-width:2"')}</span>`, '', '', `data-k="${esc(k)}" data-o="${open ? 1 : ''}" aria-expanded="${open}"`)}${l.slug ? starBtn('l', l.slug, lname(id)) : ''}</h2>${open ? sorted.map(e => row(e)).join('') : ''}</section>`; });
    if (!ids.length) h += `<p class="empty">${liveOnly ? 'Nothing is live right now.' : 'No matches listed for this day.'}</p>`;
    return h + fresh(V.day) + '</main>'; }
};
// Floodlights in each team's colour, from both sides.
const glow = e => { const [h, a] = kits(tint(e)), t = c => 'color-mix(in srgb,' + c + ' 30%,transparent)'; return `background-image:radial-gradient(90% 120% at 0% 0%,${t(h)},transparent 62%),radial-gradient(90% 120% at 100% 0%,${t(a)},transparent 62%)`; };
function hero(e) {
  const nx = !e && (V.fx || []).filter(x => new Date(x.date) > Date.now() - 3 * 36e5 && x.state !== 'post').sort((a, b) => a.date < b.date ? -1 : 1)[0], last = (V.rs || []).filter(x => x.state === 'post' && x.done).sort((a, b) => a.date < b.date ? 1 : -1)[0]; e = e || nx; let h = '';
  if (e) { const hide = hid(e), pre = e.state === 'pre'; h += btn('match', `<span class="hd"><span>${esc(LG[e.lid] ? lname(e.lid) : 'Next match')}</span>${e.state === 'in' ? `<span class="livep${flash(e) ? ' flash' : ''}">${esc(statusText(e))} live</span>` : `<span class="mute">${pre ? until(e.date) : statusText(e)}</span>`}</span><span class="vs"><span>${crest(e.h, 46)}${esc(e.h.name)}</span><span class="big${pre || hide ? ' w' : ''}">${pre ? `${e.timeOk ? esc(clock(e.date)) : 'Time TBC'}<small>${esc(day(e.date))}</small>` : hide ? 'Show score' : `${e.h.score || 0} - ${e.a.score || 0}`}</span><span>${crest(e.a, 46)}${esc(e.a.name)}</span></span>`, 'hero', '', `data-id="${e.id}" style="${glow(e)}"`); }
  if (last && !(e && e.id === last.id)) h += `<section class="card sd"><h2><span>Last result</span></h2>${row(last)}</section>`;
  return h;
}

// ---- One match
PAGE.match = {
  head: () => `<header class="top"><div class="bar">${btn('back', ic('back'), 'ic', 'Back', 'style="margin-left:-12px"')}<h1 style="font-size:18px">Match</h1></div></header>`,
  can: () => V.m,
  async load(again) { const r = await D.match(R.id, again ? 6 : 10); V.r = r; V.m = r.data; V.R = L.rate(V.m); settle([V.m]); if (R.tab === 'table' || !V.tb) { V.tb = 1; const s = V.m.league.slug, v = V; if (s && !(LGS[s] || {}).cup) D.table(s).then(t => { v.tbl = t.data; if (V === v) draw(); }).catch(() => {}); }
    if (R.tab === 'h2h' && !V.h2h) { const v = V; D.meetings(V.m.h.id, V.m.a.id).then(x => { v.h2h = x; if (V === v) draw(); }).catch(() => { v.h2h = { data: [], bad: 1 }; if (V === v) draw(); }); } },
  every: () => !V.m ? 0 : V.m.state === 'in' ? 10 : V.m.state === 'pre' && new Date(V.m.date) - Date.now() < 75 * 60e3 && !L.isStale(V.m) ? 30 : 0,
  draw() {
    const m = V.m, tab = R.tab || 'summary', hide = hid(m), pre = m.state === 'pre' || L.isOff(m), tabs = [['summary', pre ? 'Preview' : 'Summary'], ['lineup', 'Lineup'], ['stats', 'Stats'], ['h2h', 'H2H'], ['table', 'Table'], ['commentary', 'Commentary']];
    const g = k => hide ? '' : m.timeline.filter(t => t.kind === 'goal' && t.side === k).map(t => `${esc(t.who.split(' ').slice(-1)[0])} ${esc(t.min)}${t.pen ? ' pen' : ''}${t.own ? ' og' : ''}`).join('<br>');
    const mid = pre ? L.isOff(m) ? m.status : clock(m.date) : hide ? 'v' : `${m.h.score || 0} - ${m.a.score || 0}`, st = m.state === 'in' ? (statusText(m) === 'HT' ? 'Half time' : statusText(m)) : m.h.pens != null && m.h.pens + m.a.pens ? `${m.h.pens}-${m.a.pens} on penalties` : m.status, goals = !pre && !hide && m.timeline.some(t => t.kind === 'goal');
    let h = `<header class="top mt"><div class="bar">${btn('back', ic('back'), 'ic', 'Back', 'style="margin-left:-12px"')}<div class="swap">${btn('league', `<span>${esc(LGS[m.league.slug] ? LGS[m.league.slug].name : m.league.name)}</span>`, 'lgn', '', `data-id="${esc(m.league.slug)}"`)}<div class="mini" aria-hidden="true">${crest(m.h, 26)}<b>${esc(mid)}</b>${crest(m.a, 26)}${m.state === 'in' && !hide ? `<span class="livep">${esc(statusText(m))}</span>` : ''}</div></div>${btn('spoil', ic(S.spoiler ? 'noeye' : 'eye'), 'ic', S.spoiler ? 'Turn off no-spoiler mode' : 'Turn on no-spoiler mode')}</div></header>
<section class="mh" style="${glow(m)}"><div class="vs">${btn('team', crest(m.h, 64) + esc(m.h.name), '', '', `data-id="${m.h.id}"`)}<span class="big${pre || hide ? ' w' : ''}${flash(m) && !hide ? ' flash' : ''}">${pre ? esc(mid) + `<small>${esc(day(m.date))}</small>` : hide ? 'Hidden' : `${esc(mid)}<small>${m.state === 'in' ? `<span class="livep">${esc(st)}</span>` : esc(st)}</small>`}</span>${btn('team', crest(m.a, 64) + esc(m.a.name), '', '', `data-id="${m.a.id}"`)}</div>${goals ? `<div class="gs"><span>${g('h')}</span>${ic('ball')}<span>${g('a')}</span></div>` : ''}</section>
<div class="seg stick">${tabs.map(([k, n]) => btn('mtab', n, k === tab ? 'on' : '', '', `data-t="${k}" ${k === tab ? 'aria-current="true"' : ''}`)).join('')}</div><main>`;
    if (hide && tab !== 'table' && tab !== 'h2h') return h + `<div class="card pad ctr" style="display:grid;gap:14px"><p class="b" style="font-size:20px">Score hidden</p><p class="mute">No-spoiler mode is on.${worth(m)}</p>${btn('reveal', 'Show this match', 'btn go')}</div></main>`;
    return h + M[tab](m) + fresh(V.r) + '</main>'; }
};
const worth = e => { const w = L.worthIt(e); return w ? ' Worth watching: ' + ['skip it', 'quiet', 'decent', 'very good', 'must watch'][w - 1] + '.' : ''; };
const formRow = (t, f) => f && f.length ? `<div class="li">${crest(t, 30)}<span class="x">${esc(t.name)}</span><span class="form">${f.map(g => `<i class="${/^[WDL]$/.test(g.r) ? g.r : 'D'}" title="${esc(g.score + ' ' + g.vs + ' ' + g.opp)}">${esc(g.r)}</i>`).join('')}</span></div>` : '';
const ytube = m => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${m.h.full} ${m.a.full} highlights ${T(m.date, { month: 'long', year: 'numeric' })}`);
const M = {
  summary(m) {
    let h = ''; const p = S.preds[m.id];
    if (m.state === 'pre' && !L.isOff(m)) {
      if (L.isStale(m)) h += `<div class="card pad">Kick-off time has passed, but the scores service hasn't started this match. Small friendlies sometimes never update.</div>`;
      const ap = L.appPick(m), q = p || { h: 1, a: 1 }, lock = new Date(m.date) < Date.now();
      h += `<section class="card pad" style="display:grid;gap:12px"><h2 class="in">Predict the score</h2>${['h', 'a'].map(k => `<div class="step"><span>${esc(m[k].name)}</span>${btn('pred', '−', '', 'Lower ' + m[k].name, `data-s="${k}" data-v="-1" ${lock ? 'disabled' : ''}`)}<output>${q[k]}</output>${btn('pred', '+', '', 'Raise ' + m[k].name, `data-s="${k}" data-v="1" ${lock ? 'disabled' : ''}`)}</div>`).join('')}
<p class="sm mute">${p ? `Saved. The app picks ${ap.h}-${ap.a}, based on points per game.` : lock ? 'Predictions close at kick-off.' : 'Tap + or − to save your pick. 3 points for the exact score, 1 for the right result.'}</p>${p || lock ? '' : btn('pred', 'Save 1-1', 'btn', '', 'data-s="h" data-v="0"')}</section>`;
    } else {
      const c = L.catchUp(m); if (c.length) h += `<section class="card pad" style="display:grid;gap:6px;background:#16241c"><h2 class="in">Catch me up</h2>${c.map(x => `<p>${esc(x)}</p>`).join('')}</section>`;
      if (p && m.state === 'post') { const n = L.points(p, { h: m.h.score, a: m.a.score }); h += `<div class="card pad">You predicted ${p.h}-${p.a}: <b>${n} ${n === 1 ? 'point' : 'points'}</b></div>`; }
      if (m.timeline.length) h += `<section class="card"><h2><span>Key events</span></h2>${timeline(m)}</section>`;
      if (m.shots.length > 2) h += `<section class="card"><h2><span>Momentum</span></h2>${momentum(m)}</section>`;
      const b = L.best(m, V.R); if (b) h += `<section class="card"><h2><span>${m.state === 'in' ? 'Best so far' : 'Player of the match'}</span></h2>${btn('player', `<span class="rt ${rc(b.r)}">${b.r.toFixed(1)}</span><span class="x b">${esc(b.name)}<small>${esc(m[b.side].name)}. Tap to see why.</small></span>`, 'li', '', `data-id="${b.id}"`)}</section>`;
    }
    if (m.state === 'pre' && !S.spoiler) {
      const g = V.tbl && V.tbl.find(x => x.rows.some(q => q.id === m.h.id) && x.rows.some(q => q.id === m.a.id)); if (g) { const [x, y] = [m.h.id, m.a.id].map(i => g.rows.find(q => q.id === i)), per = (v, n) => n ? v / n : 0, cmp = (n, p, q, f, low) => bar2(n, p, q, f, m, low);
        h += `<section class="card"><h2><span>How they compare</span></h2>${cmp('League position', x.rank, y.rank, ord, true)}${cmp('Points', x.pts, y.pts)}${cmp('Goals per match', per(x.gf, x.gp), per(y.gf, y.gp), v => v.toFixed(1))}${cmp('Conceded per match', per(x.ga, x.gp), per(y.ga, y.gp), v => v.toFixed(1), true)}</section>`; }
      if (m.watch.length) h += `<section class="card"><h2><span>Players to watch</span></h2>${m.watch.map(w => `<div class="li">${crest(m[w.side], 30)}<span class="x b">${esc(w.who)}<small>${esc(m[w.side].name)}</small></span><span class="nums"><span>${w.gp}<small>games</small></span><span>${w.g}<small>goals</small></span><span>${w.as}<small>assists</small></span></span></div>`).join('')}</section>`;
    }
    if (m.tv.length && m.state !== 'post') h += `<section class="card"><h2><span>Where to watch</span></h2><p class="tvs">${m.tv.map(t => `<span>${esc(t)}</span>`).join('')}</p><p class="sm mute" style="padding:0 14px 14px">US channels, as listed by ESPN.</p></section>`;
    const f = formRow(m.h, m.last5.h) + formRow(m.a, m.last5.a); if (f) h += `<section class="card"><h2><span>Last five matches</span></h2>${f}</section>`;
    if (m.state !== 'pre') { const ls = [...m.videos.slice(0, 5).map(v => [v.title, 'Video on ESPN', v.url]), m.article && [m.article.title, 'Match report on ESPN', m.article.url], ['Search highlights', 'YouTube', ytube(m)]].filter(Boolean);
      h += `<section class="card"><h2><span>Watch and read</span></h2>${ls.map(l => `<a class="li" href="${esc(l[2])}" target="_blank" rel="noopener"><span class="x b">${esc(l[0])}<small>${esc(l[1])}</small></span></a>`).join('')}</section>`; }
    if (m.venue) h += `<p class="ctr mute sm">${esc(m.venue)}</p>`;
    return h; },
  lineup(m) {
    const T = m.teams; if (!T.h || !T.h.players.some(p => p.start)) return '<p class="empty">Lineups usually appear about an hour before kick-off.</p>';
    const ev = p => { const t = m.timeline, y = t.some(x => x.kind === 'yellow' && x.who === p.name), r = t.some(x => x.kind === 'red' && x.who === p.name), g = p.st.totalGoals || 0, a = p.st.goalAssists || 0, off = t.find(x => x.kind === 'sub' && x.other === p.name); return { l: (r ? '<i class="rc"></i>' : y ? '<i class="rc yc"></i>' : '') + (off ? `<span class="off">${esc(off.min)}</span>` : ''), r: (g ? `<i class="gl">${ic('ball')}${g > 1 ? g : ''}</i>` : '') + (a ? `<i>${a > 1 ? a : ''}A</i>` : '') }; };
    const shirt = (p, t) => { const r = V.R[p.id], c = /^[0-9a-f]{6}$/i.test(t.color) ? t.color : '444444', f = dk(c) ? '#0a0f0c' : '#fff', e = ev(p); return btn('player', `${e.l ? `<span class="tag">${e.l}</span>` : ''}${e.r ? `<span class="tag r">${e.r}</span>` : ''}<svg viewBox="0 0 46 40" aria-hidden="true"><path d="M15 2 2 9l4 11 6-2v20h22V18l6 2 4-11-13-7q-8 6-16 0z" fill="#${c}" stroke="#ffffff" stroke-opacity=".55"/><text x="23" y="26" text-anchor="middle" font-size="14" font-weight="800" fill="${f}">${esc(p.n)}</text></svg><span class="nm">${esc(p.short)}</span>${r && !r.short ? `<span class="rt ${rc(r.r)}" style="height:19px;min-width:32px;font-size:12.5px;border-radius:6px">${r.r.toFixed(1)}</span>` : ''}`, '', '', `data-id="${p.id}"`); };
    const bar = (t, x) => `<div class="h2" style="background:var(--card2)">${crest(t)}<span style="flex:1">${esc(t.name)}</span><span class="mute">${esc(x.formation)}</span></div>`;
    const rows = k => L.lines(T[k].players.filter(p => p.start), T[k].formation), line = (r, t, flip) => `<div class="pl">${(flip ? [...r].reverse() : r).map(p => shirt(p, t)).join('')}</div>`;
    const bench = k => { const s = T[k].players.filter(p => !p.start); return s.length ? `<section class="card"><h2><span>${esc(m[k].name)} bench</span></h2>${s.sort((a, b) => b.in - a.in).map(p => { const r = V.R[p.id], on = m.timeline.find(x => x.kind === 'sub' && x.who === p.name); return btn('player', `<span class="n">${esc(p.n)}</span><span class="x${p.in ? ' b' : ' mute'}">${esc(p.name)}${on ? `<small>On ${esc(on.min)} for ${esc(on.other)}</small>` : ''}</span>${r && !r.short ? `<span class="rt ${rc(r.r)}">${r.r.toFixed(1)}</span>` : ''}`, 'li', '', `data-id="${p.id}"`); }).join('')}</section>` : ''; };
    return `<section class="card lu">${bar(m.h, T.h)}<div class="pitch">${rows('h').map(r => line(r, m.h, true)).join('')}<div class="hw"></div>${T.a ? rows('a').reverse().map(r => line(r, m.a)).join('') : ''}</div>${T.a ? bar(m.a, T.a) : ''}</section>${m.state !== 'pre' ? '<p class="mute sm" style="padding:0 6px">Ratings are this app\'s own. Tap a player to see how theirs adds up, and to add yours.</p>' : ''}${bench('h')}${T.a ? bench('a') : ''}`; },
  stats(m) {
    const s = m.stat; if (!s.h || !s.a || m.state === 'pre') return '<p class="empty">Stats appear once the match starts.</p>';
    const half = V.half || 0, sh = m.shots.filter(x => !half || x.half === half), pos = sh.filter(x => x.x != null), x = { h: 0, a: 0 }; m.shots.forEach(q => x[q.side] += q.xg);
    const [ch, ca] = kits(m); let h = '';
    if (m.shots.some(q => q.x != null)) h += `<section class="card"><h2><span>Shot map</span></h2><div class="chips" style="padding-top:0">${['All', '1st half', '2nd half'].map((n, i) => btn('half', n, 'pill' + (half === i ? ' on' : ''), '', `data-h="${i}" aria-pressed="${half === i}"`)).join('')}</div><svg data-a="map" viewBox="0 0 360 236" style="width:100%;display:block;background:#123822;cursor:pointer" role="img" aria-label="Shot map"><g fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.5"><rect x="6" y="6" width="348" height="224"/><path d="M180 6v224M6 51h55v134H6M354 51h-55v134h55M6 88h18v60H6M354 88h-18v60h18"/><circle cx="180" cy="118" r="30"/></g>${pos.map((q, i) => { const X = q.side === 'h' ? 354 - (100 - q.x) * 3.48 : 6 + (100 - q.x) * 3.48, Y = q.side === 'h' ? 230 - q.y * 2.24 : 6 + q.y * 2.24, c = q.side === 'h' ? ch : ca, r = 4 + Math.sqrt(q.xg) * 9; return `<circle data-i="${m.shots.indexOf(q)}" cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="${r.toFixed(1)}" fill="${c}" fill-opacity="${q.goal ? 1 : q.on ? .45 : 0}" stroke="${c}" stroke-width="1.8" />`; }).join('')}</svg><p class="pad sm mute">Bigger means a better chance. Solid is a goal, shaded was on target. ${esc(m.h.name)} attack right. Tap any shot.</p></section>`;
    const v = (k, n) => L.num(s[k][n]), has = m.shots.some(q => q.x != null);
    [['Top stats', [['Possession', 'possessionPct', '%'], ['Expected goals, our estimate', null], ['Shots', 'totalShots'], ['Shots on target', 'shotsOnTarget'], ['Corners', 'wonCorners']]], ['Passing', [['Passes', 'totalPasses'], ['Accurate passes', 'accuratePasses'], ['Crosses', 'totalCrosses'], ['Long balls', 'totalLongBalls']]], ['Defending', [['Tackles', 'totalTackles'], ['Interceptions', 'interceptions'], ['Clearances', 'totalClearance'], ['Blocked shots', 'blockedShots'], ['Saves', 'saves']]], ['Discipline', [['Fouls', 'foulsCommitted', '', 1], ['Offsides', 'offsides', '', 1], ['Yellow cards', 'yellowCards', '', 1], ['Red cards', 'redCards', '', 1]]]].forEach(([t, l]) => { const b = l.map(([n, k, u, low]) => k ? s.h[k] == null ? '' : bar2(n, v('h', k), v('a', k), u ? q => Math.round(q) + u : null, m, low) : has ? bar2(n, x.h, x.a, q => q.toFixed(2), m) : '').join(''); if (b) h += `<section class="card"><h2><span>${t}</span></h2>${b}</section>`; });
    return h; },
  commentary(m) {
    if (!m.com.length) return '<p class="empty">No commentary for this match.</p>'; const all = V.all, K = /Goal|Penalty|Card|Substitution|Half|Kickoff|Woodwork|VAR/i, sideless = m.com.slice().reverse().filter(c => all || K.test(c.type) && !/Goal Kick/i.test(c.type) || /^(Goal!|VAR|Penalty|First Half|Second Half|Match ends|Half)/i.test(c.text));
    return `<div class="chips" style="padding:0">${btn('com', 'Key moments', 'pill' + (all ? '' : ' on'), '', `data-v="" aria-pressed="${!all}"`)}${btn('com', 'Everything', 'pill' + (all ? ' on' : ''), '', `data-v="1" aria-pressed="${!!all}"`)}</div><section class="card">${sideless.map(c => `<div class="com${/^Goal!|Goal!/.test(c.text) ? ' key' : ''}"><b>${esc(c.min)}</b><span>${esc(c.text)}</span></div>`).join('') || '<p class="empty">Nothing big yet.</p>'}</section>`; },
  h2h(m) {
    const x = V.h2h; if (!x) return skeleton; const l = x.data.filter(e => e.id !== m.id), w = { h: 0, d: 0, a: 0 }; l.forEach(e => { const H = e.h.id === m.h.id ? e.h : e.a, A = H === e.h ? e.a : e.h, d = (H.score || 0) - (A.score || 0); w[d > 0 ? 'h' : d < 0 ? 'a' : 'd']++; });
    if (!l.length) return `<p class="empty">${x.bad ? 'Past meetings could not be loaded.' : 'These teams have not met in the last three seasons.'}</p>`; if (S.spoiler) return '<p class="empty">Hidden while no-spoiler mode is on.</p>';
    return `<section class="card"><div class="tiles"><div><b>${w.h}</b>${esc(m.h.name)} won</div><div><b>${w.d}</b>draws</div><div><b>${w.a}</b>${esc(m.a.name)} won</div></div></section><section class="card"><h2><span>Past meetings</span></h2>${l.map(e => `<p class="yr">${esc(T(e.date, { month: 'long', day: 'numeric', year: 'numeric' }))}, ${esc(lname(e.lid))}</p>${row(e)}`).join('')}</section><p class="ctr mute sm">From this season and the two before it.</p>`; },
  table(m) { const t = V.tbl || null; if (t && t.length) { const g = t.filter(x => x.rows.some(r => r.id === m.h.id || r.id === m.a.id)); return (g.length ? g : t).map(x => tableCard(x, [m.h.id, m.a.id], false, true)).join(''); }
    return m.tables.length ? m.tables.map(x => tableCard({ name: x.name, rows: x.rows.map((r, i) => ({ ...r, rank: i + 1 })) }, [m.h.id, m.a.id])).join('') : '<p class="empty">No table for this competition.</p>'; }
};
// Team colours that stay readable on black and apart from each other.
function kits(m) {
  const rgb = c => [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16) || 0), far = (p, q) => Math.hypot(...rgb(p).map((v, i) => v - rgb(q)[i])), lum = c => { const [r, g, b] = rgb(c); return r * .3 + g * .59 + b * .11; };
  const fix = c => { c = /^#[0-9a-f]{6}$/i.test(c) ? c : '#8a9296'; for (let i = 0; i < 6 && lum(c) < 85; i++) c = '#' + rgb(c).map(v => Math.round(v + (255 - v) * .2).toString(16).padStart(2, '0')).join(''); return c; };
  const h = fix('#' + m.h.color); let a = fix('#' + m.a.color); if (far(h, a) < 110) a = fix('#' + m.a.alt); if (far(h, a) < 110) a = far(h, '#ffd84a') > 110 ? '#ffd84a' : '#ffffff'; return [h, a];
}
// Fixture lists come without colours, so look those two teams up once.
const TC = {}; function tint(e) { for (const t of [e.h, e.a]) { if (t.color !== '444444') continue; if (TC[t.id]) { t.color = TC[t.id].color; t.alt = TC[t.id].alt || t.alt; } else if (TC[t.id] == null && +t.id > 0) { TC[t.id] = 0; D.team(t.id).then(x => { TC[t.id] = x.data; draw(); }).catch(() => {}); } } return e; }
function momentum(m) {
  const b = L.momentum(m), mx = Math.max(1.5, ...b.flatMap(x => [x.h, x.a])), [ch, ca] = kits(m), n = Math.max(18, b.length), w = 336 / n, goals = m.timeline.filter(t => t.kind === 'goal'), X = q => 12 + Math.min(n * 5, q) / 5 * w;
  return `<svg viewBox="0 0 360 116" style="width:100%;display:block" role="img" aria-label="Attacking pressure through the match">${b.map((x, i) => `<rect x="${(12 + i * w + 1).toFixed(1)}" y="${(56 - x.h / mx * 38).toFixed(1)}" width="${(w - 2).toFixed(1)}" height="${(x.h / mx * 38).toFixed(1)}" rx="2" fill="${ch}"/><rect x="${(12 + i * w + 1).toFixed(1)}" y="58" width="${(w - 2).toFixed(1)}" height="${(x.a / mx * 38).toFixed(1)}" rx="2" fill="${ca}"/>`).join('')}<path d="M12 57h336" stroke="#5a6265"/><path d="M180 10v94" stroke="#5a6265" stroke-dasharray="3 3"${n > 18 ? ' opacity="0"' : ''}/>${goals.map(g => `<circle cx="${X(g.m).toFixed(1)}" cy="${g.side === 'h' ? 9 : 107}" r="6" fill="#fff"/><circle cx="${X(g.m).toFixed(1)}" cy="${g.side === 'h' ? 9 : 107}" r="2.5" fill="#000"/>`).join('')}</svg><p class="sm mute keys"><span class="k" style="--c:${ch}">${esc(m.h.name)}</span><span class="k" style="--c:${ca}">${esc(m.a.name)}</span><span>White dots are goals</span></p>`;
}
function timeline(m) {
  const subs = m.timeline.filter(t => t.kind === 'sub').length, last = n => n.split(' ').slice(-1)[0];
  return m.timeline.filter(t => V.subs || t.kind !== 'sub').map(t => { if (t.kind === 'ht') return '<div class="ht">Half time</div>'; const g = t.kind === 'goal', body = g ? `<b>${esc(t.who)}</b><small>${t.own ? 'Own goal' : t.pen ? 'Penalty' : t.other ? 'Assist: ' + esc(t.other) : 'Goal'}</small>` : t.kind === 'sub' ? `<span class="up">${esc(t.who)}</span><small>for ${esc(last(t.other))}</small>` : t.kind === 'penmiss' ? `${esc(t.who)}<small>Penalty missed</small>` : esc(t.who);
    const mark = g ? ic('ball') : t.kind === 'sub' || t.kind === 'penmiss' ? '' : `<i class="rc${t.kind === 'yellow' ? ' yc' : ''}"></i>`, s = g && !t.own ? m.shots.findIndex(q => q.goal && q.x != null && q.who === t.who && q.min === t.min) : -1, rp = s >= 0 ? btn('replay', ic('cube') + '3D replay', 'pill rp', '', `data-i="${s}"`) : '', me = `<span class="bd">${body}</span>${mark}`;
    return `<div class="ev${g ? ' goal' : ''}"><span class="l">${t.side === 'h' ? me : rp}</span><span class="m">${esc(t.min)}${g ? `<b>${esc(t.score)}</b>` : ''}</span><span class="r">${t.side === 'a' ? me : rp}</span></div>`; }).join('') + (subs ? btn('subs', V.subs ? 'Hide substitutions' : `Show ${subs} substitution${subs === 1 ? '' : 's'}`, 'li b more') : '');
}
// One comparison bar. The better side's number is highlighted.
function bar2(n, a, b, f, m, low) { f = f || (v => v); const [ch, ca] = kits(m), t = a + b, win = a === b ? '' : (a > b) !== !!low ? 'h' : 'a', p = c => ` style="background:${c};color:${dk(c.slice(1)) ? '#07150d' : '#fff'}"`; return `<div class="stat"><b><em${win === 'h' ? p(ch) : ''}>${f(a)}</em></b><span>${n}</span><b><em${win === 'a' ? p(ca) : ''}>${f(b)}</em></b>${f === ord ? '' : `<i><u style="width:${t ? 100 * a / t : 50}%;background:${ch}"></u><u style="flex:1;background:${ca}"></u></i>`}</div>`; }
function tableCard(g, me, moved, full) {
  return `<section class="card">${g.name ? `<h2><span>${esc(g.name)}</span></h2>` : ''}<table class="${full ? 'full' : ''}"><thead><tr><th></th><th>Team</th><th>P</th>${full ? '<th>W</th><th>D</th><th>L</th>' : ''}<th>GD</th><th>Pts</th></tr></thead><tbody>${g.rows.map(r => `<tr class="${me.includes(r.id) ? 'me' : ''}"><td style="--z:${r.note && /^#[0-9a-f]{6}$/i.test(r.note.c) ? r.note.c : 'transparent'}">${r.rank}</td><td>${btn('team', `${r.logo ? crest(r) : ''}<span>${esc(r.name)}${moved && r.was !== r.rank ? ` <span class="${r.rank < r.was ? 'up' : 'dn'} sm">${r.rank < r.was ? 'up' : 'down'} ${Math.abs(r.was - r.rank)}</span>` : ''}</span>`, 't', '', `data-id="${r.id}"`)}</td><td>${esc(r.gp)}</td>${full ? `<td>${r.w}</td><td>${r.d}</td><td>${r.l}</td>` : ''}<td>${typeof r.gd === 'number' && r.gd > 0 ? '+' : ''}${esc(r.gd)}</td><td><b>${esc(r.pts)}</b></td></tr>`).join('')}</tbody></table>${legend(g.rows)}</section>`;
}
const legend = rows => { const o = {}; rows.forEach(r => { if (r.note && r.note.t && /^#[0-9a-f]{6}$/i.test(r.note.c)) o[r.note.t] = r.note.c; }); const e = Object.entries(o); return e.length ? `<p class="pad sm mute" style="display:grid;gap:5px">${e.map(([t, c]) => `<span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c};margin-right:8px"></i>${esc(t)}</span>`).join('')}</p>` : ''; };

// ---- Player card
function player(id) {
  const m = V.m; let p, k; for (const s of ['h', 'a']) { const f = ((m.teams[s] || {}).players || []).find(x => x.id === id); if (f) { p = f; k = s; } } if (!p) return;
  const r = V.R[id], d = S.diary[m.id] || {}, mine = (d.r || {})[id], st = p.st, sh = m.shots.filter(x => x.who === p.name), row1 = (n, v) => v ? `<span>${n}<b>${v}</b></span>` : '';
  sheet(`<div class="shd">${r && !r.short ? `<span class="rt ${rc(r.r)}" style="height:52px;min-width:64px;font-size:26px;border-radius:14px">${r.r.toFixed(1)}</span>` : ''}<h2>${esc(p.name)}<small>${esc(m[k].name)}, number ${esc(p.n)}${r ? `, ${r.mins} minutes` : ''}</small></h2>${btn('close', ic('x'), 'ic', 'Close')}</div>
${r ? `${r.limited ? '<p class="sm note">Limited data. The free feed has no passes or tackles for each player, so this rating leans on the team\'s result.</p>' : ''}<section><h3 class="b">${r.short ? 'Played too little to rate' : 'Why this rating'}</h3>${r.short ? '' : `<div class="why" style="margin-top:6px"><span>Everyone starts with<b>${r.base.toFixed(2)}</b></span>${r.why.map(([n, v]) => `<span>${esc(n)}<b class="${v < 0 ? 'q' : 'p'}">${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(2)}</b></span>`).join('')}</div>`}</section>
<div class="step"><span>Your rating</span>${btn('mine', '−', '', 'Lower your rating', `data-id="${id}" data-v="-0.5"`)}<output>${mine ? mine.toFixed(1) : '–'}</output>${btn('mine', '+', '', 'Raise your rating', `data-id="${id}" data-v="0.5"`)}</div>` : '<p class="mute">Not played yet.</p>'}
${r ? `<section><h3 class="b">Numbers</h3><div class="why" style="margin-top:6px">${row1('Goals', st.totalGoals)}${row1('Assists', st.goalAssists)}${row1('Shots', st.totalShots)}${row1('On target', st.shotsOnTarget)}${sh.length && sh.some(x => x.x != null) ? row1('Expected goals, our estimate', sh.reduce((t, x) => t + x.xg, 0).toFixed(2)) : ''}${row1('Chances created', m.shots.filter(x => x.assist === p.name).length)}${row1('Saves', st.saves)}${row1('Fouls won', st.foulsSuffered)}${row1('Fouls', st.foulsCommitted)}${row1('Offsides', st.offsides)}</div></section>` : ''}
<a class="btn" href="https://www.fotmob.com/matches" target="_blank" rel="noopener">Open FotMob to compare</a>`);
}
function season(id) {
  const p = (V.sq || []).find(x => x.id === id); if (!p) return; const s = p.st || {}, gk = /keeper/i.test(p.pos), l = (LGS[V.t.slug] || {}).name || 'League', line = (n, v) => v ? `<span>${n}<b>${v}</b></span>` : '';
  sheet(`<div class="shd">${crest(V.t, 44)}<h2>${esc(p.name)}<small>${esc([p.pos, p.n && 'number ' + p.n, p.age && p.age + ' years old', p.from].filter(Boolean).join(', '))}</small></h2>${btn('close', ic('x'), 'ic', 'Close')}</div>
${p.inj ? `<p class="sm note">${esc(p.inj)}</p>` : ''}${s.appearances ? `<div class="tiles rnd">${gk ? `<div><b>${s.appearances}</b>games</div><div><b>${s.saves || 0}</b>saves</div><div><b>${s.goalsConceded || 0}</b>conceded</div>` : `<div><b>${s.appearances}</b>games</div><div><b>${s.totalGoals || 0}</b>goals</div><div><b>${s.goalAssists || 0}</b>assists</div>`}</div><div class="why">${line('Came off the bench', s.subIns)}${line('Shots', s.totalShots)}${line('Shots on target', s.shotsOnTarget)}${s.totalGoals && s.totalShots ? line('Shots needed per goal', (s.totalShots / s.totalGoals).toFixed(1)) : ''}${line('Fouls won', s.foulsSuffered)}${line('Fouls', s.foulsCommitted)}${line('Offsides', s.offsides)}${line('Yellow cards', s.yellowCards)}${line('Red cards', s.redCards)}</div><p class="sm mute">${esc(l)}, this season.</p>` : `<p class="mute">No ${esc(l)} appearances yet this season.</p>`}`);
}
function sheet(h) { const s = $('#sheet'), i = s.firstChild, y = i && !s.hidden ? i.scrollTop : 0; s.innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; s.hidden = false; s.firstChild.scrollTop = y; }
function closeSheet() { const s = $('#sheet'); const was = !s.hidden; s.hidden = true; s.innerHTML = ''; return was; }

// ---- Team hub
const TT = {}; // open tab for each team
PAGE.team = {
  head() { const me = !R.id || R.id === S.main.id, t = V.t || (me ? S.main : { name: 'Team' }); return topbar(`<span class="ttl">${t.logo ? crest(t, 30) : ''}${esc(t.name)}</span>`, me ? btn('go', ic('gear'), 'ic', 'Settings', 'data-p="settings"') : starBtn('t', R.id, t.name)).replace('<div class="bar">', '<div class="bar">' + (R.id && !me ? btn('back', ic('back'), 'ic', 'Back', 'style="margin-left:-12px"') : '')) + `<div class="seg">${[['over', 'Overview'], ['games', 'Matches'], ['table', 'Table'], ['squad', 'Squad']].map(([k, n]) => btn('ttab', n, k === (TT[R.id || S.main.id] || 'over') ? 'on' : '', '', `data-t="${k}"`)).join('')}</div></header>`; },
  can: () => V.t,
  async load() { const id = R.id || S.main.id; let t, bad = null; try { t = (await D.team(id)).data; } catch (e) { if (id !== S.main.id) throw e; bad = e; t = { ...S.main, full: S.main.name, logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/' + id + '.png', color: '444444' }; } const [f, r, tb, sc, sq] = await Promise.allSettled([D.fixtures(id), D.results(id), t.slug ? D.table(t.slug) : Promise.reject(), t.slug ? D.scorers(t.slug) : Promise.reject(), t.slug ? D.squad(t.slug, id) : Promise.reject()]);
    if (bad && [f, r, tb, sc, sq].every(x => x.status === 'rejected')) throw bad; V.t = t; // an error is better than an empty page
    const v = x => x.status === 'fulfilled' ? x.value.data : null; V.fx = v(f) || []; V.rs = (v(r) || []).filter(e => e.state === 'post' && e.done).sort((a, b) => a.date < b.date ? 1 : -1); V.tb = v(tb); V.sc = v(sc); V.sq = v(sq); settle(V.rs);
    if (V.tb && !(LGS[t.slug] || {}).cup && !V.games) { const nx = V.fx.find(e => (e.slug || (LG[e.lid] || {}).slug) === t.slug); if (nx) { const c = new Date(nx.date), a = new Date(+c - 2 * 864e5), b = new Date(+c + 2 * 864e5); D.range(t.slug, a, b).then(g => { V.games = g.data.filter(e => e.state === 'pre'); if (R.p === 'team') draw(); }).catch(() => {}); } } },
  draw() {
    const t = V.t, id = t.id, me = id === S.main.id, g = V.tb && V.tb.find(x => x.rows.some(r => r.id === id)), nx = V.fx.filter(e => new Date(e.date) > Date.now() - 3 * 36e5).sort((a, b) => a.date < b.date ? -1 : 1), last5 = V.rs.filter(e => e.stage !== '2026-club-friendly').slice(0, 5);
    const res = e => { const [u, o] = e.h.id === id ? [e.h, e.a] : [e.a, e.h]; return u.score > o.score ? 'W' : u.score < o.score ? 'L' : u.winner ? 'W' : o.winner ? 'L' : 'D'; };
    const tab = TT[id] || 'over', all = V.rs.filter(e => e.h.score != null); let h = this.head() + '<main>';
    if (tab === 'over') {
      if (nx[0]) { const e = nx[0]; h += btn('match', `<span class="hd"><span>${esc(LG[e.lid] ? lname(e.lid) : 'Next match')}</span>${e.state === 'in' ? '<span class="livep">Live</span>' : `<span class="mute">${until(e.date)}</span>`}</span><span class="vs"><span>${crest(e.h, 56)}${esc(e.h.name)}</span><span class="big w">${e.timeOk ? esc(clock(e.date)) : 'Time TBC'}<small>${esc(day(e.date))}</small></span><span>${crest(e.a, 56)}${esc(e.a.name)}</span></span>`, 'hero', '', `data-id="${e.id}" style="${glow(e)}"`); }
      if (g && !S.spoiler) { const r = g.rows.find(x => x.id === id), top = g.rows[0], gap = r.rank === 1 ? r.pts - (g.rows[1] || r).pts : top.pts - r.pts; h += `<section class="card"><div class="tiles"><div><b>${ord(r.rank)}</b>${esc((LGS[t.slug] || {}).name || 'League')}</div><div><b>${r.pts}</b>points</div><div><b>${gap}</b>${r.rank === 1 ? 'points clear' : 'behind ' + esc(top.name)}</div></div>${btn('ttab', 'See the table and try "What if?"', 'li b more', '', 'data-t="table"')}</section>`; }
      if (last5.length && !S.spoiler) h += `<section class="card"><h2><span>Form</span></h2><div class="run">${last5.slice().reverse().map(e => { const o = e.h.id === id ? e.a : e.h; return btn('match', `${crest(o, 34)}<i class="${res(e)}">${e.h.score}-${e.a.score}</i><small>${esc(T(e.date, { month: 'short', day: 'numeric' }))}</small>`, '', `${names(e)}, ${e.h.score}-${e.a.score}`, `data-id="${e.id}"`); }).join('')}</div></section>`;
      const pl = (V.sq || []).filter(p => p.st), lead = (n, k) => { const l = pl.filter(p => p.st[k]).sort((a, b) => b.st[k] - a.st[k]).slice(0, 3); return l.length ? `<div><h3>${n}</h3>${l.map(p => btn('sp', `<span>${esc(p.name)}</span><b>${p.st[k]}</b>`, '', '', `data-id="${p.id}"`)).join('')}</div>` : ''; }, tops = lead('Goals', 'totalGoals') + lead('Assists', 'goalAssists');
      if (tops) h += `<section class="card"><h2><span>Top players in ${esc((LGS[t.slug] || {}).name || 'the league')}</span></h2><div class="tops">${tops}</div></section>`;
      if (WIDE.matches && g && !S.spoiler) h += tableCard({ name: (LGS[t.slug] || {}).name || 'Table', rows: g.rows }, [id]);
      if (me) h += diary(); else h += btn('setmain', `Make ${esc(t.name)} my main team`, 'btn', '', `data-id="${id}"`);
    }
    if (tab === 'games') {
      const mon = l => { const o = {}; l.forEach(e => { const k = T(e.date, { month: 'long', year: 'numeric' }); (o[k] = o[k] || []).push(e); }); return Object.entries(o); }, sec = l => mon(l).map(([k, es]) => `<section class="card"><h2><span>${esc(k)}</span></h2>${es.map(e => row(e, true)).join('')}</section>`).join(''), past = V.past;
      h += `<div class="chips" style="padding:0">${btn('past', 'Coming up', 'pill' + (past ? '' : ' on'), '', `data-v="" aria-pressed="${!past}"`)}${btn('past', 'Results', 'pill' + (past ? ' on' : ''), '', `data-v="1" aria-pressed="${!!past}"`)}</div>${sec(past ? all : nx) || '<p class="empty">Nothing listed.</p>'}`;
    }
    if (tab === 'table') {
      if (!g || S.spoiler) h += `<p class="empty">${S.spoiler ? 'Hidden while no-spoiler mode is on.' : 'No league table for this team right now.'}</p>`;
      else { const pk = V.pk || {}, n = Object.keys(pk).length, gs = V.games || [], w = n ? L.whatIf(g.rows, gs, pk) : g.rows, rel = gs.slice().sort((a, b) => (b.h.id === id || b.a.id === id) - (a.h.id === id || a.a.id === id) || Math.min(rk(g, a.h.id), rk(g, a.a.id)) - Math.min(rk(g, b.h.id), rk(g, b.a.id)));
        if (rel.length) h += `<section class="card"><h2><span>What if?</span>${n ? btn('wclear', 'Clear', 'pill') : ''}</h2><p class="sm mute" style="padding:0 14px 10px">Pick results for the next round. The table moves with them.</p>${rel.slice(0, V.more ? 20 : 3).map(e => `<div class="pick"><span>${crest(e.h, 22)}${esc(e.h.name)}</span><div>${[['h', '1'], ['d', 'X'], ['a', '2']].map(([k, l]) => btn('wif', l, pk[e.id] === k ? 'on' : '', k === 'h' ? e.h.name + ' win' : k === 'd' ? 'Draw' : e.a.name + ' win', `data-id="${e.id}" data-v="${k}" aria-pressed="${pk[e.id] === k}"`)).join('')}</div><span>${esc(e.a.name)}${crest(e.a, 22)}</span></div>`).join('')}${rel.length > 3 && !V.more ? btn('wmore', `Show all ${rel.length} matches`, 'li b more') : ''}</section>`;
        h += tableCard({ name: n ? 'After your picks' : '', rows: w }, [id], n > 0, !n); }
    }
    if (tab === 'squad') {
      const G = [['Goalkeepers', /keeper/i], ['Defenders', /def|back/i], ['Midfielders', /mid/i], ['Forwards', /for|strik|wing|attack/i]];
      h += V.sq && V.sq.length ? G.map(([n, x]) => { const p = V.sq.filter(q => x.test(q.pos)); return p.length ? `<section class="card"><h2><span>${n}</span></h2>${p.sort((a, b) => (+a.n || 99) - (+b.n || 99)).map(q => { const st = q.st || {}; return btn('sp', `<span class="n">${esc(q.n)}</span><span class="x b">${esc(q.name)}<small>${esc([q.from, q.age && q.age + ' years'].filter(Boolean).join(', '))}</small></span>${st.appearances ? `<span class="nums"><span>${st.appearances}<small>games</small></span>${n === 'Goalkeepers' ? `<span>${st.saves || 0}<small>saves</small></span>` : `<span>${st.totalGoals || 0}<small>goals</small></span>`}</span>` : ''}`, 'li', '', `data-id="${q.id}"`); }).join('')}</section>` : ''; }).join('') : '<p class="empty">No squad listed for this team.</p>';
    }
    return h + '</main>'; }
};
const rk = (g, id) => (g.rows.find(r => r.id === id) || { rank: 99 }).rank, ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function diary() {
  const ds = Object.entries(S.diary).filter(([, d]) => d.date).sort((a, b) => a[1].date < b[1].date ? 1 : -1), ps = Object.values(S.preds), done = ps.filter(p => p.res), me = done.reduce((t, p) => t + L.points(p, p.res), 0), app = done.reduce((t, p) => t + (p.app ? L.points(p.app, p.res) : 0), 0), tot = {}; ds.forEach(([, d]) => Object.entries(d.r || {}).forEach(([id, v]) => { const o = tot[id] = tot[id] || { n: (d.n || {})[id], s: 0, c: 0 }; o.s += v; o.c++; }));
  const top = Object.values(tot).sort((a, b) => b.s / b.c - a.s / a.c || b.c - a.c)[0];
  if (!ds.length && !ps.length) return `<section class="card pad"><h2 class="in">Your season</h2><p class="mute sm" style="margin-top:4px">Rate a player or predict a score in any match. Your totals will show up here.</p></section>`;
  return `<section class="card"><h2><span>Your season</span></h2><div class="tiles"><div><b>${ds.length}</b>matches rated</div><div><b>${me}</b>your prediction points</div><div><b>${app}</b>the app's points</div></div>${top ? `<div class="li"><span class="x b">${esc(top.n)}<small>Your highest rated player, over ${top.c} ${top.c === 1 ? 'match' : 'matches'}</small></span><span class="rt ${rc(top.s / top.c)}">${(top.s / top.c).toFixed(1)}</span></div>` : ''}${ds.slice(0, 8).map(([id, d]) => btn('match', `<span class="x">${esc(d.t)}<small>${esc(day(d.date))}, ${Object.keys(d.r).length} rated</small></span>`, 'li', '', `data-id="${id}"`)).join('')}</section>`;
}
function settle(es) { let c = 0; es.forEach(e => { const p = S.preds[e.id]; if (p && !p.res && e.state === 'post' && e.done && e.h.score != null) { p.res = { h: e.h.score, a: e.a.score }; c = 1; } }); if (c) save(); }
async function settleOld() { for (const [id, p] of Object.entries(S.preds)) if (!p.res && new Date(p.date) < Date.now() - 3 * 36e5) { try { settle([(await D.match(id, 600)).data]); } catch (e) { return; } } }

// ---- Tables
PAGE.tables = {
  head: () => topbar('Tables', btn('go', ic('search'), 'ic', 'Search', 'data-p="search"')) + '</header>', can: () => 1, async load() {},
  draw() { const li = l => `<div class="li" style="padding-right:4px">${btn('league', `${l.logo ? `<img src="${esc(l.logo)}" alt="" loading="lazy" width="28" height="28" style="background:#fff;border-radius:50%;padding:2px;object-fit:contain">` : '<span style="width:28px"></span>'}<span class="b">${esc(l.name)}</span>`, '', '', `data-id="${l.slug}" style="flex:1;display:flex;align-items:center;gap:12px;min-height:44px"`)}${starBtn('l', l.slug, l.name)}</div>`; const fav = Object.keys(S.leagues).map(s => LGS[s]).filter(Boolean), pop = POP.map(s => LGS[s]).filter(l => l && !S.leagues[l.slug]);
    return this.head() + `<main>${fav.length ? `<section class="card"><h2><span>Favorites</span></h2>${fav.map(li).join('')}</section>` : ''}<section class="card"><h2><span>Popular</span></h2>${pop.map(li).join('')}</section>${btn('go', `Find any of ${LEAGUES.length} competitions`, 'btn', '', 'data-p="search"')}</main>`; }
};
PAGE.league = {
  head() { const l = LGS[R.id] || { name: 'Competition' }, cup = l.cup, tab = R.tab || 'table', ts = [['table', cup ? 'Groups' : 'Table'], cup && ['bracket', 'Bracket'], ['games', 'Matches'], ['scorers', 'Scorers']].filter(Boolean); return `<header class="top"><div class="bar">${btn('back', ic('back'), 'ic', 'Back', 'style="margin-left:-12px"')}<h1 style="font-size:21px">${esc(l.name)}</h1>${starBtn('l', R.id, l.name)}</div><div class="seg">${ts.map(([k, n]) => btn('ltab', n, k === tab ? 'on' : '', '', `data-t="${k}"`)).join('')}</div></header>`; },
  can: () => (V[R.tab || 'table']), every: () => 0,
  async load() { const t = R.tab || 'table'; if (t === 'table') { let g = null; try { g = await D.table(R.id); } catch (e) { if (!(LGS[R.id] || {}).cup) throw e; } if ((LGS[R.id] || {}).cup && !R.tab && !(g && g.data.some(x => x.rows.length))) { R.tab = 'bracket'; history.replaceState(null, '', '#league/' + R.id + '/bracket'); V.bracket = await D.season(R.id); return; } V.table = g; } if (t === 'bracket') V.bracket = await D.season(R.id); if (t === 'scorers') V.scorers = await D.scorers(R.id); if (t === 'games') V.games = await D.range(R.id, new Date(Date.now() - 8 * 864e5), new Date(Date.now() + 14 * 864e5)); },
  draw() { const t = R.tab || 'table', v = V[t]; let h = this.head() + '<main>'; if (!v) return h + '<p class="empty">Loading</p></main>';
    if (t === 'table') h += v.data.length && v.data.some(g => g.rows.length) ? v.data.map(g => tableCard({ ...g, name: v.data.length > 1 ? g.name : '' }, Object.keys(S.teams), false, true)).join('') : `<p class="empty">No table for this competition right now.</p>`;
    if (t === 'scorers') h += v.data.some(g => g.rows.length) ? v.data.map(g => `<section class="card"><h2><span>${esc(g.name)}</span></h2>${g.rows.map((r, i) => `<div class="li"><span class="n">${i + 1}</span><span class="x${S.teams[r.tid] ? ' b' : ''}">${esc(r.name)}<small>${esc(r.team)}</small></span><b>${r.v}</b></div>`).join('')}</section>`).join('') : '<p class="empty">No scorers listed.</p>';
    if (t === 'games') { const by = {}; v.data.slice().sort((a, b) => a.date < b.date ? -1 : 1).forEach(e => (by[day(e.date)] = by[day(e.date)] || []).push(e)); h += Object.entries(by).map(([d, es]) => `<section class="card"><h2><span>${esc(d)}</span></h2>${es.map(e => row(e)).join('')}</section>`).join('') || '<p class="empty">No matches in the next two weeks.</p>'; }
    if (t === 'bracket') { const b = L.bracket(v.data), ks = b.length ? b[0].ties[0][0].sy : 0, ns = Math.max(0, ...v.data.map(e => e.sy)); if (b.length && ks < ns) b[0].old = `This is last season's bracket. The new knockout rounds have not started.`; h += S.spoiler ? '<p class="empty">Hidden while no-spoiler mode is on.</p>' : b.length ? (b[0].old ? `<p class="mute sm ctr">${b[0].old}</p>` : '') + `<div class="brk">${b.map(r => `<section><h3>${esc(r.name)}</h3>${r.ties.map(tie).join('')}</section>`).join('')}</div>` : '<p class="empty">The knockout rounds have not been drawn yet.</p>'; }
    return h + fresh(v) + '</main>'; }
};
function tie(es) { const f = es[0], l = es[es.length - 1], A = f.h, B = f.a, sum = id => es.reduce((t, e) => t + ((e.h.id === id ? e.h.score : e.a.score) || 0), 0), pre = es.every(e => e.state === 'pre'), pn = id => { const s = l.h.id === id ? l.h : l.a; return s.pens ? ` (${s.pens})` : ''; }, won = id => { const s = l.h.id === id ? l.h : l.a, o = l.h.id === id ? l.a : l.h; return es.every(e => e.state === 'post') && (sum(id) > sum(o.id) || sum(id) === sum(o.id) && (s.winner && !o.winner || (s.pens || 0) > (o.pens || 0))); };
  return btn('match', [A, B].map(t => `<span class="tm${won(t.id) ? ' win' : ''}">${crest(t, 22)}<span class="nm">${esc(t.name)}</span>${pre ? '' : sum(t.id) + pn(t.id)}</span>`).join('') + `<small>${pre ? esc(day(f.date)) : es.length > 1 ? 'Total over ' + es.length + ' legs' : esc(day(f.date))}</small>`, 'tie', '', `data-id="${l.id}"`); }

// ---- News
PAGE.news = {
  head: () => topbar('News') + '</header>', can: () => V.n,
  async load() { const src = [[S.main.slug || 'esp.1', S.main.id], ...Object.keys(S.leagues).slice(0, 4).map(s => [s]), ['uefa.champions'], [S.main.slug || 'esp.1']]; const r = await Promise.allSettled(src.map(([s, t]) => D.news(s, t))); const ok = r.filter(x => x.status === 'fulfilled'); if (!ok.length) throw r[0].reason; V.r = ok[0].value; V.mine = r[0].status === 'fulfilled' ? r[0].value.data : []; const seen = new Set(); V.n = ok.flatMap(x => x.value.data).filter(a => !seen.has(a.id) && seen.add(a.id)).sort((a, b) => a.at < b.at ? 1 : -1); },
  draw() { const f = V.f || 'all', tr = /transfer|sign(s|ed|ing)?\b|loan|contract|bid|deal|move to|join/i, l = f === 'mine' ? V.mine : f === 'tr' ? V.n.filter(a => tr.test(a.title + ' ' + a.text)) : V.n; if (S.spoiler && !V.okNews) return this.head() + `<main><div class="card pad ctr" style="display:grid;gap:14px"><p class="b" style="font-size:20px">Headlines can give away scores</p><p class="mute">No-spoiler mode is on.</p>${btn('oknews', 'Show news', 'btn go')}</div></main>`;
    return this.head() + `<div class="chips">${[['all', 'All'], ['mine', shortTeam()], ['tr', 'Transfers']].map(([k, n]) => btn('nf', esc(n), 'pill' + (f === k ? ' on' : ''), '', `data-f="${k}" aria-pressed="${f === k}"`)).join('')}</div><main style="padding-top:0"><section class="card">${l.slice(0, 60).map((a, i) => `<a class="news${i ? '' : ' lead'}" href="${esc(a.url)}" target="_blank" rel="noopener">${/^https:/.test(a.img) ? `<img src="${esc(a.img)}" alt="" loading="lazy">` : i ? '<span class="ph"></span>' : ''}<div><b>${esc(a.title)}</b><small>ESPN, ${ago(a.at)}</small></div></a>`).join('') || '<p class="empty">Nothing here right now.</p>'}</section>${fresh(V.r)}</main>`; }
};

// ---- Search
PAGE.search = {
  head: () => `<header class="top"><div class="bar">${btn('back', ic('back'), 'ic', 'Back', 'style="margin-left:-12px"')}<input id="q" class="q" type="search" placeholder="Team or competition" autocomplete="off" aria-label="Search teams and competitions" value="${esc(V.q || '')}"></div></header>`, can: () => 1, async load() {},
  draw() { const q = (V.q || '').trim().toLowerCase(), ls = LEAGUES.map(l => LG[l[0]]).filter(l => !q || (l.name + ' ' + l.slug).toLowerCase().includes(q)).slice(0, q ? 12 : 300); return this.head() + `<main>${q && V.found && V.found.length ? `<section class="card"><h2><span>Teams</span></h2>${V.found.map(t => `<div class="li" style="padding-right:4px">${btn('team', `${crest({ name: t.name, logo: 'https://a.espncdn.com/i/teamlogos/soccer/500/' + t.id + '.png' }, 30)}<span class="b">${esc(t.name)}<small>${esc(t.note)}</small></span>`, '', '', `data-id="${t.id}" style="flex:1;display:flex;gap:12px;align-items:center;min-height:44px"`)}${starBtn('t', t.id, t.name)}</div>`).join('')}</section>` : ''}${ls.length ? `<section class="card"><h2><span>${q ? 'Competitions' : 'All competitions'}</span></h2>${ls.map(l => `<div class="li" style="padding-right:4px">${btn('league', esc(l.name), 'x b', '', `data-id="${l.slug}" style="min-height:44px"`)}${starBtn('l', l.slug, l.name)}</div>`).join('')}</section>` : ''}${q && !ls.length && !(V.found || []).length ? `<p class="empty">${V.busy ? 'Searching' : 'No match for that name.'}</p>` : ''}</main>`; }
};
let sT; document.addEventListener('input', e => { if (e.target.id === 'q') { V.q = e.target.value; draw(); clearTimeout(sT); const q = V.q.trim(); if (q.length > 1) { V.busy = 1; sT = setTimeout(async () => { try { const r = await D.search(q); if (V.q && V.q.trim() === q) { V.found = r.data; } } catch (x) { V.found = []; } V.busy = 0; if (R.p === 'search') draw(); }, 350); } else V.found = []; } });

// ---- Settings
PAGE.settings = {
  head: () => `<header class="top"><div class="bar">${btn('back', ic('back'), 'ic', 'Back', 'style="margin-left:-12px"')}<h1>Settings</h1></div></header>`, can: () => 1, async load() { V.i = N ? JSON.parse(N.info()) : null; }, every: () => N ? 3 : 0,
  draw() { const tg = (k, n, d, on) => `<button class="tog" role="switch" aria-checked="${!!on}" data-a="tog" data-k="${k}"><span>${n}${d ? `<small>${d}</small>` : ''}</span><i></i></button>`, A = [['goal', 'Goals'], ['kick', 'Kick-off'], ['full', 'Full time'], ['red', 'Red cards'], ['lineup', 'Lineups']], i = V.i, need = (ok, n, d, a, b) => `<div class="li"><span class="x b">${n}<small>${d}</small></span>${ok ? '<span class="up b">Done</span>' : btn(a, b, 'pill on')}</div>`;
    let h = this.head() + '<main>';
    if (i) h += `<section class="card"><h2><span>Set up goal alerts</span></h2>${need(i.notif, 'Allow notifications', 'So goals can reach you', 'np', 'Allow')}${need(i.battery, 'Let it run in the background', 'Set battery to Unrestricted', 'nb', 'Open')}<div class="li"><span class="x b">Stop Samsung putting it to sleep<small>Settings, Battery, Background usage limits, Never sleeping apps, then add Golazo Noir</small></span>${btn('ns', 'Open', 'pill')}</div><div class="pad">${btn('test', 'Send test goal', 'btn go', '', 'style="width:100%"')}</div><p class="sm mute" style="padding:0 16px 14px">${esc(i.text)}</p></section>`;
    else h += `<section class="card pad mute">Goal alerts only work in the Android app. Here, live scores update while the page is open.</section>`;
    h += `<section class="card">${N ? tg('alerts', 'Alerts', 'Only for teams and competitions you star', S.alerts) : ''}${tg('spoiler', 'No-spoiler mode', N ? 'Hides scores everywhere and pauses goal alerts' : 'Hides scores everywhere', S.spoiler)}</section>`;
    if (N && S.alerts) h += `<section class="card"><h2><span>For favorite teams</span></h2>${A.map(([k, n]) => tg('team.' + k, n, '', S.team[k])).join('')}</section><section class="card"><h2><span>For favorite competitions</span></h2>${A.map(([k, n]) => tg('league.' + k, n, '', S.league[k])).join('')}</section>`;
    const ts = Object.entries(S.teams); h += `<section class="card"><h2><span>Your teams</span></h2>${ts.map(([id, t]) => `<div class="li" style="padding-right:4px"><span class="x b">${esc(t.name)}${id === S.main.id ? '<small>Main team</small>' : ''}</span>${id === S.main.id ? '' : btn('setmain', 'Make main', 'pill', '', `data-id="${id}"`)}${starBtn('t', id, t.name)}</div>`).join('')}${btn('go', 'Add a team or competition', 'li b', '', 'data-p="search"')}</section>
<section class="card pad sm mute" style="display:grid;gap:8px"><p>Scores come from ESPN's public web feed. It isn't an official service for apps, so it may be late, wrong or stop working. Ratings, expected goals and momentum are this app's own estimates. Not for betting.</p><p>Everything you save stays on this device. No account, no ads, no tracking by this app.</p></section>`;
    return h + '</main>'; }
};

// ---- 3D replay, loaded only when asked for
let RP = null; function endReplay() { if (!endReplay.on) return false; endReplay.on = false; if (RP) RP.stop(); RP = null; const r = $('#replay'); if (r) r.remove(); return true; }
async function replay(i) {
  const m = V.m, s = m.shots[i]; if (!s) return; const d = document.createElement('div'); d.id = 'replay'; d.innerHTML = `<div class="bar"><h2>${esc(s.who)}, ${esc(s.min)}</h2>${btn('rend', ic('x'), 'ic', 'Close')}</div><canvas></canvas><footer>${btn('ragain', 'Play again', 'btn go')}<p class="sm mute">Drawn from the real shot and finish position. The players' runs are made up.</p></footer>`; document.body.append(d); endReplay.on = true;
  try { if (!window.GoalReplay) await new Promise((ok, no) => { const x = document.createElement('script'); x.src = 'replay.js'; x.onload = ok; x.onerror = no; document.head.append(x); }); if (!endReplay.on) return; const [ch, ca] = kits(m); RP = GoalReplay.play(d.querySelector('canvas'), s, s.side === 'h' ? [ch, ca] : [ca, ch]); }
  catch (e) { console.error(e); endReplay(); toast('This device could not show the 3D replay'); }
}

// ---- Taps
const ACT = {
  tab: d => { go(d.p); }, go: d => go(d.p), back: () => history.length > 1 ? history.back() : go('matches'), retry: () => load(true), match: d => go('match', d.id), team: d => d.id && +d.id > 0 && go('team', d.id), league: d => LGS[d.id] && go('league', d.id),
  live: () => { liveOnly = !liveOnly; if (liveOnly && dayOff) { dayOff = 0; load(false); } draw(); }, day: d => { dayOff = +d.d; liveOnly = false; view.scrollTop = 0; draw(); load(false); },
  cal: () => sheet(`<div class="shd"><h2>Pick a date</h2>${btn('close', ic('x'), 'ic', 'Close')}</div><input class="q" id="dt" type="date" aria-label="Date"><button class="btn go" data-a="caldo">Show matches</button>`),
  caldo: () => { const v = $('#dt').value; if (!v) return; const [y, mo, da] = v.split('-').map(Number), t = new Date(y, mo - 1, da, 12), n = new Date(); n.setHours(12, 0, 0, 0); closeSheet(); ACT.day({ d: Math.round((t - n) / 864e5) }); },
  fold: d => { S.open[d.k] = !d.o; save(); draw(); }, star: d => { const o = d.k === 't' ? S.teams : S.leagues; if (o[d.id]) { if (d.k === 't' && d.id === S.main.id) return toast('Your main team stays starred. Pick another main team first.'); delete o[d.id]; toast(d.n + ' removed'); } else { o[d.id] = { name: d.n }; toast(d.n + ' added' + (N && S.alerts ? '. Alerts are on' : '')); } save(true); nav(); draw(); },
  subs: () => { V.subs = !V.subs; draw(); }, sp: d => season(d.id), past: d => { V.past = !!d.v; draw(); }, ttab: d => { TT[R.id || S.main.id] = d.t; draw(); view.scrollTop = 0; },
  mtab: d => { const max = (view.querySelector('.mh') || {}).offsetHeight || 0; if (view.scrollTop > max) view.scrollTop = max; R.tab = d.t; if (d.t !== 'h2h' || V.h2h) draw(); go('match', R.id, d.t, true); }, ltab: d => { go('league', R.id, d.t, true); }, half: d => { V.half = +d.h; draw(); }, com: d => { V.all = !!d.v; draw(); }, reveal: () => { shown.add(R.id); draw(); }, spoil: () => { S.spoiler = !S.spoiler; save(true); toast('No-spoiler mode ' + (S.spoiler ? 'on' : 'off')); draw(); },
  player: d => player(d.id), close: () => closeSheet(), mine: d => { const m = V.m, e = S.diary[m.id] = S.diary[m.id] || { r: {}, n: {} }; e.date = m.date; e.t = names(m); const app = (V.R[d.id] || {}).r || 6.5, cur = e.r[d.id]; e.r[d.id] = L.clamp(cur == null ? Math.round(app * 2) / 2 : cur + +d.v, 1, 10); const p = [...m.teams.h.players, ...m.teams.a.players].find(x => x.id === d.id); e.n[d.id] = p ? p.name : ''; save(); player(d.id); },
  map: (d, e, el) => { const b = el.getBoundingClientRect(), x = (e.clientX - b.left) * 360 / b.width, y = (e.clientY - b.top) * 360 / b.width, near = [...el.querySelectorAll('circle[data-i]')].map(c => ({ i: c.dataset.i, d: Math.hypot(c.getAttribute('cx') - x, c.getAttribute('cy') - y) })).filter(c => c.d < 26).sort((p, q) => p.d - q.d); if (near[0]) ACT.shot({ i: near[0].i, more: near.slice(1, 5).map(c => c.i) }); },
  shot: d => { const s = V.m.shots[+d.i]; sheet(`<div class="shd"><h2>${esc(s.who)}<small>${esc(s.min)}, ${esc(V.m[s.side].name)}</small></h2>${btn('close', ic('x'), 'ic', 'Close')}</div><p>${esc(s.text)}</p><p class="b">About a ${Math.round(s.xg * 100)}% chance of scoring from there, by our estimate.</p>${s.x != null ? btn('replay', 'See it in 3D', 'btn go', '', `data-i="${d.i}"`) : ''}${d.more && d.more.length ? `<section><h3 class="b" style="padding-bottom:6px">Close by</h3>${d.more.map(i => { const q = V.m.shots[i]; return btn('shot', `<span class="x b">${esc(q.who)}<small>${esc(q.min)}${q.goal ? ', goal' : ''}</small></span>`, 'li', '', `data-i="${i}"`); }).join('')}</section>` : ''}`); },
  replay: d => { closeSheet(); replay(+d.i); }, rend: () => endReplay(), ragain: () => RP && RP.again(),
  pred: d => { const m = V.m; if (new Date(m.date) < Date.now()) return; const p = S.preds[m.id] = S.preds[m.id] || { h: 1, a: 1, date: m.date, t: names(m), app: L.appPick(m) }; p[d.s] = L.clamp(p[d.s] + +d.v, 0, 15); save(); draw(); },
  wif: d => { V.pk = V.pk || {}; if (V.pk[d.id] === d.v) delete V.pk[d.id]; else V.pk[d.id] = d.v; draw(); }, wclear: () => { V.pk = {}; draw(); }, wmore: () => { V.more = 1; draw(); },
  setmain: async d => { try { const t = (await D.team(d.id)).data; S.main = { id: t.id, name: t.name, slug: t.slug }; S.teams[t.id] = { name: t.name }; save(true); toast(t.name + ' is now your main team'); route(); } catch (e) { toast('Could not load that team'); } },
  nf: d => { V.f = d.f; draw(); }, oknews: () => { V.okNews = 1; draw(); }, tog: d => { const [a, b] = d.k.split('.'); if (b) S[a] = { ...S[a], [b]: !S[a][b] }; else S[a] = !S[a]; save(true); draw(); },
  np: () => N.askNotifications(), nb: () => N.askBattery(), ns: () => N.openAppSettings(), test: () => { const r = N.testGoal(); if (r === 'off') { toast('Notifications are off. Tap Allow above first.'); N.askNotifications(); } else if (r === 'goals') toast('Goal alerts are blocked in your phone\'s notification settings.'); else toast('Lock your phone now. It arrives in about 8 seconds.' + (r === 'silent' ? ' Your phone is on silent, so look for it on the screen.' : '')); }
};
document.addEventListener('click', e => { if (e.target.id === 'sheet') return closeSheet(); const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset, e, b); });
let tch = null; const ptr = $('#ptr');
view.addEventListener('touchstart', e => { const t = e.touches[0]; tch = e.touches.length > 1 || e.target.closest('.dates,.brk,.chips,.seg,input') ? null : { x: t.clientX, y: t.clientY, top: view.scrollTop <= 0, w: Date.now() }; }, { passive: true });
view.addEventListener('touchmove', e => { if (!tch || !tch.top) return; const t = e.touches[0], d = t.clientY - tch.y; tch.pull = d > 12 && Math.abs(t.clientX - tch.x) < d ? Math.min(90, d * .5) : 0; ptr.style.transform = `translate(-50%,${tch.pull}px) rotate(${tch.pull * 4}deg)`; ptr.classList.toggle('on', tch.pull > 0); ptr.classList.toggle('go', tch.pull > 62); }, { passive: true });
view.addEventListener('touchend', async e => { const s = tch; tch = null; if (!s) return; const t = e.changedTouches[0], dx = t.clientX - s.x, dy = t.clientY - s.y;
  if (s.pull > 62) { ptr.classList.add('spin'); D.fresh(); await Promise.all([load(false), new Promise(r => setTimeout(r, 500))]); ptr.className = ''; ptr.style.transform = ''; return; }
  ptr.className = ''; ptr.style.transform = ''; if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * .5 || Date.now() - s.w > 700) return;
  const on = view.querySelector('.seg .on,.dates .on'), to = on && (dx < 0 ? on.nextElementSibling : on.previousElementSibling); if (to) { view.dataset.from = dx < 0 ? 'r' : 'l'; to.click(); setTimeout(() => delete view.dataset.from, 260); } }, { passive: true });
window.onBack = () => endReplay() || closeSheet() || (R.p !== 'matches' && (history.length > 1 ? history.back() : go('matches'), true)) || false; // Android's back button
window.addEventListener('hashchange', route);
save(true); route(); setTimeout(settleOld, 4000);
if (N && !S.setup) { S.setup = true; save(); go('settings'); }
if (!N && 'serviceWorker' in navigator && location.protocol === 'https:' || /[?&]sw\b/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => {}); // website only: lets it be installed and open offline
