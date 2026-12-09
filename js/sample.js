/* 見本の名刺(人・会社・電話番号はすべて架空)。設定の「見本を入れる」で使う */
'use strict';
M.sample = (function () {
  const D = [
    ['佐藤 美咲', 'さとう みさき', '株式会社 青葉構造設計', '構造設計部', '主任 ／ 一級建築士', '03-0000-1234', '090-0000-1234', '03-0000-1235', 'm.sato@aoba-kozo.example.jp', '113-0000', '東京都文京区本郷0-0-0 青葉ビル3F', 'aoba-kozo.example.jp', 'RC壁式・耐震改修にくわしい。1月に構造の相談をする', ['2026-12-08', '建材フェア(有明)'], 'done', ['#FFFFFF', '#1E1E1E', '#3E7D4F']],
    ['清水 拓真', 'しみず たくま', '東雲不動産株式会社', '開発事業部', '課長', '03-0000-2101', '', '', 't.shimizu@shinonome.example.jp', '105-0000', '東京都港区海岸0-0-0', '', '', ['2026-11-20', '現地調査(芝浦)'], 'done', ['#1F3A5F', '#FFFFFF', '#E9E4D8']],
    ['鈴木 葵', 'すずき あおい', '桜井建材株式会社', '営業部', '', '045-000-3321', '080-0000-3321', '', 'a.suzuki@sakurai-kenzai.example.jp', '231-0000', '横浜市中区本町0-0-0', '', '外壁タイルの見本を送ってもらう', ['2026-12-08', '建材フェア(有明)'], 'none', ['#FFFFFF', '#1E1E1E', '#C23B26']],
    ['高橋 健一', 'たかはし けんいち', 'みなと工務店', '工事部', '部長', '03-0000-4410', '090-0000-4410', '03-0000-4411', '', '135-0000', '東京都江東区豊洲0-0-0', '', '', ['2026-10-02', '定例打合せ(品川)'], 'done', ['#D8C3A0', '#2A2118', '#5A4632']],
    ['田中 陽菜', 'たなか ひな', '北斗設備設計株式会社', '設備設計課', '設備設計一級建築士', '03-0000-6789', '090-0000-5678', '03-0000-6790', 'h.tanaka@hokuto-setsubi.example.jp', '105-0000', '東京都港区芝0-0-0 北斗ビル5F', '', '', ['2026-12-09', '定例打合せ(品川)'], 'done', ['#FFFFFF', '#1E1E1E', '#2F6DB5']],
    ['寺田 修', 'てらだ おさむ', '寺田法律事務所', '', '弁護士', '03-0000-5050', '', '03-0000-5051', 'terada@terada-law.example.jp', '100-0000', '東京都千代田区丸の内0-0-0', '', '', ['2026-11-11', '契約の相談'], 'none', ['#1E1E1E', '#FAF8F3', '#C9A75B']],
    ['中村 さくら', 'なかむら さくら', 'Studio HIKARI', '', '照明デザイナー', '03-0000-7171', '080-0000-7171', '', 'sakura@hikari.example.jp', '150-0000', '東京都渋谷区神宮前0-0-0', 'hikari.example.jp', '', ['2026-12-08', '建材フェア(有明)'], 'none', ['#FFFFFF', '#1E1E1E', '#E8B83A']],
    ['西村 大地', 'にしむら だいち', '西村建築設計事務所', '', '代表 ／ 一級建築士', '03-0000-8282', '', '', 'nishimura@nishimura-aa.example.jp', '180-0000', '東京都武蔵野市吉祥寺0-0-0', '', '', ['2026-09-15', '勉強会(吉祥寺)'], 'done', ['#EEF3EA', '#1E1E1E', '#2E5E3A']],
    ['野口 真理', 'のぐち まり', '野口造園', '', '造園設計', '0422-00-0000', '', '', '', '181-0000', '東京都三鷹市下連雀0-0-0', '', '', ['2026-09-15', '勉強会(吉祥寺)'], 'done', ['#FFFFFF', '#1E1E1E', '#8A3B2E']]
  ];

  // 名刺の絵を描く(91:55)
  function draw(d) {
    const [name, , co, dept, title, tel, mobile, fax, email, zip, addr, , , , , [bg, fg, ac]] = d;
    const W = 640, H = 387;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const F = "'IBM Plex Sans JP', 'Hiragino Sans', sans-serif";
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = ac; g.fillRect(34, 34, 26, 26);
    g.fillStyle = fg;
    g.font = `600 22px ${F}`; g.textBaseline = 'middle'; g.fillText(co, 74, 48);
    g.globalAlpha = .75; g.font = `400 16px ${F}`; g.fillText([dept, title].filter(Boolean).join(' ／ '), 34, 120);
    g.globalAlpha = 1; g.font = `500 44px ${F}`; g.fillText(name, 34, 168);
    g.globalAlpha = .75; g.font = `400 15px ${F}`;
    const lines = [`〒${zip} ${addr}`, [tel && 'TEL ' + tel, fax && 'FAX ' + fax].filter(Boolean).join(' ／ '), [mobile && '携帯 ' + mobile, email].filter(Boolean).join(' ／ ')].filter(Boolean);
    lines.forEach((t, i) => g.fillText(t, 34, H - 34 - (lines.length - 1 - i) * 24));
    g.globalAlpha = 1;
    return c.toDataURL('image/jpeg', 0.85);
  }

  async function people() {
    try { await document.fonts.load("500 44px 'IBM Plex Sans JP'", '見本'); } catch (e) { /* なくてもよい */ }
    return D.map(d => ({
      p: {
        name: d[0], kana: d[1], company: d[2], dept: d[3], title: d[4], tel: d[5], mobile: d[6], fax: d[7], email: d[8],
        zip: d[9], addr: d[10], url: d[11], note: d[12], met: [{ date: d[13][0], place: d[13][1] }], contact: d[14]
      },
      img: draw(d)
    }));
  }

  return { people };
})();
