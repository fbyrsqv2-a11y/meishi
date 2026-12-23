/* 画面の中身(HTML を組み立てるだけ。動きは app.js) */
'use strict';
M.views = (function () {
  const e = M.esc, I = M.icon;
  const row = (label, value, cls = '') => `<div class="row ${cls}"><span class="fl">${label}</span>${value}</div>`;
  const blank = k => Array.from({ length: Math.max(0, k) }, () => '<div class="row blank" aria-hidden="true"></div>').join('');
  const fv = (v, num) => v ? `<span class="fv${num ? ' bc' : ''}">${e(v)}</span>` : '<span class="fv none">なし</span>';
  // 折り返すとき、建物や会社の名称が途中で切れにくいよう、空白で区切ったまとまりごとに次の行へ送る
  const ph = v => String(v || '').split(/(\s+)/).map((x, i) => i % 2 || !x ? x : `<span class="ph">${e(x)}</span>`).join('');
  const ab = (icon, text, attrs, black) => `<${attrs.startsWith('href') ? 'a class="ab btn"' : 'button class="ab"'} ${attrs}><span class="ci${black ? ' k' : ''}">${icon}</span>${text}</${attrs.startsWith('href') ? 'a' : 'button'}>`;
  // 長い文字を書く欄: 幅で折り返して下の行へ続ける(高さは app.js が 40 ずつ合わせる。改行は入れない)
  const area = (f, ph, v, attrs = '') => `<textarea class="ed wr" data-f="${f}" rows="1" placeholder="${ph}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"${attrs}>${e(v)}</textarea>`;
  const back = S => S.mode === 'single' ? `<button class="end0 tx" data-act="back" style="padding:6px 10px 6px 0; margin:-6px 0; display:flex; align-items:center; gap:2px">${I.back}名刺</button>` : '';

  // ---------- 左のページ ----------
  function left() {
    return `<div class="hd">
  <div class="top"><span class="lb" id="lbl">名刺</span><button class="end" data-act="settings">設定</button></div>
  <div class="big"><div style="display:flex; align-items:flex-end; min-width:0"><span class="num" id="cnt">0</span><span class="unit" id="cntu"></span></div>
    <div class="grp" id="grp" aria-label="並び"></div></div>
</div>
<div class="r0" id="tabs" role="tablist"></div>
<div class="rows" id="list"></div>
<div class="bb">
  <label class="q">${I.search}<input id="q" type="search" placeholder="名前・会社・電話番号" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="さがす"><button class="clr" data-act="clr" hidden aria-label="消す">${I.x}</button></label>
  <button class="ab imp" data-act="import"><span class="ci">${I.import}</span>取り込む</button>
  <a class="ab btn cam" id="cam" href="#" target="_blank" rel="noopener" aria-label="撮る(読み取りページを開く)"><span class="ci k">${I.cam}</span><span class="cl">撮る</span></a>
</div>
<nav class="kx" id="kx" aria-label="五十音で飛ぶ"></nav>
<div class="vt" aria-hidden="true"><span class="s">撮って渡して取り込む</span><span class="t"><span>名刺</span></span></div>`;
  }

  function tabs(S, todo) {
    const t = (k, l) => `<button class="tb${S.tab === k ? ' on' : ''}" role="tab" aria-selected="${S.tab === k}" data-act="tab" data-v="${k}">${l}</button>`;
    return t('all', 'すべて') + t('recent', S.mode === 'single' ? '最近' : '最近の取り込み') + t('todo', `連絡先に未登録${todo ? ` <span class="bc">${todo}</span>` : ''}`);
  }
  // 並び: 黒いつまみ(押すと次の並び)と字。点の向きで今の並びがわかる
  const GROUPS = [['kana', '五十音', -55], ['met', '会った日', 0], ['co', '会社', 55]];
  function groups(S) {
    const now = GROUPS.find(x => x[0] === S.group) || GROUPS[0];
    const g = ([k, l]) => `<button class="${S.group === k ? 'on' : ''}" data-act="grp" data-v="${k}" aria-pressed="${S.group === k}">${l}</button>`;
    return `<button class="kb" data-act="knob" style="--a:${now[2]}deg" aria-label="並びを変える(いまは${now[1]})"></button>`
      + `<span class="op"><span class="cap" aria-hidden="true">並び</span>${GROUPS.map(g).join('')}</span>`;
  }

  function list(S, gs, total) {
    if (!total) return `<div class="empty">まだ名刺がありません。<br>${S.mode === 'single' ? '下の「撮る」' : '右下のカメラのボタン'}から読み取りページを開いて名刺を撮り、<br>「取り込む」で入れます。</div>`;
    const n = gs.reduce((a, g) => a + g.people.length, 0);
    if (!n) {
      if (S.q) return `<div class="empty">「${e(S.q)}」は見つかりませんでした</div>`;
      if (S.tab === 'todo') return '<div class="empty">全員、iPhone の連絡先に入っています</div>';
      return '<div class="empty">最近30日の取り込みはありません</div>';
    }
    const heads = S.group !== 'kana'; // 会った日・会社ごとは見出しの行を入れる(五十音は左端の目次)
    return gs.map(g => {
      const h = heads && g.head ? `<div class="row sh" aria-hidden="false"><span>${e(g.head)}</span><span class="bc" style="margin-left:auto">${g.people.length}</span></div>` : '';
      return h + g.people.map((p, j) => `<button class="row it${S.sel === p.id ? ' on' : ''}${p.name && p.company ? '' : ' solo'}" data-act="pick" data-id="${e(p.id)}"${S.group === 'kana' ? ` data-g="${M.gyou(p.kana || p.name)}"` : ''}>`
        + `<span class="nm">${e(p.name || p.company || '(名前なし)')}</span>${p.contact !== 'done' ? '<span class="dot" title="連絡先に未登録"></span>' : ''}`
        + `<span class="co">${e(p.name ? p.company : '')}</span></button>`).join('');
    }).join('');
  }

  function kana(S, has) {
    if (S.group !== 'kana' || S.tab === 'recent') return '';
    return M.KANA.map(k => `<button data-act="kana" data-v="${k}"${has.has(k) ? '' : ' disabled'}>${k}</button>`).join('');
  }

  // ---------- 右のページ ----------
  function status(p) {
    if (p.contact === 'done') return `<span class="st">${I.check}iPhoneの連絡先に登録済み</span>`;
    if (p.contact === 'changed') return '<span class="st todo"><span class="dot"></span>連絡先と違う所があります(入れ直す)</span>';
    return '<span class="st todo"><span class="dot"></span>連絡先に未登録</span>';
  }

  function detail(S, p, n) {
    const met = M.data.lastMet(p);
    const more = (p.met || []).length > 1 ? `<span class="mu" style="font-size:10.5px">ほか ${p.met.length - 1} 回</span>` : '';
    const org = (p.company ? ph(p.company) : '') + [p.dept, p.title].filter(Boolean).map(x => ` <span class="ph sub"><span class="sep">・ </span>${e(x)}</span>`).join('');
    const tel = M.digits(p.tel || p.mobile);
    const fields = [['電話', p.tel, 1, 'tel'], ['携帯', p.mobile, 1, 'tel'], ['FAX', p.fax, 1], ['メール', p.email, 0, 'mailto'], ['住所', [p.zip && '〒' + p.zip, p.addr].filter(Boolean).join(' '), 0], ['URL', p.url, 0]];
    // 電話番号のほかは、長いと折り返して全部見せる(wr。1つの行に2行まで。app.js の fitRows)
    const rows = fields.map(([l, v, num, link]) => {
      if (v && link === 'tel') return row(l, `<a class="fv bc" href="tel:${M.digits(v)}">${e(v)}</a>`);
      if (v && link === 'mailto') return row(l, `<a class="fv" href="mailto:${e(v)}">${e(v)}</a>`, 'wr');
      // 住所: 郵便番号と町名・番地は続けて流し、そのあと(建物の名称・階)はまとまりごとに送る
      if (v && l === '住所') { const [, head, rest] = v.match(/^((?:〒\S*\s+)?\S+)([^]*)$/); return row(l, `<span class="fv">${e(head)}${ph(rest)}</span>`, 'wr'); }
      return row(l, fv(v, num), num ? '' : 'wr');
    }).join('');
    return `<div class="hd">
  <div class="top">${back(S)}${status(p)}<button class="end" data-act="edit">編集</button></div>
  <div class="who"><div class="kn">${e(p.kana || ' ')}${p.kana && p.kanaGuess ? '<span class="tag">推定</span>' : ''}</div><div class="nmb">${e(p.name || p.company || '(名前なし)')}</div></div>
</div>
<div class="r0 org"><span>${org}</span></div>
<div class="rows">
  <div class="cb">
    <div class="card"><button data-act="zoom" aria-label="名刺を大きく見る" style="display:block">${p.img ? `<img class="pic" data-img="${e(p.id)}" alt="${e(p.name)}さんの名刺">` : '<span class="pic none">名刺の絵なし</span>'}</button>
      <div class="sd"><button class="${S.backSide ? '' : 'on'}" data-act="side" data-v="f">表</button><button class="${S.backSide ? 'on' : ''}" data-act="side" data-v="b"${p.back ? '' : ' disabled'}>裏</button></div></div>
    <div class="meta">
      <div><div class="fl">会った日</div><div class="fx">${met.date || met.place ? `<span class="bc">${M.dot(met.date)}</span><span class="pl">${e(met.place)}</span>${more}` : '<span class="mu" style="font-size:12px">なし</span>'}</div></div>
      <div><div class="fl">メモ</div><div class="memo${p.note ? '' : ' mu'}">${p.note ? e(p.note) : 'なし(編集で書ける)'}</div></div>
    </div>
  </div>
  ${rows}${blank(n - 9)}
</div>
<div class="bb">
  ${tel ? ab(I.phone, '電話', `href="tel:${tel}"`, 1) : `<span class="ab off"><span class="ci k">${I.phone}</span>電話</span>`}
  ${p.email ? ab(I.mail, 'メール', `href="mailto:${e(p.email)}"`) : `<span class="ab off"><span class="ci">${I.mail}</span>メール</span>`}
  ${p.addr ? ab(I.map, '地図', `href="https://maps.apple.com/?q=${encodeURIComponent(p.addr)}" target="_blank" rel="noopener"`) : `<span class="ab off"><span class="ci">${I.map}</span>地図</span>`}
  ${ab(I.person, '連絡先', 'data-act="vcf"')}
</div>`;
  }

  function edit(S, p, n) {
    const m = M.data.lastMet(p);
    const inp = (f, ph, num, type = 'text') => `<input class="ed${num ? ' bc' : ''}" data-f="${f}" type="${type}" value="${e(p[f] || '')}" placeholder="${ph}" autocomplete="off" autocorrect="off" spellcheck="false"${type === 'tel' ? ' inputmode="tel"' : ''}>`;
    const r = (l, html) => row(l, html, 'e');
    const rows = [
      r('部署', inp('dept', '部署')), r('役職', inp('title', '役職')),
      r('電話', inp('tel', '電話', 1, 'tel')), r('携帯', inp('mobile', '携帯', 1, 'tel')), r('FAX', inp('fax', 'FAX', 1, 'tel')),
      row('メール', area('email', 'メール', p.email || '', ' inputmode="email"'), 'e wr'), r('〒', inp('zip', '郵便番号', 1)),
      row('住所', area('addr', '住所', p.addr || ''), 'e wr'), row('URL', area('url', 'URL', p.url || '', ' inputmode="url"'), 'e wr'),
      r('会った日', `<input class="ed bc" data-f="metdate" type="date" value="${e(m.date)}" style="flex:0 0 120px"><input class="ed" data-f="metplace" value="${e(m.place)}" placeholder="どこで">`),
      row('メモ', area('note', '会ったときのこと', p.note || ''), 'e wr')
    ].join('');
    return `<div class="hd">
  <div class="top"><span class="st">押して直す</span><button class="end" data-act="cancel">やめる</button></div>
  <div class="who"><input class="ed kn" data-f="kana" value="${e(p.kana || '')}" placeholder="ふりがな" autocomplete="off"><input class="ed nm" data-f="name" value="${e(p.name || '')}" placeholder="名前" autocomplete="off"></div>
</div>
<div class="r0"><input class="ed" data-f="company" value="${e(p.company || '')}" placeholder="会社" style="flex:1"></div>
<div class="rows">${rows}${blank(n - 11)}</div>
<div class="bb">
  ${ab(I.save, '保存する', 'data-act="save"', 1)}
  ${ab(I.x, 'やめる', 'data-act="cancel"')}
  ${ab(I.trash, S.delArm ? '<span class="red">もう一度押す</span>' : 'この人を消す', 'data-act="del"')}
</div>`;
  }

  function importAsk(S, n) {
    const err = S.imp.err ? row('', `<span class="v2 err">${e(S.imp.err)}</span>`) : '';
    return `<div class="hd">
  <div class="top">${back(S)}<span class="lb">読み取りページから</span><button class="end" data-act="close">やめる</button></div>
  <div class="who"><div class="kn">「渡す」を押したあとに</div><div class="nmb">名刺を取り込む</div></div>
</div>
<div class="r0"><span>貼り付けると、取り込む前に中身を見られます</span></div>
<div class="rows">
  ${row('<span class="stepn">1</span>', '<span class="v2">読み取りページで「渡す」を押す</span>')}
  ${row('<span class="stepn">2</span>', '<span class="v2">下の「ペースト」→ 吹き出しの「ペースト」</span>')}
  ${row('<span class="stepn">3</span>', '<span class="v2">中身を見て「取り込む」</span>')}
  ${err}
  ${row('', '<span class="lb">うまくいかないとき</span>')}
  ${row('', '<div class="pastebox v2" contenteditable="true" id="pbox" role="textbox" aria-label="ここに貼り付け" inputmode="none">ここを長押しして「ペースト」でも貼れます</div>')}
  ${row('', '<span class="v2">保存したファイルは「ファイルを選ぶ」</span>')}
  ${blank(n - 7 - (err ? 1 : 0))}
</div>
<div class="bb">
  ${ab(I.paste, 'ペースト', 'data-act="paste"', 1)}
  ${ab(I.file, 'ファイルを選ぶ', 'data-act="pickfile"')}
  <input type="file" id="impfile" accept=".json,application/json,text/plain" hidden>
</div>`;
  }

  function importPlan(S, n) {
    const pl = S.imp.plan;
    const names = list => list.slice(0, 4).map(i => e(i.card.name || i.card.company)).join('、') + (list.length > 4 ? ` ほか ${list.length - 4} 人` : '');
    const at = pl.at && !isNaN(Date.parse(pl.at)) ? (d => `${M.dot(M.ymd(d))} ${M.pad(d.getHours())}:${M.pad(d.getMinutes())}`)(new Date(pl.at)) : '';
    const out = [];
    out.push(row('新しい人', `<span class="n">${pl.fresh.length}</span><span class="v2" style="margin-left:6px">人</span>`));
    if (pl.fresh.length) out.push(row('', `<span class="v2 mu">${names(pl.fresh)}</span>`, 'wr'));
    out.push(row('登録ずみ', `<span class="n">${pl.known.length}</span><span class="v2" style="margin-left:6px">人${pl.known.length ? ' — 新しい内容にする' : ''}</span>`));
    pl.known.forEach(i => {
      const c = i.changes.filter(x => x.f !== 'note');
      const txt = c.length
        ? c.slice(0, 2).map(x => `<span class="mu">${M.LABEL[x.f]}</span> ${x.from ? `<s>${e(x.from)}</s> → ` : ''}${e(x.to)}`).join('、') + (c.length > 2 ? ` ほか ${c.length - 2}` : '')
        : '<span class="mu">変わった所なし(会った日だけ足す)</span>';
      out.push(row('', `<span class="v2">${e(i.match.name)} ${txt}</span>`, 'wr'));
    });
    const twice = pl.items.length - pl.fresh.length - pl.known.length;
    if (twice > 0) out.push(row('重なり', `<span class="n">${twice}</span><span class="v2" style="margin-left:6px">枚 — 同じ人の名刺をまとめる</span>`));
    out.push(row('名刺の絵', `<span class="n">${pl.imgs}</span><span class="v2" style="margin-left:6px">枚</span>`));
    out.push(row('会った日', pl.when.date || pl.when.place ? `<span class="fv bc">${M.dot(pl.when.date)}</span><span class="v2">${e(pl.when.place)}</span>` : '<span class="v2 mu">なし</span>'));
    out.push(row('連絡先', '<span class="v2">取り込んだあと「連絡先に未登録」から入れる</span>'));
    return `<div class="hd">
  <div class="top">${back(S)}<span class="lb">貼り付けた中身</span><button class="end" data-act="close">やめる</button></div>
  <div class="big"><div style="display:flex; align-items:flex-end"><span class="num">${pl.items.length}</span><span class="unit">枚を取り込みます</span></div></div>
</div>
<div class="r0"><span>Claude の読み取りから${at ? `<span class="sub"> ・ ${at}</span>` : ''}</span></div>
<div class="rows">${out.join('')}${blank(n - out.length)}</div>
<div class="bb">
  ${ab(I.import, '取り込む', 'data-act="doimport"', 1)}
  ${ab(I.x, 'やめる', 'data-act="close"')}
</div>`;
  }

  function contacts(S, list, n) {
    const out = [
      row('<span class="stepn">1</span>', '<span class="v2">「連絡先に入れる」を押す</span>'),
      row('<span class="stepn">2</span>', '<span class="v2">「連絡先」→「すべての連絡先を追加」</span>'),
      row('<span class="stepn">3</span>', '<span class="v2">戻って「入れた」(オレンジの点が消える)</span>'),
      row('', '<span class="lb">うまくいかないとき</span><button class="lk" data-act="vcfopen">開いて入れる</button>')
    ];
    list.forEach(p => out.push(`<button class="row go" data-act="pick" data-id="${e(p.id)}"><span class="fl"></span><span class="v2">${e(p.name || p.company)}</span><span class="v2 mu" style="margin-left:10px">${e(p.company || '')}</span>${p.contact === 'changed' ? '<span class="ar red">入れ直す</span>' : ''}</button>`));
    return `<div class="hd">
  <div class="top">${back(S)}<span class="lb">iPhone の連絡先へ</span></div>
  <div class="big"><div style="display:flex; align-items:flex-end"><span class="num">${list.length}</span><span class="unit">人が連絡先に未登録</span></div></div>
</div>
<div class="r0"><span>連絡先に入れると、着信で名前が出ます</span></div>
<div class="rows">${out.join('')}${blank(n - out.length)}</div>
<div class="bb">
  ${ab(I.person, '連絡先に入れる', 'data-act="vcfall"' + (list.length ? '' : ' disabled'), 1)}
  ${ab(I.check, '入れた', 'data-act="vcfdone"' + (list.length ? '' : ' disabled'))}
</div>`;
  }

  function settings(S, info, n) {
    const st = M.data.settings;
    // 見出しの欄を広くとり(.set)、説明が長いときは次の行へ続ける(wr)
    const out = [
      row('読み取り', area('reader', 'https://claude.ai/artifact/…', st.reader, ' id="reader" inputmode="url" style="font-size:11px"'), 'e wr'),
      row('', `<span class="v2 mu">${S.mode === 'single' ? '一覧の下の「撮る」' : '一覧の右下のカメラのボタン'}で開くページ</span>`, 'wr'),
      row('バックアップ', '<span class="v2">名刺と絵をファイルに</span><button class="lk" data-act="backup">書き出す</button><button class="lk" data-act="restore">読み込む</button>', 'wr'),
      row('見本', '<span class="v2">架空の名刺 9 枚で試す</span><button class="lk" data-act="sample">入れる</button><button class="lk" data-act="unsample">消す</button>', 'wr'),
      row('全部消す', `<span class="v2 mu">${S.wipeArm ? '' : '先にバックアップを'}</span><button class="lk${S.wipeArm ? ' red' : ''}" data-act="wipe">${S.wipeArm ? 'もう一度押すと全部消えます' : '消す'}</button>`, 'wr'),
      row('保存先', '<span class="v2">この iPhone の中だけ</span>', 'wr'),
      row('この版', `<span class="fv bc">${M.VERSION}</span>`)
    ];
    return `<div class="hd">
  <div class="top">${back(S)}<span class="lb">名刺 ${M.VERSION}</span><button class="end" data-act="close">閉じる</button></div>
  <div class="who"><div class="kn"> </div><div class="nmb">設定</div></div>
</div>
<div class="r0"><span>${info}</span></div>
<div class="rows set">${out.join('')}${blank(n - out.length)}</div>
<div class="bb">
  ${ab(I.x, '閉じる', 'data-act="close"')}
  <input type="file" id="bkfile" accept=".json,application/json" hidden>
</div>`;
  }

  function start(S, reader, n) {
    const out = [
      row('<span class="stepn">1</span>', '<span class="v2">「撮る」で読み取りページを開く</span>'),
      row('<span class="stepn">2</span>', '<span class="v2">名刺を並べて撮る → 直す →「渡す」</span>'),
      row('<span class="stepn">3</span>', '<span class="v2">ここで「取り込む」→「ペースト」</span>'),
      row('<span class="stepn">4</span>', '<span class="v2">「連絡先に未登録」から連絡先へ</span>'),
      row('<span class="stepn">5</span>', '<span class="v2">着信で名前が出る</span>'),
      row('', '<span class="lb">ためすとき</span><button class="lk" data-act="sample">見本の名刺を入れる</button>')
    ];
    return `<div class="hd">
  <div class="top"><span class="lb">はじめに</span></div>
  <div class="who"><div class="kn">撮って、渡して、取り込む</div><div class="nmb">名刺を入れる</div></div>
</div>
<div class="r0"><span>使う順番</span></div>
<div class="rows">${out.join('')}${blank(n - out.length)}</div>
<div class="bb">
  ${ab(I.cam, '撮る', `href="${e(reader)}" target="_blank" rel="noopener"`, 1)}
  ${ab(I.import, '取り込む', 'data-act="import"')}
</div>`;
  }

  function ntab(S) {
    const b = (k, l, on) => `<button class="${on ? 'on' : ''}" data-act="${k}">${l}</button>`;
    const onL = S.side === 'L' || S.right !== 'settings';
    return b('g-kana', '名刺', onL && S.group === 'kana') + b('g-met', '会った日', onL && S.group === 'met') + b('g-co', '会社', onL && S.group === 'co') + b('settings', '設定', S.side === 'R' && S.right === 'settings');
  }

  return { left, tabs, groups, list, kana, detail, edit, importAsk, importPlan, contacts, settings, start, ntab };
})();
