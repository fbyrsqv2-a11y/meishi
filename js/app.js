/* 名刺アプリの動き: 画面の大きさ・一覧・詳細・取り込み・連絡先・設定 */
'use strict';
(function () {
  const S = M.state = {
    mode: 'spread', side: 'L', tab: 'all', group: 'kana', q: '', sel: null,
    right: 'detail', backSide: false, imp: { stage: 'ask' }, delArm: false, wipeArm: false
  };
  let app, pgL, pgR, list, kx, cnt, cntu, tabsEl, grp, qIn, clr, cam, ntab;
  let N = 9; // 1ページの行の数(画面の高さで変わる)
  const $ = s => document.querySelector(s);
  const todoList = () => M.data.all().filter(p => p.contact !== 'done').sort((a, b) => M.sortKey(a).localeCompare(M.sortKey(b), 'ja'));

  /* ---------- 画面の大きさ ----------
     横幅 760 以上の横長 = 開いた画面(見開き)、それ以外 = 閉じた画面(1ページ)
     行は 40 ずつで、入るだけ入れる。上の余白は 10 以上。あまりは上下に分け、左右のページの線の高さをそろえる */
  const screenSize = () => [document.documentElement.clientWidth, document.documentElement.clientHeight];
  function layout() {
    const [w, h] = screenSize();
    const mode = ((w >= 760 && w > h) || w >= 1000) ? 'spread' : 'single';
    if (mode !== S.mode) { S.mode = mode; S.side = 'L'; }
    app.className = `${S.mode} side-${S.side}`;
    const ph = pgL.clientHeight;
    const fixed = 88 + 40 + 64, top = 10;
    let n, pt, pb;
    if (S.mode === 'spread') {
      const avail = ph - fixed - top;
      n = Math.max(3, Math.floor(avail / 40));
      const extra = Math.max(0, avail - n * 40);
      pb = Math.floor(extra / 2); pt = top + extra - pb;
    } else {
      const avail = ph - fixed - top;
      n = Math.max(3, Math.floor(avail / 40));
      pt = top + Math.max(0, avail - n * 40); pb = 0;
    }
    app.style.setProperty('--n', n);
    app.style.setProperty('--pt', pt + 'px');
    app.style.setProperty('--pb', pb + 'px');
    const changed = n !== N;
    N = n;
    return changed;
  }

  /* ---------- 左のページ ---------- */
  function renderL() {
    kHold = null;
    const all = M.data.all();
    const gs = M.data.view(S.tab, S.group, S.q);
    const shown = gs.reduce((a, g) => a + g.people.length, 0);
    cnt.textContent = (S.q || S.tab !== 'all') ? shown : all.length;
    cntu.textContent = S.q ? '人 見つかりました' : (S.tab !== 'all' ? '人' : '');
    tabsEl.innerHTML = M.views.tabs(S, all.filter(p => p.contact !== 'done').length);
    grp.innerHTML = M.views.groups(S);
    let html = M.views.list(S, gs, all.length);
    if (S.tab === 'todo' && S.mode === 'single' && shown) html = `<button class="row go" data-act="contacts"><span class="v2">まとめて連絡先に入れる</span><span class="ar">›</span></button>` + html;
    list.innerHTML = html;
    kx.innerHTML = M.views.kana(S, new Set(gs.map(g => g.head)));
    kx.hidden = !kx.innerHTML;
    clr.hidden = !S.q;
    cam.href = M.data.settings.reader || M.READER;
    ntab.innerHTML = M.views.ntab(S);
    fitList();
    markKana();
    return gs;
  }

  /* ---------- 右のページ ---------- */
  function renderR() {
    const p = S.sel && M.data.byId(S.sel);
    const reader = M.data.settings.reader || M.READER;
    let html;
    if (S.right === 'edit' && p) html = M.views.edit(S, p, N);
    else if (S.right === 'import') html = S.imp.stage === 'plan' ? M.views.importPlan(S, N) : M.views.importAsk(S, N);
    else if (S.right === 'contacts') html = M.views.contacts(S, todoList(), N);
    else if (S.right === 'settings') html = M.views.settings(S, '…', N);
    else if (!M.data.all().length) html = M.views.start(S, reader, N);
    else if (p) html = M.views.detail(S, p, N);
    else html = `<div class="hd"><div class="top"><span class="lb">名刺</span></div></div><div class="r0"><span class="mu">左の一覧から選ぶ</span></div><div class="rows"></div>`;
    pgR.innerHTML = html + '<div class="sl" aria-hidden="true" hidden><i></i></div>';
    pgR.querySelectorAll('img[data-img]').forEach(async im => {
      const src = await M.data.img(im.dataset.img, S.backSide);
      if (src && im.isConnected) im.src = src;
    });
    if (S.right === 'settings') fillInfo();
    if (S.right === 'import' && S.imp.stage === 'ask') bindPasteBox();
    ntab.innerHTML = M.views.ntab(S);
    fitRows();
  }

  /* ---------- 長い名前・会社(一覧) ----------
     名前を先に見せ、長い会社は右で2行に折り返す。2行になったものだけ .w を付けて行の中央に置く */
  function fitList(root = list) {
    const els = [...root.querySelectorAll('.it .nm, .it .co, .sh > :first-child, .go > .v2')];
    els.forEach(el => el.classList.remove('w', 's'));
    els.map(el => el.getClientRects().length && el.offsetHeight > parseFloat(getComputedStyle(el).fontSize) * 2.2).forEach((two, i) => els[i].classList.toggle('w', !!two));
    // 2行でも入らない名前は、字を一段小さく
    els.filter(el => el.matches('.nm.w') && el.scrollHeight > el.clientHeight + 2).forEach(el => el.classList.add('s'));
  }

  /* ---------- 長い名前・会社・部署(詳細の見出し) ----------
     名前は1行に入るまで字を小さくする(小さくなりすぎるなら2行)。会社・部署・役職は1つの行に2行まで、
     3行なら行の間をつめて上の余白も使い、1つの行に収める(下の住所を見せるため)。それでも入らないときは見出しの行を 40 ふやし、下の行の数を同じだけへらす(線の高さは左とそろったまま) */
  function fitHead() {
    const nm = pgR.querySelector('.who div.nmb');
    if (nm) {
      nm.classList.remove('w'); nm.style.fontSize = '';
      if (nm.scrollWidth > nm.clientWidth) {
        let px = Math.floor(parseFloat(getComputedStyle(nm).fontSize) * nm.clientWidth / nm.scrollWidth);
        nm.style.fontSize = px + 'px';
        if (px >= 17 && nm.scrollWidth > nm.clientWidth) nm.style.fontSize = --px + 'px';
        if (px < 17) { nm.style.fontSize = ''; nm.classList.add('w'); }
      }
    }
    const r0 = pgR.querySelector('.r0.org');
    pgR.style.removeProperty('--n');
    if (!r0) return;
    r0.classList.remove('m', 'm3'); r0.style.cssText = '';
    const sp = r0.firstElementChild;
    sp.style.marginTop = '';
    if (sp.scrollWidth <= sp.clientWidth) return;
    r0.classList.add('m');
    if (sp.offsetHeight > 34) {
      r0.classList.add('m3');
      if (sp.offsetHeight <= 44) { r0.style.paddingTop = '0'; sp.style.marginTop = 36 - sp.offsetHeight + 'px'; return; }
      r0.classList.remove('m3');
    }
    const h = sp.offsetHeight, k = Math.ceil((h + 6) / 40);
    r0.style.height = k * 40 + 'px';
    r0.style.paddingTop = (k * 40 - h) / 2 + 'px';
    if (k > 1) pgR.style.setProperty('--n', Math.max(2, N - k + 1));
  }

  /* ---------- 長い文字の行(wr) ----------
     住所などは幅で折り返して全部見せる。1つの行(40)に2行まで入れ、入らなければ行を 40 ずつふやす。
     書く欄は 40 ずつ伸ばす。ふえた分だけ下の空き行を減らす(へったら足す)。線の高さは左のページとそろったまま */
  function grow(ta) {
    ta.style.height = '40px';
    ta.style.height = Math.max(1, Math.round(ta.scrollHeight / 40)) * 40 + 'px';
  }
  function fitRows() {
    fitHead();
    const box = pgR.querySelector('.rows');
    if (!box) return;
    fitList(box);
    const meta = box.querySelector('.meta'), pl = box.querySelector('.pl');
    if (pl) { meta.classList.remove('tight'); meta.classList.toggle('tight', pl.scrollWidth > pl.clientWidth); }
    box.querySelectorAll('textarea.wr').forEach(grow);
    box.querySelectorAll('.row.wr:not(.e)').forEach(r => {
      r.classList.remove('m'); r.style.cssText = '';
      const v = r.querySelector('.fv, .v2');
      if (!v || v.offsetHeight <= 41) return;
      r.classList.add('m');
      const k = Math.ceil((v.offsetHeight + 6) / 40);
      r.style.height = k * 40 + 'px';
      r.style.paddingTop = (k * 40 - v.offsetHeight) / 2 + 'px';
    });
    const want = box.clientHeight;
    let h = [...box.children].reduce((a, c) => a + c.offsetHeight, 0);
    for (let b = box.querySelectorAll(':scope > .row.blank'), i = b.length - 1; h > want && i >= 0; i--, h -= 40) b[i].remove();
    for (; h + 40 <= want; h += 40) box.insertAdjacentHTML('beforeend', '<div class="row blank" aria-hidden="true"></div>');
    markMore();
  }
  // 下に続きがあるときだけ、右の余白に小さなつまみを出す(今どこを見ているか)
  function markMore() {
    const box = pgR.querySelector('.rows'), sl = pgR.querySelector('.sl');
    if (!box || !sl) return;
    const h = box.clientHeight, more = box.scrollHeight - h;
    sl.hidden = more <= 1;
    if (sl.hidden) return;
    sl.style.top = box.offsetTop + 'px'; sl.style.height = h + 'px';
    sl.firstElementChild.style.top = 8 + Math.min(1, Math.max(0, box.scrollTop / more)) * (h - 34) + 'px';
  }

  async function fillInfo() {
    const all = M.data.all();
    const bytes = await M.store.size();
    const el = pgR.querySelector('.r0 span');
    if (el) el.textContent = `${all.length} 人 ・ 名刺の絵 ${all.filter(p => p.img).length} 枚${bytes ? ` ・ ${(bytes / 1048576).toFixed(1)} MB` : ''}`;
  }

  function render() {
    const gs = renderL();
    // 開いた画面では、選んでいない・見えない人を選んでいるときは一覧の最初の人を出す
    if (S.mode === 'spread' && S.right === 'detail') {
      const ids = gs.flatMap(g => g.people.map(p => p.id));
      if (!S.sel || !ids.includes(S.sel)) {
        S.sel = ids[0] || null;
        S.backSide = false;
        list.querySelectorAll('.it').forEach(b => b.classList.toggle('on', b.dataset.id === S.sel));
      }
    }
    renderR();
  }

  function side(s) {
    S.side = s;
    app.classList.toggle('side-R', s === 'R');
    app.classList.toggle('side-L', s === 'L');
    ntab.innerHTML = M.views.ntab(S);
  }
  const openRight = (right) => { S.right = right; if (S.mode === 'single') side('R'); renderR(); };

  /* ---------- 五十音の目次 ---------- */
  // 押す・なぞって動かす。つまみは字の位置にだけ止まり、一覧もその頭文字の先頭へ動く
  let kHold = null; // 目次で選んだ字。「わ」のように一覧の下の端で先頭まで上がらない字でも、一覧に触るまでつまみを戻さない
  let kDragged = 0;
  function setKana(g) {
    kx.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === g));
    const i = M.KANA.indexOf(g), f = kx.querySelector('.fk');
    if (!f) return;
    f.hidden = i < 0;
    if (i >= 0) f.style.setProperty('--i', i);
  }
  function markKana() {
    if (kx.hidden) return;
    if (kHold) { setKana(kHold); return; }
    let g = null;
    for (const el of list.querySelectorAll('.it[data-g]')) { if (el.offsetTop + 20 >= list.scrollTop) { g = el.dataset.g; break; } }
    setKana(g);
  }
  function jumpKana(k) {
    const el = list.querySelector(`.it[data-g="${k}"]`);
    if (!el) return;
    kHold = k;
    list.scrollTop = el.offsetTop;
    setKana(k);
  }
  function bindKana() {
    const bub = $('#kbub');
    let id = null, now = null;
    // 指の高さにいちばん近い、人のいる字
    const near = y => {
      const r = kx.getBoundingClientRect(), h = r.height / M.KANA.length;
      let best = null, d = Infinity;
      kx.querySelectorAll('button:not(:disabled)').forEach(b => { const x = Math.abs(r.top + (M.KANA.indexOf(b.dataset.v) + .5) * h - y); if (x < d) { d = x; best = b.dataset.v; } });
      return best;
    };
    const go = y => {
      const k = near(y);
      if (!k || k === now) return;
      now = k;
      jumpKana(k);
      bub.textContent = k;
      bub.style.setProperty('--i', M.KANA.indexOf(k));
    };
    const end = e => {
      if (e.pointerId !== id) return;
      id = now = null; kDragged = Date.now();
      list.style.overflowY = '';
      kx.classList.remove('drag'); bub.classList.remove('on');
    };
    kx.addEventListener('pointerdown', e => {
      if (id !== null || (e.pointerType === 'mouse' && e.button)) return;
      id = e.pointerId; now = null;
      try { kx.setPointerCapture(id); } catch (err) { /* 指がもう離れているとき */ }
      list.style.overflowY = 'hidden'; // はらった勢いで動いている一覧を止める
      go(e.clientY);
      kx.classList.add('drag'); bub.classList.add('on');
    });
    kx.addEventListener('pointermove', e => { if (e.pointerId === id) go(e.clientY); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => kx.addEventListener(t, end));
    ['pointerdown', 'wheel'].forEach(t => list.addEventListener(t, () => { kHold = null; }, { passive: true }));
  }

  /* ---------- 取り込む ---------- */
  function takeText(text) {
    const r = M.data.parse(text);
    if (r.err) { S.imp = { stage: 'ask', err: r.err }; renderR(); return; }
    S.imp = { stage: 'plan', plan: M.data.plan(r) };
    renderR();
  }
  function bindPasteBox() {
    const box = $('#pbox');
    if (!box) return;
    box.addEventListener('paste', e => {
      e.preventDefault();
      const t = e.clipboardData && e.clipboardData.getData('text/plain');
      box.blur();
      takeText(t || '');
    });
    box.addEventListener('beforeinput', e => { if (e.inputType !== 'insertFromPaste') e.preventDefault(); });
    const f = $('#impfile');
    f.addEventListener('change', async () => { if (f.files[0]) takeText(await f.files[0].text()); });
  }
  async function doImport() {
    const pl = S.imp.plan;
    const batch = await M.data.apply(pl);
    const first = M.data.all().find(p => p.batch === batch);
    S.tab = 'recent'; S.group = 'kana'; S.q = ''; qIn.value = '';
    S.sel = first ? first.id : null; S.right = 'detail'; S.imp = { stage: 'ask' }; S.backSide = false;
    if (S.mode === 'single') side('L');
    list.scrollTop = 0;
    render();
    M.toast(`${pl.items.length} 枚を取り込みました(新しい人 ${pl.fresh.length}・登録ずみ ${pl.known.length})`, 3600);
  }

  /* ---------- 直す ---------- */
  function saveEdit() {
    const p = M.data.byId(S.sel);
    if (!p) return;
    const v = {};
    pgR.querySelectorAll('[data-f]').forEach(i => { v[i.dataset.f] = i.value.trim(); });
    const met = (p.met || []).slice();
    const last = met.length ? met[met.length - 1] : null;
    if (v.metdate || v.metplace) {
      if (last) met[met.length - 1] = { date: v.metdate, place: v.metplace }; else met.push({ date: v.metdate, place: v.metplace });
    } else if (last) met.pop();
    delete v.metdate; delete v.metplace;
    v.met = met;
    if (!v.name && !v.company) { M.toast('名前か会社を入れてください'); return; }
    M.data.update(p.id, v);
    S.right = 'detail';
    render();
    M.toast('保存しました');
  }

  /* ---------- 連絡先 ---------- */
  async function giveContacts(people) {
    if (!people.length) return;
    const r = await M.vcard.give(people);
    if (r === 'cancel') return;
    M.data.setContact(people.map(p => p.id), 'done');
    render();
    M.toast(r === 'shared' ? `${people.length} 人を連絡先へ渡しました` : 'ファイルを保存しました。開いて「連絡先に追加」を押してください', 3600);
  }

  /* ---------- 設定 ---------- */
  async function backup() {
    const data = await M.store.dump();
    const text = JSON.stringify({ app: 'meishi-backup', v: 1, at: M.now(), data });
    const r = await M.giveFile(`名刺のバックアップ-${M.today()}.json`, text, 'application/json');
    if (r !== 'cancel') M.toast('バックアップを書き出しました');
  }
  async function restoreFrom(file) {
    let o;
    try { o = JSON.parse(await file.text()); } catch (e) { o = null; }
    if (!o || o.app !== 'meishi-backup' || !o.data) { M.toast('名刺のバックアップではありません'); return; }
    await M.store.restore(o.data);
    await M.data.reload();
    S.sel = null; S.right = 'detail'; S.tab = 'all';
    render();
    M.toast(`読み込みました(${M.data.all().length} 人)`);
  }

  /* ---------- 押したとき ---------- */
  async function onClick(e) {
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const act = el.dataset.act, v = el.dataset.v;
    if (act !== 'del') S.delArm = false;
    if (act !== 'wipe') S.wipeArm = false;
    switch (act) {
      case 'pick': {
        S.sel = el.dataset.id; S.right = 'detail'; S.backSide = false;
        list.querySelectorAll('.it').forEach(b => b.classList.toggle('on', b.dataset.id === S.sel));
        if (S.mode === 'single') side('R');
        renderR();
        break;
      }
      case 'tab': S.tab = v; S.sel = null; S.right = (v === 'todo' && S.mode === 'spread') ? 'contacts' : 'detail'; list.scrollTop = 0; render(); break;
      case 'grp': S.group = v; list.scrollTop = 0; render(); break;
      case 'knob': { const o = ['kana', 'met', 'co']; S.group = o[(o.indexOf(S.group) + 1) % o.length]; list.scrollTop = 0; render(); break; }
      case 'g-kana': case 'g-met': case 'g-co':
        S.group = act.slice(2); if (S.right !== 'detail') S.right = 'detail'; side('L'); list.scrollTop = 0; render(); break;
      case 'kana': if (Date.now() - kDragged > 500) jumpKana(v); break; // 指・マウスは bindKana が受ける。ここは読み上げ・キーボード用
      case 'clr': S.q = ''; qIn.value = ''; render(); break;
      case 'import': S.imp = { stage: 'ask' }; openRight('import'); break;
      case 'contacts': openRight('contacts'); break;
      case 'settings': openRight('settings'); break;
      case 'close': S.right = 'detail'; if (S.mode === 'single') side('L'); render(); break;
      case 'back': if (S.right !== 'detail') S.right = 'detail'; side('L'); break;
      case 'edit': S.right = 'edit'; renderR(); break;
      case 'cancel': S.right = 'detail'; renderR(); break;
      case 'save': saveEdit(); break;
      case 'del':
        // 1回目はボタンの字だけ変える(画面を描き直すと、書きかけの内容が消える)
        if (!S.delArm) { S.delArm = true; el.innerHTML = el.querySelector('.ci').outerHTML + '<span class="red">もう一度押す</span>'; M.toast('もう一度押すと、この人が消えます'); break; }
        S.delArm = false; M.data.remove(S.sel); S.sel = null; S.right = 'detail';
        if (S.mode === 'single') side('L');
        render(); M.toast('消しました'); break;
      case 'side': S.backSide = v === 'b'; renderR(); break;
      case 'zoom': {
        const im = pgR.querySelector('img.pic');
        if (!im || !im.src) break;
        const z = document.createElement('div');
        z.className = 'big-card';
        z.innerHTML = `<img alt="" src="${im.src}"><span class="lb">押すと閉じる</span>`;
        z.addEventListener('click', () => z.remove());
        pgR.appendChild(z);
        break;
      }
      case 'vcf': { const p = M.data.byId(S.sel); if (p) giveContacts([p]); break; }
      case 'vcfall': giveContacts(todoList()); break;
      case 'vcfopen': M.vcard.open(todoList()); break;
      case 'vcfdone': {
        const ids = todoList().map(p => p.id);
        M.data.setContact(ids, 'done'); render(); M.toast(`${ids.length} 人を「登録済み」にしました`); break;
      }
      case 'paste':
        try {
          if (!navigator.clipboard || !navigator.clipboard.readText) throw new Error('no');
          takeText(await navigator.clipboard.readText());
        } catch (err) {
          S.imp = { stage: 'ask', err: '貼り付けできませんでした。下の「ここを長押し」から貼り付けてください' };
          renderR();
        }
        break;
      case 'pickfile': { const f = $('#impfile'); if (f) f.click(); break; }
      case 'doimport': doImport(); break;
      case 'backup': backup(); break;
      case 'restore': {
        const f = $('#bkfile');
        f.onchange = () => { if (f.files[0]) restoreFrom(f.files[0]); };
        f.click();
        break;
      }
      case 'sample':
        await M.data.addSample(); S.right = 'detail'; S.sel = null; S.tab = 'all';
        if (S.mode === 'single') side('L');
        render(); M.toast('見本の名刺を 9 枚入れました(架空の人です)'); break;
      case 'unsample': M.data.removeSample(); S.sel = null; render(); M.toast('見本の名刺を消しました'); break;
      case 'wipe':
        if (!S.wipeArm) { S.wipeArm = true; renderR(); break; }
        S.wipeArm = false; await M.store.restore({}); await M.data.reload(); S.sel = null; S.right = 'detail'; S.tab = 'all';
        if (S.mode === 'single') side('L');
        render(); M.toast('全部消しました'); break;
    }
  }

  /* ---------- 閉じた画面: 右へはらうと一覧へ戻る ---------- */
  function bindSwipe() {
    let sx = 0, sy = 0, on = false;
    pgR.addEventListener('pointerdown', e => { if (S.mode !== 'single' || e.target.closest('input,textarea,[contenteditable]')) return; sx = e.clientX; sy = e.clientY; on = true; });
    pgR.addEventListener('pointerup', e => {
      if (!on) return;
      on = false;
      if (e.clientX - sx > 70 && Math.abs(e.clientY - sy) < 50) { if (S.right === 'edit') S.right = 'detail'; side('L'); }
    });
    pgR.addEventListener('pointercancel', () => { on = false; });
  }

  async function boot() {
    app = $('#app'); pgL = $('.pg.L'); pgR = $('.pg.R'); ntab = $('.ntab');
    pgL.innerHTML = M.views.left();
    list = $('#list'); kx = $('#kx'); cnt = $('#cnt'); cntu = $('#cntu');
    tabsEl = $('#tabs'); grp = $('#grp'); qIn = $('#q'); clr = pgL.querySelector('.clr'); cam = $('#cam');
    await M.store.init();
    await M.data.load();
    document.addEventListener('click', onClick);
    qIn.addEventListener('input', () => { S.q = qIn.value; if (S.right !== 'detail' && S.mode === 'spread' && S.right !== 'edit') S.right = 'detail'; render(); });
    qIn.addEventListener('keydown', e => { if (e.key === 'Enter') qIn.blur(); });
    qIn.closest('form') && qIn.closest('form').addEventListener('submit', e => e.preventDefault());
    list.addEventListener('scroll', () => requestAnimationFrame(markKana), { passive: true });
    pgR.addEventListener('scroll', () => requestAnimationFrame(markMore), { passive: true, capture: true });
    // 折り返す欄: 改行は入れない(Enter で閉じる・貼り付けた改行は空白に)
    pgR.addEventListener('input', e => {
      const ta = e.target;
      if (!ta.matches('textarea.wr')) return;
      if (/[\r\n]/.test(ta.value)) { const at = ta.selectionStart; ta.value = ta.value.replace(/\r?\n|\r/g, ' '); ta.setSelectionRange(at, at); }
      fitRows();
    });
    pgR.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('textarea.wr') && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); e.target.blur(); }
    });
    pgR.addEventListener('change', e => {
      if (e.target.id === 'reader') {
        const u = e.target.value.trim();
        if (/^https:\/\//.test(u)) { M.data.settings.reader = u; M.data.saveSettings(); cam.href = u; M.toast('読み取りページを変えました'); } else M.toast('https:// で始まる URL を入れてください');
      }
    });
    bindSwipe();
    bindKana();
    layout();
    render();
    // 画面の大きさが変わったら行の数を決め直す。
    // iPhone では、起動中や裏にいる間に大きさが変わっても resize が来ないことがある(高さ 0 のときの「3行」のまま残る)。
    // そこで、ページの枠そのものの大きさの変化(ResizeObserver)と、前に戻ったときにも決め直す
    let rt;
    const relayout = () => { clearTimeout(rt); rt = setTimeout(() => { const m = S.mode; if (layout() || m !== S.mode) render(); else { fitList(); fitRows(); } }, 120); };
    addEventListener('resize', relayout);
    addEventListener('pageshow', relayout);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) relayout(); });
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(app.querySelector('.stage'));
    if (document.fonts) document.fonts.ready.then(() => { fitList(); markKana(); fitRows(); }); // 字の形が決まると折り返しが変わる
    keepFresh();
    window.__meishiReady = true;
  }

  /* ---------- 新しい版に切りかえる(手帳アプリと同じ仕組み) ---------- */
  function keepFresh() {
    if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
    const sw = navigator.serviceWorker;
    const had = !!sw.controller;
    let reg = null, checked = 0, want = false, timer = 0;
    sw.register('sw.js').then(r => { reg = r; checked = Date.now(); }).catch(() => {});
    const check = () => { if (reg && Date.now() - checked > 10000) { checked = Date.now(); reg.update().catch(() => {}); } };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); tryReload(); } });
    function tryReload() {
      if (!want) return;
      clearTimeout(timer);
      const busy = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
      if (document.hidden || busy || S.right === 'edit' || (S.right === 'import' && S.imp.stage === 'plan')) { timer = setTimeout(tryReload, 1500); return; }
      want = false;
      sessionStorage.setItem('meishi-updated', M.VERSION);
      M.store.flushAll().then(() => location.reload(), () => location.reload());
    }
    sw.addEventListener('controllerchange', () => { if (had) { want = true; tryReload(); } });
    const old = sessionStorage.getItem('meishi-updated');
    if (old) {
      sessionStorage.removeItem('meishi-updated');
      if (old !== M.VERSION) M.toast(`新しい版(${M.VERSION})にしました`, 3000);
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
