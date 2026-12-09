/* 人の一覧: 読み込み・さがす・並べる・取り込む
   人 = { id, name, kana, kanaGuess, company, dept, title, tel, mobile, fax, email, zip, addr, url, note,
          met: [{ date, place }], img, back, contact: 'none' | 'done' | 'changed', added, seen, batch, sample } */
'use strict';
M.data = (function () {
  let people = [];
  let settings = {};

  async function load() {
    people = await M.store.get('people', []);
    settings = await M.store.get('settings', {});
    if (!settings.reader) settings.reader = M.READER;
  }
  const save = () => M.store.set('people', people.slice());
  const saveSettings = () => M.store.set('settings', Object.assign({}, settings));
  const all = () => people;
  const byId = id => people.find(p => p.id === id);

  // ---------- さがす ----------
  function hay(p) {
    return M.norm([p.name, p.kana, p.company, p.dept, p.title, p.email, p.addr, p.zip, p.url, p.note, ...(p.met || []).map(m => m.place)].join(' '));
  }
  function search(list, q) {
    const n = M.norm(q);
    if (!n) return list;
    const hn = M.hira(n), d = M.digits(q);
    const onlyNum = /^[\d\s\-()+]+$/.test(q.normalize('NFKC'));
    return list.filter(p => {
      const h = hay(p);
      if (!onlyNum && (h.includes(n) || M.hira(h).includes(hn))) return true;
      if (d.length >= 2 && [p.tel, p.mobile, p.fax].some(t => M.digits(t).includes(d))) return true;
      return false;
    });
  }

  // ---------- 並べる ----------
  const byKana = (a, b) => M.sortKey(a).localeCompare(M.sortKey(b), 'ja') || (a.name || '').localeCompare(b.name || '', 'ja');
  const lastMet = p => (p.met && p.met.length ? p.met[p.met.length - 1] : { date: '', place: '' });
  const coName = s => M.norm(s).replace(/株式会社|有限会社|合同会社|一般社団法人|\(株\)|\(有\)/g, '');

  // tab: all | recent | todo、group: kana | met | co → [{ head, people }]
  function view(tab, group, q) {
    let list = people;
    if (tab === 'recent') {
      const since = Date.now() - 30 * 864e5;
      list = list.filter(p => !p.sample && Date.parse(p.seen || p.added || 0) >= since);
    } else if (tab === 'todo') list = list.filter(p => p.contact !== 'done');
    list = search(list, q || '');
    if (tab === 'recent' && group === 'kana') {
      return [{ head: '', people: list.slice().sort((a, b) => (b.seen || '').localeCompare(a.seen || '') || byKana(a, b)) }];
    }
    if (group === 'met') {
      const m = new Map();
      list.slice().sort((a, b) => lastMet(b).date.localeCompare(lastMet(a).date) || byKana(a, b)).forEach(p => {
        const k = lastMet(p);
        const key = k.date + '|' + k.place;
        if (!m.has(key)) m.set(key, { head: k.date ? `${M.dot(k.date)}  ${k.place || ''}` : '会った日なし', people: [] });
        m.get(key).people.push(p);
      });
      return [...m.values()];
    }
    if (group === 'co') {
      const m = new Map();
      list.slice().sort((a, b) => coName(a.company).localeCompare(coName(b.company), 'ja') || byKana(a, b)).forEach(p => {
        const key = coName(p.company);
        if (!m.has(key)) m.set(key, { head: p.company || '会社なし', people: [] });
        m.get(key).people.push(p);
      });
      return [...m.values()];
    }
    const m = new Map();
    list.slice().sort(byKana).forEach(p => {
      const g = M.gyou(p.kana || p.name);
      if (!m.has(g)) m.set(g, { head: g, people: [] });
      m.get(g).people.push(p);
    });
    const order = [...M.KANA, '他'];
    return [...m.values()].sort((a, b) => order.indexOf(a.head) - order.indexOf(b.head));
  }

  // ---------- 同じ人か ----------
  function same(a, b) {
    const em = x => M.norm(x.email);
    if (em(a) && em(a) === em(b)) return true;
    const mob = x => M.digits(x.mobile);
    if (mob(a).length >= 9 && mob(a) === mob(b)) return true;
    const nm = x => M.norm(x.name);
    if (nm(a) && nm(a) === nm(b)) {
      if (coName(a.company) && coName(a.company) === coName(b.company)) return true;
      if (M.digits(a.tel).length >= 9 && M.digits(a.tel) === M.digits(b.tel)) return true;
      if (!coName(a.company) || !coName(b.company)) return true;
    }
    return false;
  }
  const CONTACT = ['name', 'kana', 'company', 'dept', 'title', 'tel', 'mobile', 'fax', 'email', 'zip', 'addr', 'url'];

  // ---------- 取り込む ----------
  // 読み取りページの「渡す」でコピーされた文字(JSON)を調べる
  function parse(text) {
    let o;
    try { o = JSON.parse(String(text || '').trim()); } catch (e) { return { err: '名刺アプリ用の中身ではありません。読み取りページの「渡す」を押してから、もう一度貼り付けてください' }; }
    if (!o || o.app !== 'meishi' || !Array.isArray(o.cards)) return { err: '名刺アプリ用の中身ではありません。読み取りページの「渡す」を押してから、もう一度貼り付けてください' };
    if (!o.cards.length) return { err: '名刺が1枚も入っていません' };
    const str = v => (typeof v === 'string' ? v.trim() : '');
    const img = v => (typeof v === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(v) ? v : '');
    const cards = o.cards.map(c => {
      const x = {};
      M.FIELDS.forEach(f => { x[f] = str(c[f]); });
      x.kanaGuess = !!c.kanaGuess;
      x.img = img(c.img);
      x.back = img(c.back);
      return x;
    }).filter(c => c.name || c.company || c.tel || c.email || c.mobile);
    const when = { date: /^\d{4}-\d{2}-\d{2}$/.test(o.when && o.when.date) ? o.when.date : '', place: str(o.when && o.when.place) };
    return { cards, when, at: str(o.at) };
  }

  // 取り込む前に、新しい人・前からいる人・変わった所を出す
  function plan(parsed) {
    const pool = people.map(p => ({ p, from: 'old' }));
    const items = parsed.cards.map(c => {
      const hit = pool.find(x => same(x.p, c));
      const item = { card: c, match: hit ? hit.p : null, from: hit ? hit.from : 'new', changes: [] };
      if (hit) {
        CONTACT.concat('note').forEach(f => {
          if (c[f] && M.norm(c[f]) !== M.norm(hit.p[f])) item.changes.push({ f, from: hit.p[f] || '', to: c[f] });
        });
      } else pool.push({ p: c, from: 'batch' });
      return item;
    });
    return {
      when: parsed.when, at: parsed.at, items,
      fresh: items.filter(i => !i.match),
      known: items.filter(i => i.match && i.from === 'old'),
      imgs: items.filter(i => i.card.img).length
    };
  }

  async function apply(pl) {
    const now = M.now(), batch = M.uid();
    const made = new Map(); // このとき新しく作った人(同じ取り込みの中で2回出たとき)
    for (const it of pl.items) {
      const c = it.card;
      const twice = it.match && made.has(it.match);
      let p = it.match && (made.get(it.match) || (people.includes(it.match) ? it.match : null));
      if (!p) {
        p = { id: M.uid(), met: [], contact: 'none', added: now };
        people.push(p);
        made.set(c, p);
      }
      let changed = false;
      M.FIELDS.forEach(f => {
        if (!c[f] || c[f] === p[f] || (twice && p[f])) return;
        if (CONTACT.includes(f) && p[f]) changed = true;
        p[f] = c[f];
        if (f === 'kana') p.kanaGuess = c.kanaGuess;
      });
      if (pl.when.date || pl.when.place) {
        if (!p.met.some(m => m.date === pl.when.date && m.place === pl.when.place)) p.met.push({ date: pl.when.date, place: pl.when.place });
        p.met.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
      }
      if (c.img && !(twice && p.img)) { M.store.set('img:' + p.id, c.img); p.img = true; }
      if (c.back && !(twice && p.back)) { M.store.set('imgb:' + p.id, c.back); p.back = true; }
      if (changed && p.contact === 'done') p.contact = 'changed';
      p.seen = now;
      p.batch = batch;
      delete p.sample;
    }
    save();
    await M.store.flushAll();
    return batch;
  }

  // ---------- 直す・消す ----------
  function update(id, vals) {
    const p = byId(id);
    if (!p) return;
    let changed = false;
    M.FIELDS.forEach(f => {
      if (f in vals && (vals[f] || '') !== (p[f] || '')) { if (CONTACT.includes(f)) changed = true; p[f] = vals[f]; }
    });
    if ('kana' in vals) p.kanaGuess = false;
    if (vals.met) p.met = vals.met;
    if (changed && p.contact === 'done') p.contact = 'changed';
    save();
  }
  function remove(id) {
    const i = people.findIndex(p => p.id === id);
    if (i < 0) return;
    people.splice(i, 1);
    M.store.del('img:' + id);
    M.store.del('imgb:' + id);
    save();
  }
  function setContact(ids, v) {
    ids.forEach(id => { const p = byId(id); if (p) p.contact = v; });
    save();
  }
  const img = (id, back) => M.store.get((back ? 'imgb:' : 'img:') + id);

  // 見本(架空の人)を入れる / 消す
  async function addSample() {
    const list = await M.sample.people();
    for (const s of list) {
      const p = Object.assign({ id: M.uid(), contact: 'none', added: M.now(), seen: M.now(), sample: true }, s.p);
      M.store.set('img:' + p.id, s.img);
      p.img = true;
      people.push(p);
    }
    save();
  }
  function removeSample() {
    people.filter(p => p.sample).forEach(p => { M.store.del('img:' + p.id); M.store.del('imgb:' + p.id); });
    people = people.filter(p => !p.sample);
    save();
  }
  async function reload() { await M.store.flushAll(); people = await M.store.get('people', []); settings = await M.store.get('settings', {}); if (!settings.reader) settings.reader = M.READER; }

  return {
    load, reload, all, byId, view, search, parse, plan, apply, update, remove, setContact, img, save,
    addSample, removeSample, lastMet, same,
    get settings() { return settings; }, saveSettings
  };
})();
