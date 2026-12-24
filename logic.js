// Pure functions: no DOM and no network, so test/logic.test.js can run them in Node.
(function (root) {
  'use strict';
  const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const minute = s => { const m = /(\d+)'?(?:\+(\d+))?/.exec(s || ''); return m ? +m[1] + (m[2] ? +m[2] : 0) : 0; };

  // ---- Days. ESPN files matches under US Eastern dates, so one local day can span two of theirs.
  const etDay = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d).replace(/-/g, '');
  function espnDays(day) {
    const a = new Date(day); a.setHours(0, 0, 0, 0);
    const b = new Date(a); b.setDate(b.getDate() + 1); b.setMilliseconds(-1);
    return [...new Set([etDay(a), etDay(b)])];
  }
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

  // ---- Scoreboard event
  function side(c) {
    const t = c.team || {};
    const sc = c.score && typeof c.score === 'object' ? c.score.displayValue : c.score;
    const logo = t.logo || (t.logos && t.logos[0] && t.logos[0].href) || '';
    const rec = (c.records || c.record || [])[0];
    return { id: String(t.id || c.id || ''), name: t.shortDisplayName || t.displayName || 'TBD', full: t.displayName || t.shortDisplayName || 'TBD',
      abbr: t.abbreviation || '', logo, color: t.color || '444444', alt: t.alternateColor || 'ffffff', score: sc == null ? null : num(sc),
      pens: c.shootoutScore == null ? null : num(c.shootoutScore), winner: !!c.winner, form: c.form || '', record: rec ? rec.summary || rec.displayValue || '' : '' };
  }
  function normEvent(e) {
    const c = (e.competitions || [])[0] || {}, st = c.status || e.status || {}, ty = st.type || {};
    const cs = c.competitors || [], h = side(cs.find(x => x.homeAway === 'home') || cs[0] || {}), a = side(cs.find(x => x.homeAway === 'away') || cs[1] || {});
    const lid = (/~l:(\d+)/.exec(e.uid || c.uid || '') || [])[1] || (e.league && String(e.league.id)) || '';
    const det = (c.details || []).filter(d => !d.shootout).map(d => ({ min: (d.clock || {}).displayValue || '', side: d.team && String(d.team.id) === h.id ? 'h' : 'a',
      goal: !!d.scoringPlay, own: !!d.ownGoal, pen: !!d.penaltyKick, yellow: !!d.yellowCard, red: !!d.redCard, who: ((d.athletesInvolved || [])[0] || {}).shortName || '' }));
    h.red = det.filter(d => d.red && d.side === 'h').length; a.red = det.filter(d => d.red && d.side === 'a').length;
    return { id: String(e.id), date: e.date, lid, slug: (e.league && e.league.slug) || '', stage: (e.season && e.season.slug) || '', sy: (e.season && e.season.year) || 0, state: ty.state || 'pre', done: !!ty.completed,
      status: ty.description || '', statusName: ty.name || '', clock: st.displayClock || '', h, a, det, timeOk: c.timeValid !== false };
  }
  const isOff = e => e.state === 'post' && !e.done || /postponed|cancel|abandon|suspend/i.test(e.status);
  // Kick-off passed long ago but the feed never started it.
  const isStale = (e, now) => e.state === 'pre' && !isOff(e) && (now || Date.now()) - new Date(e.date) > 20 * 60e3;

  // ---- Shots and expected goals
  const SHOT = /^(Shot|Goal(?! Kick)|Penalty - )/i;
  function xg(s) {
    if (s.pen) return 0.77;
    if (s.x == null) return 0.1;
    const dx = Math.max(0.5, (100 - s.x) * 1.05), dy = Math.abs(s.y - 50) * 0.68, d = Math.hypot(dx, dy);
    const ang = Math.abs(Math.atan2(dy + 3.66, dx) - Math.atan2(dy - 3.66, dx));
    let z = -1.52 - 0.11 * d + 2.27 * ang;
    if (s.head) z -= 0.9;
    return clamp(1 / (1 + Math.exp(-z)), 0.01, 0.9);
  }
  function shotFrom(c, home) {
    const p = c.play; if (!p) return null;
    const ty = (p.type || {}).text || '', per = (p.period || {}).number || 1;
    if (!SHOT.test(ty) || per > 4) return null;
    const own = /own goal/i.test(ty) || /own goal/i.test(c.text || '');
    if (own) return null;
    const has = !!(p.fieldPositionX || p.fieldPositionY), pp = p.participants || [];
    const s = { min: (p.clock || {}).displayValue || '', m: minute((p.clock || {}).displayValue), half: per, side: (p.team || {}).displayName === home ? 'h' : 'a', type: ty,
      goal: /^Goal|Penalty - Scored/i.test(ty), pen: /penalty/i.test(ty), on: /On Target|^Goal|Scored|Saved/i.test(ty), blocked: /Blocked/i.test(ty),
      head: /head/i.test((c.text || '') + ty), text: c.text || '', who: ((pp[0] || {}).athlete || {}).displayName || '', assist: ((pp[1] || {}).athlete || {}).displayName || '',
      x: has ? num(p.fieldPositionX) : null, y: has ? num(p.fieldPositionY) : null, gy: p.goalPositionY == null ? null : num(p.goalPositionY) };
    s.xg = xg(s);
    return s;
  }

  // ---- Lineups
  function group(p) { return p === 'G' || p === 'GK' ? 'G' : /^(CD|LB|RB|D|SW|LWB|RWB|WB)/.test(p) && !/^DM/.test(p) ? 'D' : /M/.test(p) ? 'M' : /^(F|CF|LF|RF|ST|S|LW|RW)/.test(p) ? 'F' : 'M'; }
  function depth(p) { return group(p) === 'G' ? 0 : /WB/.test(p) ? 1.2 : group(p) === 'D' ? 1 : /^DM/.test(p) ? 2 : /^AM/.test(p) ? 4 : group(p) === 'M' ? 3 : 5; }
  function across(p) { return /-L$/.test(p) ? -1 : /-R$/.test(p) ? 1 : /^L/.test(p) ? -2 : /^R/.test(p) ? 2 : 0; }
  function lines(starters, formation) { // rows from goalkeeper to attack, each ordered left to right
    const gk = starters.filter(p => group(p.pos) === 'G').slice(0, 1), out = starters.filter(p => !gk.includes(p));
    out.sort((a, b) => depth(a.pos) - depth(b.pos));
    const f = (formation || '').split('-').map(Number), rows = [gk];
    if (f.length > 1 && f.reduce((x, y) => x + y, 0) === out.length) { let i = 0; for (const n of f) { rows.push(out.slice(i, i + n)); i += n; } }
    else for (const g of [1, 2, 3, 4, 5]) { const r = out.filter(p => Math.floor(depth(p.pos)) === g); if (r.length) rows.push(r); }
    rows.forEach(r => r.sort((a, b) => across(a.pos) - across(b.pos)));
    return rows;
  }

  // ---- Match summary
  function normMatch(s) {
    const hd = s.header || {}, c = (hd.competitions || [])[0] || {}, lg = hd.league || {};
    const e = normEvent({ id: hd.id, date: c.date, competitions: [c], status: c.status, league: lg, season: hd.season });
    e.clock = (c.status || {}).displayClock || '';
    const com = (s.commentary || []).map(x => ({ min: (x.time || {}).displayValue || '', text: x.text || '', type: ((x.play || {}).type || {}).text || '', raw: x }));
    const shots = com.map(x => shotFrom(x.raw, e.h.full)).filter(Boolean);
    com.forEach(x => delete x.raw);
    const stat = {};
    ((s.boxscore || {}).teams || []).forEach(t => { const k = String((t.team || {}).id) === e.h.id ? 'h' : 'a'; stat[k] = {}; (t.statistics || []).forEach(x => stat[k][x.name] = x.displayValue); });
    const timeline = (s.keyEvents || []).filter(k => (k.period || {}).number !== 5).map(k => {
      const ty = (k.type || {}).text || '', pp = (k.participants || []).map(p => (p.athlete || {}).displayName || '');
      const kind = k.scoringPlay ? 'goal' : /red card/i.test(ty) ? 'red' : /yellow/i.test(ty) ? 'yellow' : /substitution/i.test(ty) ? 'sub' : /halftime|half time/i.test(ty) ? 'ht' : /penalty/i.test(ty) ? 'penmiss' : '';
      const tid = String((k.team || {}).id || ''), sd = tid ? tid === e.h.id ? 'h' : 'a' : (k.team || {}).displayName === e.h.full ? 'h' : 'a';
      return { min: (k.clock || {}).displayValue || '', m: minute((k.clock || {}).displayValue), kind, side: sd, who: pp[0] || '', other: pp[1] || '', own: /own/i.test(ty), pen: /penalty/i.test(ty), text: k.text || '' };
    }).filter(k => k.kind);
    let hs = 0, as = 0;
    timeline.forEach(k => { if (k.kind === 'goal') { k.side === 'h' ? hs++ : as++; k.score = hs + ' - ' + as; } });
    const teams = {};
    (s.rosters || []).forEach(r => {
      const k = r.homeAway === 'home' ? 'h' : 'a';
      const pl = (r.roster || []).map(p => { const st = {}; (p.stats || []).forEach(x => st[x.name] = num(x.value));
        return { id: String((p.athlete || {}).id), name: (p.athlete || {}).displayName || '', short: (p.athlete || {}).lastName || (p.athlete || {}).displayName || '', n: p.jersey || '', pos: (p.position || {}).abbreviation || '', start: !!p.starter, in: !!p.subbedIn, out: !!p.subbedOut, st }; });
      teams[k] = { formation: r.formation || '', players: pl };
    });
    const last5 = {}; (s.lastFiveGames || []).forEach(t => last5[String((t.team || {}).id) === e.h.id ? 'h' : 'a'] = (t.events || []).map(g => ({ r: g.gameResult, score: (g.homeTeamScore || '') + ' - ' + (g.awayTeamScore || ''), opp: (g.opponent || {}).displayName || '', vs: g.atVs, date: g.gameDate, comp: g.leagueAbbreviation || g.leagueName || '' })));
    const tbl = ((s.standings || {}).groups || []).map(g => ({ name: g.header || '', rows: ((g.standings || {}).entries || []).map(r => { const o = {}; (r.stats || []).forEach(x => o[x.name || x.abbreviation] = x.displayValue); return { id: String(r.id), name: r.team, gp: o.gamesPlayed, gd: o.pointDifferential, pts: o.points }; }) }));
    const link = l => ((l || {}).web || {}).href || '';
    return { ...e, league: { id: String(lg.id || ''), slug: lg.slug || '', name: lg.shortName || lg.name || '' }, venue: (((s.gameInfo || {}).venue || {}).fullName) || '', com, shots, stat, timeline, teams, last5, tables: tbl,
      tv: [...new Set((s.broadcasts || []).map(b => (b.media || {}).name || (b.media || {}).shortName).filter(Boolean))].slice(0, 6),
      watch: (s.leaders || []).flatMap(t => { const l = (t.leaders || []).find(x => x.name === 'goalsLeaders'), p = l && (l.leaders || [])[0], v = p && (p.displayValue || '') + ' ' + (p.shortDisplayValue || ''), n = q => +((q.exec(v || '') || [])[1] || 0); // "Matches: 17, Goals: 3 M: 17, G: 3: A: 2"
        return p && p.athlete && n(/Goals: (\d+)/) ? [{ side: String((t.team || {}).id) === e.h.id ? 'h' : 'a', who: p.athlete.displayName, gp: n(/Matches: (\d+)/), g: n(/Goals: (\d+)/), as: n(/A: (\d+)/) }] : []; }),
      article: s.article && s.article.headline ? { title: s.article.headline, url: link(s.article.links) } : null,
      videos: (s.videos || []).map(v => ({ title: v.headline, url: link(v.links), sec: v.duration })).filter(v => v.url) };
  }

  // ---- Ratings. Every point is listed so the app can show the reason.
  function minutesPlayed(m, p, side) {
    const now = m.state === 'post' ? 90 : clamp(minute(m.clock), 0, 90);
    const on = m.timeline.find(t => t.kind === 'sub' && t.side === side && t.who === p.name), off = m.timeline.find(t => t.kind === 'sub' && t.side === side && t.other === p.name);
    if (!p.start && !p.in) return 0;
    return clamp((off ? off.m : now) - (p.start ? 0 : on ? on.m : now), 0, 120);
  }
  function rate(m) {
    const out = {}, tot = { h: 0, a: 0 };
    m.shots.forEach(s => tot[s.side] += s.xg);
    const detailed = m.shots.some(s => s.x != null);
    for (const k of ['h', 'a']) {
      const T = m.teams[k]; if (!T) continue;
      const opp = k === 'h' ? 'a' : 'h', won = m.state === 'post' && m[k].score > m[opp].score, lost = m.state === 'post' && m[k].score < m[opp].score;
      for (const p of T.players) {
        const mins = minutesPlayed(m, p, k); if (!mins) continue;
        const s = p.st, g = group(p.pos), why = [], add = (label, v) => { v = Math.round(v * 100) / 100; if (v) why.push([label, v]); };
        const n = (c, one, many) => c + ' ' + (c === 1 ? one : many);
        const pens = m.shots.filter(x => x.who === p.name && x.side === k && x.pen), pg = pens.filter(x => x.goal).length, goals = s.totalGoals || 0, open = Math.max(0, goals - pg);
        if (open) add(n(open, 'goal', 'goals'), open * 1.05);
        if (pg) add(n(pg, 'penalty scored', 'penalties scored'), pg * 0.7);
        if (pens.length > pg) add('Penalty missed', -0.7 * (pens.length - pg));
        if (s.goalAssists) add(n(s.goalAssists, 'assist', 'assists'), s.goalAssists * 0.75);
        const kp = m.shots.filter(x => x.assist === p.name && x.side === k && !x.goal).length;
        if (kp) add(n(kp, 'chance created', 'chances created'), Math.min(kp, 5) * 0.22);
        const sot = Math.max(0, (s.shotsOnTarget || 0) - goals); if (sot) add(n(sot, 'other shot on target', 'other shots on target'), Math.min(sot, 5) * 0.12);
        const inv = why.length;
        if (g === 'G') { if (s.saves) add(n(s.saves, 'save', 'saves'), Math.min(s.saves, 8) * 0.17); if (s.goalsConceded) add(n(s.goalsConceded, 'goal conceded', 'goals conceded'), -0.3 * s.goalsConceded); }
        else if (s.goalsConceded && (g === 'D' || g === 'M')) add(n(s.goalsConceded, 'goal conceded', 'goals conceded'), (g === 'D' ? -0.08 : -0.05) * s.goalsConceded);
        if (!s.goalsConceded && mins >= 60 && m.state !== 'pre' && g !== 'F') add(m.state === 'post' ? 'Clean sheet' : 'Clean sheet so far', g === 'G' ? 0.5 : g === 'D' ? 0.45 : 0.15);
        if (detailed && g === 'D' && mins >= 60) add('Quality of chances allowed', clamp((1.4 - tot[opp]) * 0.3, -0.1, 0.35));
        if (s.foulsSuffered) add(n(s.foulsSuffered, 'foul won', 'fouls won'), Math.min(s.foulsSuffered, 5) * 0.07);
        if (s.foulsCommitted) add(n(s.foulsCommitted, 'foul', 'fouls'), -0.06 * s.foulsCommitted);
        if (s.ownGoals) add('Own goal', -1 * s.ownGoals);
        if (s.yellowCards) add('Yellow card', -0.2);
        if (s.redCards) add('Red card', -1.3);
        if (won) add('Team won', 0.25 * Math.min(1, mins / 60)); if (lost) add('Team lost', -0.15 * Math.min(1, mins / 60));
        const v = clamp(6.35 + why.reduce((t, w) => t + w[1], 0), 1, 10);
        out[p.id] = { r: Math.round(v * 10) / 10, base: 6.35, why, mins, side: k, limited: !inv && !(g === 'G' && s.saves), short: mins < 10 };
      }
    }
    return out;
  }
  function best(m, R) { let b = null; for (const k of ['h', 'a']) ((m.teams[k] || {}).players || []).forEach(p => { const r = R[p.id]; if (r && !r.short && (!b || r.r > b.r)) b = { ...p, r: r.r, side: k }; }); return b; }

  // ---- Momentum: shots, corners and free kicks in attack, in 5 minute blocks. Positive is home.
  function momentum(m) {
    const last = m.state === 'post' ? 90 : Math.max(5, minute(m.clock)), n = Math.min(24, Math.ceil(Math.max(last, 1) / 5)), b = Array.from({ length: n }, () => ({ h: 0, a: 0 }));
    const at = x => clamp(Math.ceil(x / 5) - 1, 0, n - 1);
    m.shots.forEach(s => b[at(s.m)][s.side] += 0.5 + s.xg * 2.5);
    m.com.forEach(c => { const t = /^Corner, (.+?)\./.exec(c.text); if (t) b[at(minute(c.min))][m.sideOf ? m.sideOf(t[1]) : t[1].indexOf(m.h.name) === 0 || t[1] === m.h.full ? 'h' : 'a'] += 0.4; });
    return b;
  }

  // ---- Words
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
  function catchUp(m) {
    if (m.state === 'pre') return [];
    const o = [], live = m.state === 'in', { h, a } = m, hs = h.score || 0, as = a.score || 0;
    const lead = hs === as ? null : hs > as ? h : a, other = lead === h ? a : h;
    o.push(lead ? `${lead.name} ${live ? 'lead' : 'beat'} ${other.name} ${Math.max(hs, as)}-${Math.min(hs, as)}${live && m.clock ? ' after ' + m.clock.replace(/'.*/, '') + ' minutes' : ''}.`
      : `${h.name} and ${a.name} ${live ? 'are level' : 'drew'} ${hs}-${as}${live && m.clock ? ' after ' + m.clock.replace(/'.*/, '') + ' minutes' : ''}.`);
    if (h.pens != null && a.pens != null && (h.pens || a.pens)) o.push(`${h.pens > a.pens ? h.name : a.name} won ${Math.max(h.pens, a.pens)}-${Math.min(h.pens, a.pens)} on penalties.`);
    const by = {}; m.timeline.filter(t => t.kind === 'goal').forEach(t => { const k = t.who + (t.own ? ' (own goal)' : ''); (by[k] = by[k] || []).push(t.min + (t.pen ? ' pen' : '')); });
    const g = Object.entries(by).map(([w, x]) => `${w} (${x.join(', ')})`); if (g.length) o.push('Goals: ' + list(g) + '.');
    const reds = m.timeline.filter(t => t.kind === 'red'); if (reds.length) o.push('Sent off: ' + list(reds.map(r => `${r.who} (${r.min})`)) + '.');
    const x = { h: 0, a: 0 }, c = { h: 0, a: 0 }; m.shots.forEach(s => { x[s.side] += s.xg; c[s.side]++; });
    if (m.shots.some(s => s.x != null) && c.h + c.a > 3) {
      const d = x.h - x.a, t = d > 0 ? h : a;
      o.push(Math.abs(d) < 0.4 ? `It ${live ? 'has been' : 'was'} even: ${c.h} shots against ${c.a}, with similar quality.` : `${t.name} ${live ? 'have had' : 'had'} the better chances, about ${Math.max(x.h, x.a).toFixed(1)} expected goals to ${Math.min(x.h, x.a).toFixed(1)}.`);
    }
    return o;
  }
  function worthIt(e) { // 1 to 5, from the scoreboard only. Never says who won.
    if (e.state !== 'post' || isOff(e)) return null;
    const goals = (e.h.score || 0) + (e.a.score || 0), gap = Math.abs((e.h.score || 0) - (e.a.score || 0)); let v = 1 + Math.min(goals, 6) * 0.42;
    if (gap <= 1) v += goals > 1 ? 0.8 : 0.2; if (gap >= 3) v -= 0.6;
    let hs = 0, as = 0, lead = 0, turn = 0; e.det.filter(d => d.goal).forEach(d => { d.side === 'h' ? hs++ : as++; const l = Math.sign(hs - as); if (l && lead && l !== lead) turn = 1; if (l) lead = l; if (minute(d.min) >= 85 && Math.abs(hs - as) <= 1) v += 0.7; });
    if (turn) v += 0.8; if (e.h.red + e.a.red) v += 0.3; if (e.h.pens != null && e.h.pens + e.a.pens) v += 1;
    return clamp(Math.round(v), 1, 5);
  }

  // ---- Tables
  function normTable(j) {
    return (j.children || [j]).filter(g => g.standings).map(g => ({ name: g.name || '', rows: g.standings.entries.map(r => { const s = {}; r.stats.forEach(x => s[x.name] = x.value); const t = r.team;
      return { id: String(t.id), name: t.shortDisplayName || t.displayName, full: t.displayName, abbr: t.abbreviation, logo: ((t.logos || [])[0] || {}).href || '', rank: s.rank || 0, gp: s.gamesPlayed || 0, w: s.wins || 0, d: s.ties || 0, l: s.losses || 0, gf: s.pointsFor || 0, ga: s.pointsAgainst || 0, gd: s.pointDifferential || 0, pts: s.points || 0, note: r.note ? { c: r.note.color, t: r.note.description } : null }; }).sort((a, b) => a.rank - b.rank) }));
  }
  function whatIf(rows, games, picks) { // picks: {eventId: 'h'|'d'|'a'}. A win counts as 1-0.
    const r = rows.map(x => ({ ...x, was: x.rank })), by = {}; r.forEach(x => by[x.id] = x);
    games.forEach(g => { const p = picks[g.id], h = by[g.h.id], a = by[g.a.id]; if (!p || !h || !a) return; h.gp++; a.gp++; if (p === 'd') { h.pts++; a.pts++; } else { const w = p === 'h' ? h : a, l = p === 'h' ? a : h; w.pts += 3; w.gd++; l.gd--; } });
    r.sort((a, b) => b.pts - a.pts || b.gd - a.gd || a.was - b.was).forEach((x, i) => x.rank = i + 1);
    return r;
  }
  const ROUND = [[/play-?offs?$/, 'Play-offs'], [/round-of-(\d+)/, 'Round of $1'], [/quarter/, 'Quarter-finals'], [/semi/, 'Semi-finals'], [/3rd|third/, 'Third place'], [/^finals?$|---?finals?$/, 'Final']];
  function bracket(events) { // newest season that has reached the knockouts
    const ko = events.filter(e => !/group|league-phase|regular|first-phase|qualif/.test(e.stage) && ROUND.some(x => x[0].test(e.stage))), last = Math.max(0, ...ko.map(e => e.sy)); events = ko.filter(e => e.sy === last);
    const out = {}; events.forEach(e => { if (/group|league-phase|regular|first-phase|qualif/.test(e.stage)) return; const r = ROUND.find(x => x[0].test(e.stage)); if (!r) return; const mm = r[0].exec(e.stage), name = r[1].replace('$1', mm[1] || '');
      (out[name] = out[name] || { name, at: e.date, ties: {} }); const o = out[name]; if (e.date < o.at) o.at = e.date; const k = [e.h.id, e.a.id].sort().join('-') + (e.h.name === 'TBD' || /winner|tbd/i.test(e.h.name) ? e.id : ''); (o.ties[k] = o.ties[k] || []).push(e); });
    return Object.values(out).sort((a, b) => a.at < b.at ? -1 : 1).map(r => ({ name: r.name, ties: Object.values(r.ties).map(t => t.sort((a, b) => a.date < b.date ? -1 : 1)) }));
  }

  // ---- Predictions
  function appPick(e) { // from each side's points per game this season, plus home advantage
    const ppg = s => { const m = /(\d+)-(\d+)-(\d+)/.exec(s.record || ''); if (!m) return 1.35; const n = +m[1] + +m[2] + +m[3]; return n ? (+m[1] * 3 + +m[2]) / n : 1.35; }; // wins-draws-losses
    const diff = ppg(e.h) - ppg(e.a);
    return { h: clamp(Math.round(1.5 + diff * 0.6), 0, 4), a: clamp(Math.round(1.1 - diff * 0.55), 0, 4) };
  }
  function points(p, r) { return p.h === r.h && p.a === r.a ? 3 : Math.sign(p.h - p.a) === Math.sign(r.h - r.a) ? 1 : 0; }

  // The competition a team plays most, leaving out cups and friendlies when it has a league.
  function homeLeague(es, leagues) {
    const n = {}; for (const e of es) { const l = leagues.find(x => x[0] === e.lid || x[1] === e.slug); if (l && !/friendly/.test(l[1])) n[l[1]] = (n[l[1]] || 0) + (l[3] ? 1 : 1000); }
    return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '';
  }
  const api = { homeLeague, num, clamp, minute, etDay, espnDays, sameDay, normEvent, isOff, isStale, xg, normMatch, lines, group, rate, best, momentum, catchUp, worthIt, normTable, whatIf, bracket, appPick, points };
  if (typeof module !== 'undefined') module.exports = api; else root.L = api;
})(typeof window !== 'undefined' ? window : globalThis);
