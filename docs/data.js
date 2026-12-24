// Network and storage. Every reply is kept, so the last good copy opens offline.
'use strict';
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
const D = (() => {
  const mem = new Map(), flying = new Map();
  let db = null;
  const open = () => db || (db = new Promise(res => { try { const r = indexedDB.open('golazo', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => res(null); } catch (e) { res(null); } }));
  const kv = async (mode, fn) => { const d = await open(); if (!d) return null; return new Promise(res => { try { const t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); if (mode === 'readwrite') { t.oncomplete = () => res(true); t.onerror = () => res(null); } else { q.onsuccess = () => res(q.result); q.onerror = () => res(null); } } catch (e) { res(null); } }); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // On the phone the app itself fetches, because the feed lets web pages read only some of its replies.
  const native = !!window.Android || /[?&]app\b/.test(location.search), via = u => native ? 'api?u=' + encodeURIComponent(u) : u;
  async function pull(url) {
    let err;
    for (let i = 0; i < 2; i++) {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
      try { const r = await fetch(via(url), { signal: c.signal }); if (r.ok) return await r.json(); err = Object.assign(new Error('HTTP ' + r.status), { code: r.status }); if (r.status === 400 || r.status === 404) break; } catch (e) { err = e; } finally { clearTimeout(t); }
      if (!i) await wait(900);
    }
    throw err;
  }
  // Returns {data, at, stale}. `age` is how old a copy may be, in seconds, before asking again. `pack` shrinks a reply before it is kept.
  async function get(url, age, pack) {
    const m = mem.get(url); if (m && Date.now() - m.at < age * 1000) return m;
    if (!m && age >= 86400) { const k = await kv('readonly', s => s.get('v2|' + url)); if (k && Date.now() - k.at < age * 1000) { const v = { data: k.data, at: k.at, stale: false }; mem.set(url, v); return v; } }
    if (flying.has(url)) return flying.get(url);
    const job = (async () => {
      try {
        const j = await pull(url), v = { data: pack ? pack(j) : j, at: Date.now(), stale: false };
        mem.set(url, v); kv('readwrite', s => s.put({ data: v.data, at: v.at }, 'v2|' + url)); return v;
      } catch (e) {
        const old = m || await kv('readonly', s => s.get('v2|' + url));
        if (old) return { data: old.data, at: old.at, stale: true };
        throw e;
      } finally { flying.delete(url); }
    })();
    flying.set(url, job); return job;
  }
  async function trim() { // forget anything older than 45 days
    const d = await open(); if (!d) return; const q = d.transaction('kv', 'readwrite').objectStore('kv').openCursor();
    q.onsuccess = () => { const c = q.result; if (!c) return; if (Date.now() - c.value.at > 45 * 864e5) c.delete(); c.continue(); };
  }
  setTimeout(trim, 8000);
  const normTeam = j => { const t = j.team || {}; return { id: String(t.id), name: t.shortDisplayName || t.displayName, full: t.displayName, logo: ((t.logos || [])[0] || {}).href || t.logo || '', slug: ((t.defaultLeague || {}).slug) || '', color: t.color || '444444', alt: t.alternateColor || '' }; };
  // '#team' only keeps these copies apart from the full match lists in the cache.
  const teamPlain = async id => {
    const rs = await Promise.allSettled(['#team', '?fixture=true#team'].map(q => get(SITE + 'all/teams/' + id + '/schedule' + q, 86400, j => ({ t: normTeam(j), es: evs(j).map(e => ({ lid: e.lid, slug: e.slug })) }))));
    const ok = rs.filter(r => r.status === 'fulfilled').map(r => r.value), f = ok.find(r => r.data.t.name); if (!f) throw rs.find(r => r.status === 'rejected')?.reason || new Error('No team');
    return { ...f, data: { ...f.data.t, slug: L.homeLeague(ok.flatMap(r => r.data.es), LEAGUES) } };
  };
  const evs = j => (j.events || []).map(L.normEvent);
  return {
    get,
    async day(d, age) {
      const rs = await Promise.all(L.espnDays(d).map(x => get(SITE + 'all/scoreboard?limit=1000&dates=' + x, age, evs))), seen = new Set();
      return { data: rs.flatMap(r => r.data).filter(e => L.sameDay(e.date, d) && !seen.has(e.id) && seen.add(e.id)), at: Math.min(...rs.map(r => r.at)), stale: rs.some(r => r.stale) };
    },
    match: (id, age) => get(SITE + 'all/summary?event=' + id, age, L.normMatch),
    table: slug => get('https://site.api.espn.com/apis/v2/sports/soccer/' + slug + '/standings', 120, L.normTable),
    scorers: slug => get(SITE + slug + '/statistics', 1800, j => (j.stats || []).map(s => ({ name: s.displayName, rows: (s.leaders || []).slice(0, 25).map(l => ({ name: l.athlete.displayName, team: (l.athlete.team || {}).displayName || '', tid: String((l.athlete.team || {}).id || ''), v: l.value })) }))),
    season: async slug => { const d = new Date(), y = d.getFullYear(); return join(await Promise.allSettled([y, d.getMonth() >= 6 ? y + 1 : y - 1].map(q => get(SITE + slug + '/scoreboard?limit=500&dates=' + q, 900, evs)))); },
    // Whole months, because the feed rejects most day ranges.
    range: async (slug, a, b) => { const m = [...new Set([a, b].map(x => L.etDay(x).slice(0, 6)))], r = join(await Promise.allSettled(m.map(q => get(SITE + slug + '/scoreboard?limit=300&dates=' + q, 60, evs)))); return { ...r, data: r.data.filter(e => new Date(e.date) >= a && new Date(e.date) <= b) }; },
    results: id => get(SITE + 'all/teams/' + id + '/schedule', 300, evs),
    fixtures: id => get(SITE + 'all/teams/' + id + '/schedule?fixture=true', 600, evs),
    // The feed hides its team page from websites, so there the same facts come from the team's match lists.
    team: id => native ? get(SITE + 'all/teams/' + id, 86400, normTeam) : teamPlain(id),
    squad: (slug, id) => get(SITE + slug + '/teams/' + id + '/roster', 86400, j => (j.athletes || []).map(a => ({ id: String(a.id), name: a.displayName, n: a.jersey || '', pos: (a.position || {}).displayName || (a.position || {}).name || '', age: a.age || '', from: a.citizenship || '', inj: ((a.injuries || [])[0] || {}).status || '', st: a.statistics ? Object.fromEntries((((a.statistics.splits || {}).categories) || []).flatMap(c => (c.stats || []).map(x => [x.name, x.value || 0]))) : null }))),
    // Past seasons never change, so they are kept for a month.
    meetings: async (h, a) => { const d = new Date(), y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1, r = join(await Promise.allSettled([get(SITE + 'all/teams/' + h + '/schedule', 300, evs), ...[y - 1, y - 2].map(q => get(SITE + 'all/teams/' + h + '/schedule?season=' + q, 30 * 86400, evs))])); return { ...r, data: r.data.filter(e => (e.h.id === a || e.a.id === a) && e.state === 'post' && e.done).sort((p, q) => p.date < q.date ? 1 : -1) }; },
    fresh: () => mem.clear(), // pull to refresh skips the short-lived copies
    news: (slug, team) => get(SITE + slug + '/news?limit=40' + (team ? '&team=' + team : ''), 300, j => (j.articles || []).map(a => ({ id: String(a.id), title: a.headline, text: a.description || '', at: a.published, img: ((a.images || [])[0] || {}).url || '', url: (((a.links || {}).web) || {}).href || '' })).filter(a => a.url)),
    search: q => get('https://site.web.api.espn.com/apis/search/v2?limit=20&type=team&query=' + encodeURIComponent(q), 3600, j => ((j.results || []).find(r => r.type === 'team') || { contents: [] }).contents.filter(c => c.sport === 'soccer').map(c => ({ id: (/~t:(\d+)/.exec(c.uid || '') || [])[1], name: c.displayName, note: c.subtitle || '' })).filter(c => c.id)),
  };
  function join(rs) { const ok = rs.filter(r => r.status === 'fulfilled').map(r => r.value); if (!ok.length) throw rs[0].reason; const seen = new Set(); return { data: ok.flatMap(r => r.data).filter(e => !seen.has(e.id) && seen.add(e.id)), at: Math.min(...ok.map(r => r.at)), stale: ok.some(r => r.stale) }; }
})();
