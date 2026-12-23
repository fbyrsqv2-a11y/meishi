/* 共通の小さな道具(文字・日付・アイコン) */
'use strict';
const M = window.M = {};
M.VERSION = '0.1.11';
// 読み取りページ(Claude のアーティファクト)。設定で変えられる
M.READER = 'https://claude.ai/artifact/L2TcKfShQhPpem7co5qemR';

// 名刺の項目(読み取りページと同じ名前)
M.FIELDS = ['name', 'kana', 'company', 'dept', 'title', 'tel', 'mobile', 'fax', 'email', 'zip', 'addr', 'url', 'note'];
M.LABEL = { name: '名前', kana: 'ふりがな', company: '会社', dept: '部署', title: '役職', tel: '電話', mobile: '携帯', fax: 'FAX', email: 'メール', zip: '〒', addr: '住所', url: 'URL', note: 'メモ' };

M.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
M.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
M.pad = n => String(n).padStart(2, '0');
M.ymd = d => `${d.getFullYear()}-${M.pad(d.getMonth() + 1)}-${M.pad(d.getDate())}`;
M.today = () => M.ymd(new Date());
M.dot = s => (s || '').replace(/-/g, '.');                       // 2026-12-09 → 2026.12.09
M.now = () => new Date().toISOString();

// 全角・半角をそろえ、空白を消す(さがす・同じ人を見つけるとき)
M.norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, '');
M.digits = s => String(s || '').normalize('NFKC').replace(/\D/g, '');
M.hira = s => String(s || '').normalize('NFKC').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));

// 五十音の行
M.KANA = ['あ', 'か', 'さ', 'た', 'な', 'は', 'ま', 'や', 'ら', 'わ'];
const ROWS = ['あいうえおぁぃぅぇぉゔ', 'かきくけこがぎぐげご', 'さしすせそざじずぜぞ', 'たちつてとだぢづでどっ', 'なにぬねの',
  'はひふへほばびぶべぼぱぴぷぺぽ', 'まみむめも', 'やゆよゃゅょ', 'らりるれろ', 'わをんゎ'];
M.gyou = s => {
  const c = M.hira(s).replace(/\s/g, '').charAt(0);
  const i = ROWS.findIndex(r => r.includes(c));
  return i < 0 ? '他' : M.KANA[i];
};
M.sortKey = p => M.hira(p.kana || p.name || '').replace(/\s/g, '');

M.toast = (msg, ms = 2600) => {
  const el = document.querySelector('.toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(M._toastTimer);
  M._toastTimer = setTimeout(() => el.classList.remove('on'), ms);
};

// ファイルを渡す: 共有シート(使えれば)→ だめなら新しい画面で開く
M.giveFile = async (name, text, type) => {
  const file = new File([text], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return 'saved';
};
M.openFile = (text, type) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const w = window.open(url, '_blank');
  if (!w) location.href = url;
  setTimeout(() => URL.revokeObjectURL(url), 120000);
};

const svg = (w, sw, d) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
M.icon = {
  phone: svg(18, 1.4, '<path d="M6 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6.5 6.5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A16 16 0 0 1 4 5.5a2 2 0 0 1 2-2z"/>'),
  mail: svg(18, 1.4, '<rect x="3.5" y="5.5" width="17" height="13" rx="1.5"/><path d="M4 6.5l8 6.5 8-6.5"/>'),
  map: svg(18, 1.4, '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'),
  person: svg(18, 1.4, '<circle cx="10" cy="8.5" r="3.5"/><path d="M3.5 19.5a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/>'),
  cam: svg(20, 1.4, '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  search: svg(15, 1.4, '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
  check: svg(13, 1.6, '<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  import: svg(18, 1.4, '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5"/><path d="M4.5 16v3.5h15V16"/>'),
  paste: svg(18, 1.4, '<rect x="5" y="4.5" width="14" height="16" rx="1.5"/><path d="M9 4.5V3h6v1.5"/><path d="M9 10h6M9 14h4"/>'),
  file: svg(18, 1.4, '<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/>'),
  x: svg(18, 1.4, '<path d="M6 6l12 12M18 6L6 18"/>'),
  save: svg(18, 1.4, '<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  gear: svg(18, 1.4, '<path d="M4 8h8M17 8h3M4 16h3M12 16h8"/><circle cx="14.5" cy="8" r="2.5"/><circle cx="9.5" cy="16" r="2.5"/>'),
  pen: svg(15, 1.7, '<path d="M4.5 19.5l1-4L16 5l3 3L8.5 18.5z"/><path d="M13.5 7.5l3 3"/>'),
  back: svg(18, 1.6, '<path d="M15 6l-6 6 6 6"/>'),
  trash: svg(18, 1.4, '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>')
};
