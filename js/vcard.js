/* iPhone の「連絡先」へ: vCard(.vcf)を作って渡す
   ふりがなは X-PHONETIC-* で入れる(連絡先の並び順が正しくなる) */
'use strict';
M.vcard = (function () {
  const esc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
  const split = s => {
    const t = String(s || '').trim().replace(/\u3000/g, ' ').split(/\s+/);
    return t.length > 1 ? [t[0], t.slice(1).join(' ')] : [t[0] || '', ''];
  };

  function one(p) {
    const [ln, fn] = split(p.name);
    const [lk, fk] = split(p.kana);
    const L = ['BEGIN:VCARD', 'VERSION:3.0'];
    L.push(`N:${esc(ln)};${esc(fn)};;;`);
    L.push(`FN:${esc(p.name || p.company || '')}`);
    if (lk) L.push(`X-PHONETIC-LAST-NAME:${esc(lk)}`);
    if (fk) L.push(`X-PHONETIC-FIRST-NAME:${esc(fk)}`);
    if (p.company || p.dept) L.push(`ORG:${esc(p.company)}${p.dept ? ';' + esc(p.dept) : ''}`);
    if (p.title) L.push(`TITLE:${esc(p.title)}`);
    if (p.tel) L.push(`TEL;TYPE=WORK,VOICE:${esc(p.tel)}`);
    if (p.mobile) L.push(`TEL;TYPE=CELL,VOICE:${esc(p.mobile)}`);
    if (p.fax) L.push(`TEL;TYPE=WORK,FAX:${esc(p.fax)}`);
    if (p.email) L.push(`EMAIL;TYPE=INTERNET,WORK:${esc(p.email)}`);
    if (p.addr || p.zip) L.push(`ADR;TYPE=WORK:;;${esc(p.addr)};;;${esc(p.zip)};`);
    if (p.url) L.push(`URL:${esc(/^https?:\/\//.test(p.url) ? p.url : 'https://' + p.url)}`);
    const met = (p.met || []).filter(m => m.date || m.place).map(m => `${M.dot(m.date)} ${m.place || ''}`.trim());
    const note = [met.length ? '会った日: ' + met.join(' / ') : '', p.note || ''].filter(Boolean).join('\n');
    if (note) L.push(`NOTE:${esc(note)}`);
    L.push('END:VCARD');
    return L.join('\r\n');
  }

  const text = list => list.map(one).join('\r\n') + '\r\n';
  const fileName = list => list.length === 1 ? `${(list[0].name || '名刺').replace(/[\\/:*?"<>|\s]/g, '')}.vcf` : `名刺-${list.length}人-${M.today()}.vcf`;

  // 共有シートで渡す(→「連絡先」)。使えなければファイルとして保存
  const give = list => M.giveFile(fileName(list), text(list), 'text/vcard');
  // うまくいかないとき: vCard を新しい画面で開く(Safari の「連絡先に追加」の画面)
  const open = list => M.openFile(text(list), 'text/vcard');

  return { one, text, give, open };
})();
