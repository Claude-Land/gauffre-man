// Builds presentation sheets (character sheet, expressions, poses, animations)
// with real typography, using headless Chromium (no WebGL needed).
const { launch } = require('./browser');
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const M = path.join(ROOT, 'mascot');
const RAW = path.join(ROOT, 'out', 'raw');
const TMP = path.join(ROOT, 'out', 'sheets');
fs.mkdirSync(TMP, { recursive: true });
fs.mkdirSync(path.join(M, 'exports', 'sheets'), { recursive: true });
fs.mkdirSync(path.join(M, 'exports', 'web', 'fonts'), { recursive: true });

// Copy web fonts
for (const [pkg, files] of [
  ['fredoka', ['fredoka-latin-500-normal.woff2', 'fredoka-latin-600-normal.woff2', 'fredoka-latin-700-normal.woff2']],
  ['nunito', ['nunito-latin-400-normal.woff2', 'nunito-latin-600-normal.woff2', 'nunito-latin-700-normal.woff2']],
]) {
  for (const f of files) {
    fs.copyFileSync(path.join(ROOT, 'node_modules', '@fontsource', pkg, 'files', f), path.join(M, 'exports', 'web', 'fonts', f));
  }
}

const fontFace = (family, file, weight) =>
  `@font-face{font-family:'${family}';src:url(data:font/woff2;base64,${fs.readFileSync(path.join(M, 'exports', 'web', 'fonts', file)).toString('base64')}) format('woff2');font-weight:${weight};font-style:normal;}`;

const FONT_SPECS = [
  ['Fredoka', 'fredoka-latin-500-normal.woff2', 500],
  ['Fredoka', 'fredoka-latin-600-normal.woff2', 600],
  ['Fredoka', 'fredoka-latin-700-normal.woff2', 700],
  ['Nunito', 'nunito-latin-400-normal.woff2', 400],
  ['Nunito', 'nunito-latin-600-normal.woff2', 600],
  ['Nunito', 'nunito-latin-700-normal.woff2', 700],
];
const FONTS = '';
// Load the web fonts through the JS FontFace API (reliable in headless Chromium from file://).
const FONT_SCRIPT = `<script>
window.__fontsPromise = (async () => {
  const specs = ${JSON.stringify(FONT_SPECS.map(([family, file, weight]) => [family, weight, fs.readFileSync(path.join(M, 'exports/web/fonts', file)).toString('base64')]))};
  for (const [family, weight, data] of specs) {
    const bin = atob(data); const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const face = new FontFace(family, bytes.buffer, { weight: String(weight), style: 'normal' });
    await face.load();
    document.fonts.add(face);
  }
})();
</script>`;

const BASE_CSS = `
${FONTS}
*{box-sizing:border-box;margin:0;padding:0;}
html,body{font-family:'Nunito',sans-serif;color:#4a2412;-webkit-font-smoothing:antialiased;}
body{background:#f8e9d6;background-image:
  radial-gradient(circle at 12% 8%, rgba(255,204,120,.45), transparent 42%),
  radial-gradient(circle at 92% 96%, rgba(255,160,120,.32), transparent 44%),
  repeating-linear-gradient(0deg, rgba(154,82,29,.045) 0 2px, transparent 2px 74px),
  repeating-linear-gradient(90deg, rgba(154,82,29,.045) 0 2px, transparent 2px 74px);}
h1,h2,h3,.font-d{font-family:'Fredoka',sans-serif;font-weight:600;}
.chip{display:inline-flex;align-items:center;gap:8px;background:#fff7ec;border:2px solid rgba(122,62,29,.16);border-radius:999px;padding:7px 18px;font-weight:800;font-size:19px;letter-spacing:.02em;color:#8a4a22;}
.id{font-family:'Nunito',monospace;font-weight:700;font-size:15px;color:#a2693f;background:#f6e2ca;border-radius:8px;padding:3px 10px;letter-spacing:.02em;}
.card{background:rgba(255,248,238,.86);border:2px solid rgba(122,62,29,.12);border-radius:34px;box-shadow:0 18px 40px rgba(122,62,29,.10);}
.brandbar{display:flex;align-items:center;justify-content:space-between;}
.logo{display:flex;align-items:center;gap:14px;font-family:'Fredoka';font-weight:700;font-size:30px;color:#7a3e1d;letter-spacing:.01em;}
.logo .mark{width:54px;height:54px;border-radius:16px;background:linear-gradient(160deg,#f7b044,#e2702d);display:flex;align-items:center;justify-content:center;color:#fff8ec;font-size:28px;box-shadow:inset 0 -4px 0 rgba(122,62,29,.22);}
.muted{color:#96643f;}
.footer{display:flex;justify-content:space-between;align-items:center;color:#94643f;font-size:19px;font-weight:600;}
`;

function pageHtml(w, h, css, body) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${BASE_CSS}
  html,body{width:${w}px;height:${h}px;overflow:hidden;}
  ${css}</style></head><body>${FONT_SCRIPT}${body}</body></html>`;
}

const fileUrl = (p) => pathToFileURL(p).href;

// ---------------------------------------------------------------- Character sheet
function characterSheet() {
  const W = 2400, H = 1600;
  // Tighter square crops for the three view cards (so the character fills each card).
  const crops = {};
  for (const id of ['front_view', 'side_view', 'back_view']) {
    crops[id] = path.join(TMP, `crop_${id}.png`);
  }
  const css = `
  .wrap{width:100%;height:100%;padding:56px 64px 44px;display:flex;flex-direction:column;gap:30px;}
  header{display:flex;justify-content:space-between;align-items:flex-end;}
  header h1{font-size:86px;line-height:.98;letter-spacing:-.01em;color:#6b3416;font-weight:700;}
  header h1 span{color:#e2702d;}
  header p{font-size:25px;line-height:1.3;max-width:830px;margin-top:12px;color:#80502e;font-weight:600;}
  .stamp{transform:rotate(-3deg);background:#e9572c;color:#fff7ea;font-family:'Fredoka';font-weight:700;font-size:26px;padding:14px 30px;border-radius:20px;box-shadow:0 10px 22px rgba(180,60,20,.28);text-align:center;line-height:1.15;}
  .stamp small{display:block;font-family:'Nunito';font-weight:700;font-size:15px;letter-spacing:.14em;text-transform:uppercase;opacity:.9;}
  .main{display:grid;grid-template-columns:900px 1fr;gap:30px;flex:1;min-height:0;}
  .hero{position:relative;overflow:hidden;padding:28px 30px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 42%, #fffdf8 0%, #fdf2e2 52%, #f8e4c9 100%);}
  .hero img{width:800px;height:800px;object-fit:contain;filter:drop-shadow(0 26px 26px rgba(122,62,29,.16));}
  .hero .cap{position:absolute;left:34px;bottom:30px;display:flex;gap:12px;align-items:center;}
  .hero .ribbon{position:absolute;right:30px;top:28px;background:#7a3e1d;color:#fff3e2;border-radius:16px;padding:10px 20px;font-family:'Fredoka';font-weight:600;font-size:23px;}
  .hero .hero-note{position:absolute;left:34px;top:30px;display:flex;flex-direction:column;gap:8px;text-align:left;}
  .hero .hero-note b{font-family:'Fredoka';font-size:30px;color:#6b3416;}
  .hero .hero-note span{font-size:20px;font-weight:700;color:#8f5d3c;}
  .right{display:flex;flex-direction:column;gap:26px;min-height:0;}
  .views{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;flex:1;min-height:0;}
  .view{padding:18px 18px 16px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;background:linear-gradient(180deg,#fffaf3,#fbf0e1);}
  .view img{flex:1;min-height:0;height:0;width:100%;object-fit:contain;padding:4px 6px 0;}
  .view .lbl{display:flex;align-items:center;gap:10px;font-family:'Fredoka';font-weight:600;font-size:26px;color:#6b3416;}
  .view .lbl i{width:10px;height:10px;border-radius:50%;background:#e2702d;display:inline-block;}
  .info{display:grid;grid-template-columns:1.12fr 1fr;gap:24px;}
  .panel{padding:26px 28px;}
  .panel h3{font-size:26px;color:#6b3416;margin-bottom:14px;display:flex;align-items:center;gap:10px;}
  .traits{display:flex;flex-direction:column;gap:10px;font-size:21px;line-height:1.3;font-weight:600;color:#6f4427;}
  .traits div{display:flex;gap:12px;align-items:flex-start;}
  .traits b{color:#7a3e1d;}
  .dot{flex:0 0 12px;width:12px;height:12px;border-radius:50%;margin-top:8px;background:linear-gradient(160deg,#ffc83d,#e9572c);}
  .palette{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
  .sw{border-radius:16px;padding:10px;background:#fffaf3;border:2px solid rgba(122,62,29,.10);}
  .sw i{display:block;height:46px;border-radius:10px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.08);}
  .sw b{display:block;font-size:14.5px;margin-top:7px;color:#5e341a;line-height:1.1;}
  .sw span{font-size:12.5px;font-weight:700;color:#9a6a45;letter-spacing:.03em;}
  footer{padding-top:2px;}
  `;
  const palette = [
    ['#f7bf58', 'Gaufre dorée', 'Golden waffle'],
    ['#c06a24', 'Croûte toastée', 'Crust'],
    ['#ffc83d', 'Fromage fondu', 'Cheese'],
    ['#f58a8f', 'Jambon rose', 'Ham'],
    ['#fff1dd', 'Gants crème', 'Gloves'],
    ['#f5a03c', 'Baskets orange', 'Shoes'],
    ['#3a1c10', 'Yeux & cacao', 'Eyes'],
    ['#ff8b66', 'Joues pêche', 'Blush'],
  ];
  const body = `<div class="wrap">
    <header>
      <div>
        <div class="brandbar" style="justify-content:flex-start;margin-bottom:10px;"><div class="logo"><span class="mark">G</span> GAUFRE · MASCOTTE 3D</div></div>
        <h1>Gaufre Monsieur<span>.</span></h1>
        <p>Une vraie gaufre monsieur devenue mascotte : deux gaufres épaisses et croustillantes, alvéoles profondes, jambon et fromage fondant. Gourmande, drôle et immédiatement reconnaissable.</p>
      </div>
      <div class="stamp"><small>Planche de personnage</small>v2.0 · 3D cartoon</div>
    </header>
    <div class="main">
      <section class="hero card">
        <div class="hero-note"><b>Personnage principal</b><span>Pose signature · clin d’œil &amp; pouce levé</span></div>
        <div class="ribbon">Un seul modèle 3D pour tous les assets</div>
        <img src="${fileUrl(path.join(M, 'concept/main_character/main_character.png'))}">
        <div class="cap"><span class="chip">Rendu transparent 1600 × 1600</span></div>
      </section>
      <div class="right">
        <div class="views">
          ${[['front_view', 'Face'], ['side_view', 'Profil'], ['back_view', 'Dos']].map(([id, lbl]) => `
            <div class="view card"><img src="${fileUrl(crops[id])}"><div class="lbl"><i></i>${lbl}</div></div>`).join('')}
        </div>
        <div class="info">
          <div class="panel card">
            <h3>Fiche personnage</h3>
            <div class="traits">
              <div><span class="dot"></span><span><b>Deux gaufres épaisses</b> à bord festonné, dorées et croustillantes.</span></div>
              <div><span class="dot"></span><span><b>Alvéoles profondes</b> : grille 4 × 4 en relief sur les deux faces.</span></div>
              <div><span class="dot"></span><span><b>Jambon &amp; fromage</b> généreux entre les gaufres + un coulant de fromage.</span></div>
              <div><span class="dot"></span><span><b>Visage expressif</b> : grands yeux brillants, sourcils mobiles, 8 bouches.</span></div>
              <div><span class="dot"></span><span><b>Gants crème</b> et <b>baskets orange</b> à lacets et embout crème.</span></div>
            </div>
          </div>
          <div class="panel card">
            <h3>Palette</h3>
            <div class="palette">
              ${palette.map(([hex, name, en]) => `<div class="sw"><i style="background:${hex}"></i><b>${name}</b><span>${hex.toUpperCase()}</span></div>`).join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
    <footer class="footer"><span>Cohérence : 9 expressions · 8 poses · 9 animations issues du même modèle 3D</span><span>Rendu Three.js procédural · éclairage chaud · PNG transparents</span></footer>
  </div>`;
  return pageHtml(W, H, css, body);
}

// ---------------------------------------------------------------- Expressions sheet
function expressionsSheet() {
  const EX = [
    ['happy', 'Heureux', 'Sourire ouvert et regard brillant : la base de la communication.'],
    ['very_enthusiastic', 'Très enthousiaste', 'Bouche grande ouverte, yeux pétillants, joues plus roses.'],
    ['surprised', 'Surpris', 'Yeux ronds, bouche en O et point d’exclamation.'],
    ['angry', 'En colère', 'Sourcils froncés, bouche serrée et marque de colère.'],
    ['sad', 'Triste', 'Regard tombant, bouche en berne et larmes.'],
    ['tired', 'Fatigué', 'Paupières lourdes, bouche pincée et petits Zzz.'],
    ['proud', 'Fier', 'Yeux fermés en arc, sourire confiant, joues douces.'],
    ['in_love', 'Amoureux', 'Yeux en cœurs et cœurs flottants.'],
    ['mischievous', 'Malicieux', 'Regard en coin, sourcil levé et petit sourire en coin.'],
  ];
  const W = 2400, H = 1900;
  const css = `
  .wrap{width:100%;height:100%;padding:46px 60px 34px;display:flex;flex-direction:column;gap:26px;}
  header{display:flex;justify-content:space-between;align-items:flex-end;}
  header h1{font-size:64px;color:#6b3416;font-weight:700;letter-spacing:-.01em;}
  header h1 span{color:#e2702d;}
  header p{font-size:22px;color:#80502e;font-weight:600;margin-top:6px;}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;flex:1;}
  .ex{padding:20px 24px;display:grid;grid-template-columns:310px 1fr;gap:22px;align-items:center;background:linear-gradient(180deg,rgba(255,250,243,.92),rgba(252,240,224,.92));}
  .ex .art{width:310px;height:310px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 46%, #fffdf8, #fbeedb 72%);border-radius:28px;border:2px solid rgba(122,62,29,.08);}
  .ex img{width:292px;height:292px;object-fit:contain;}
  .ex h2{font-size:46px;color:#6b3416;line-height:1.02;margin:10px 0 12px;}
  .ex p{font-size:22px;line-height:1.32;color:#7c4d2d;font-weight:600;}
  `;
  const body = `<div class="wrap">
    <header>
      <div><div class="logo" style="font-size:25px;margin-bottom:8px;"><span class="mark" style="width:44px;height:44px;font-size:23px;border-radius:13px;">G</span> GAUFRE · BIBLIOTHÈQUE D’ASSETS</div>
      <h1>9 expressions<span>.</span></h1><p>Même personnage, même éclairage, même cadrage : seuls le visage et les accessoires changent.</p></div>
      <div class="chip">PNG 1024 × 1024 transparent · WebP 512 · planche 2400 px</div>
    </header>
    <div class="grid">
      ${EX.map(([id, label, note]) => `<div class="ex card"><div class="art"><img src="${fileUrl(path.join(M, 'exports/web/expressions', id + '.webp'))}"></div><div><span class="id">${id}</span><h2>${label}</h2><p>${note}</p></div></div>`).join('')}
    </div>
    <footer class="footer"><span>Déclinaisons disponibles : PNG 1024, PNG 512 et WebP 512 (fond transparent)</span><span>exports/expressions/{id}.png</span></footer>
  </div>`;
  return pageHtml(W, H, css, body);
}

// ---------------------------------------------------------------- Poses sheet
function posesSheet() {
  const POSES = [
    ['neutral', 'Debout, pose neutre', 'Pose de référence : bras ouverts le long du corps, sourire assuré.'],
    ['running', 'En train de courir', 'Foulée dynamique, lignes de vitesse et poussière derrière les baskets.'],
    ['jumping', 'En train de sauter', 'Bras levés, jambes repliées et étincelles pour accompagner l’élan.'],
    ['dancing', 'En train de danser', 'Déhanché, bras en mouvement et notes de musique.'],
    ['thumbs_up', 'Pouce levé', 'Clin d’œil complice, pouce levé et étincelles.'],
    ['sleeping', 'En train de dormir', 'Appuyé contre un coussin, bulle de sommeil et Zzz.'],
    ['presenting', 'Présente une gaufre', 'Plateau de service avec mini-gaufre, vapeur et petit drapeau.'],
    ['eating', 'En train de manger', 'Mini-gaufre entamée, fil de fromage et miettes.'],
  ];
  const W = 2560, H = 1640;
  const css = `
  .wrap{width:100%;height:100%;padding:46px 60px 34px;display:flex;flex-direction:column;gap:24px;}
  header{display:flex;justify-content:space-between;align-items:flex-end;}
  header h1{font-size:62px;color:#6b3416;font-weight:700;letter-spacing:-.01em;}
  header h1 span{color:#e2702d;}
  header p{font-size:22px;color:#80502e;font-weight:600;margin-top:6px;}
  .grid{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(2,1fr);gap:22px;flex:1;}
  .pose{padding:14px 16px 16px;display:flex;flex-direction:column;align-items:stretch;background:linear-gradient(180deg,rgba(255,250,243,.92),rgba(252,240,224,.92));}
  .pose .art{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 46%, #fffdf8, #fbeedb 74%);border-radius:24px;border:2px solid rgba(122,62,29,.08);}
  .pose img{height:100%;max-height:405px;width:100%;object-fit:contain;}
  .pose h2{font-family:'Fredoka';font-weight:600;font-size:28px;color:#6b3416;line-height:1.08;margin:12px 2px 4px;}
  .pose p{font-size:18px;line-height:1.28;color:#7c4d2d;font-weight:600;margin:0 2px 4px;}
  .pose .id{align-self:flex-start;margin-top:2px;}
  `;
  const body = `<div class="wrap">
    <header>
      <div><div class="logo" style="font-size:25px;margin-bottom:8px;"><span class="mark" style="width:44px;height:44px;font-size:23px;border-radius:13px;">G</span> GAUFRE · BIBLIOTHÈQUE D’ASSETS</div>
      <h1>8 poses<span>.</span></h1><p>La même gaufre, les mêmes gants, les mêmes baskets — mis en scène dans huit situations de marque.</p></div>
      <div class="chip">PNG 1024 × 1024 transparent · WebP 512 · planche 2560 px</div>
    </header>
    <div class="grid">
      ${POSES.map(([id, label, note]) => `<div class="pose card"><div class="art"><img src="${fileUrl(path.join(M, 'exports/web/poses', id + '.webp'))}"></div><h2>${label}</h2><p>${note}</p><span class="id">${id}</span></div>`).join('')}
    </div>
    <footer class="footer"><span>Déclinaisons disponibles : PNG 1024, PNG 512 et WebP 512 (fond transparent)</span><span>exports/poses/{id}.png</span></footer>
  </div>`;
  return pageHtml(W, H, css, body);
}

// ---------------------------------------------------------------- Animations sheet
function animationsSheet() {
  const ANIMS = [
    ['idle', 'Respiration', 'Respiration douce, léger balancement, clignement naturel et étincelles discrètes.', 32, 16, 2000],
    ['walk', 'Marche', 'Marche en 3/4 : pas alternés, rebond de la gaufre et balancement des bras.', 24, 16, 1500],
    ['run', 'Course', 'Course énergique avec foulée ample, lignes de vitesse et poussière.', 16, 16, 1000],
    ['jump', 'Saut', 'Squash d’appel, impulsion, suspension jambes repliées puis atterrissage amorti.', 24, 16, 1500],
    ['dance', 'Danse', 'Danse joyeuse : déhanché, bras alternés, notes de musique et étincelles.', 32, 16, 2000],
    ['celebrate', 'Célébration', 'Petits sauts, bras en triomphe, confettis et étincelles.', 32, 16, 2000],
    ['blink', 'Clignement', 'Clignement des yeux rapide, avec micro-mouvement des sourcils.', 12, 12, 1000],
    ['sad', 'Tristesse', 'Affaissement du corps, regard humide, larmes qui coulent et petit soupir.', 24, 12, 2000],
    ['surprised', 'Surprise', 'Redressement vif, bras écartés, point d’exclamation et goutte de sueur.', 16, 16, 1000],
  ];
  const W = 2400, H = 1900;
  const sample = [0, 0.17, 0.34, 0.5, 0.67, 0.84];
  const css = `
  .wrap{width:100%;height:100%;padding:46px 60px 34px;display:flex;flex-direction:column;gap:24px;}
  header{display:flex;justify-content:space-between;align-items:flex-end;}
  header h1{font-size:62px;color:#6b3416;font-weight:700;letter-spacing:-.01em;}
  header h1 span{color:#e2702d;}
  header p{font-size:22px;color:#80502e;font-weight:600;margin-top:6px;}
  .grid{display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:22px;flex:1;}
  .anim{padding:18px 20px 16px;display:flex;flex-direction:column;background:linear-gradient(180deg,rgba(255,250,243,.93),rgba(252,240,224,.93));}
  .anim .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;}
  .anim h2{font-family:'Fredoka';font-weight:600;font-size:33px;color:#6b3416;line-height:1.05;}
  .anim .meta{font-size:17px;font-weight:800;color:#96643f;background:#fff7ec;border:2px solid rgba(122,62,29,.12);padding:5px 13px;border-radius:999px;}
  .strip{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;background:radial-gradient(circle at 50% 46%, #fffdf8, #faeedc 78%);border-radius:20px;border:2px solid rgba(122,62,29,.08);padding:8px 8px 6px;flex:1;align-items:center;}
  .strip img{width:100%;height:150px;object-fit:contain;}
  .anim p{font-size:17.5px;line-height:1.28;color:#7c4d2d;font-weight:600;margin-top:9px;}
  .anim .bot{display:flex;justify-content:space-between;align-items:center;margin-top:8px;}
  .anim .loop{font-size:15.5px;font-weight:800;color:#b05426;}
  `;
  const body = `<div class="wrap">
    <header>
      <div><div class="logo" style="font-size:25px;margin-bottom:8px;"><span class="mark" style="width:44px;height:44px;font-size:23px;border-radius:13px;">G</span> GAUFRE · BIBLIOTHÈQUE D’ASSETS</div>
      <h1>9 animations bouclables<span>.</span></h1><p>Images clés extraites des spritesheets 256 px (6 images par animation). Boucle parfaite : la dernière image relance la première.</p></div>
      <div class="chip">212 images PNG 512 × 512 transparentes · spritesheets PNG + WebP + JSON</div>
    </header>
    <div class="grid">
      ${ANIMS.map(([id, fr, desc, frames, fps, dur]) => {
        const idxs = sample.map((f) => Math.round(f * frames) % frames);
        const imgs = idxs.map((i) => `<img src="${fileUrl(path.join(RAW, 'animations', id, `frame_${String(i).padStart(2, '0')}.png`))}">`).join('');
        return `<div class="anim card"><div class="top"><h2>${fr}</h2><span class="meta">${fps} i/s · ${(dur / 1000).toFixed(1).replace('.', ',')} s</span></div><div class="strip">${imgs}</div><p>${desc}</p><div class="bot"><span class="id">${id}</span><span class="loop">${frames} images · boucle</span></div></div>`;
      }).join('')}
    </div>
    <footer class="footer"><span>Frames 512 px dans animations/{id}/ · spritesheets 256 px + JSON dans exports/spritesheets/ · clips 3D dans exports/3d/</span><span>animations_sheet.png</span></footer>
  </div>`;
  return pageHtml(W, H, css, body);
}

async function makeViewCrops() {
  for (const id of ['front_view', 'side_view', 'back_view']) {
    const raw = path.join(RAW, 'concept', `${id}.png`);
    await sharp(raw)
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 6 })
      .resize(1000, 1000, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toFile(path.join(TMP, `crop_${id}.png`));
  }
}

(async () => {
  await makeViewCrops();
  const browser = await launch();
  const jobs = [
    ['character_sheet', characterSheet(), 2400, 1600, path.join(M, 'concept', 'character_sheet.png')],
    ['expressions_sheet', expressionsSheet(), 2400, 1900, path.join(M, 'exports/sheets', 'expressions_sheet.png')],
    ['poses_sheet', posesSheet(), 2560, 1640, path.join(M, 'exports/sheets', 'poses_sheet.png')],
    ['animations_sheet', animationsSheet(), 2400, 1900, path.join(M, 'exports/sheets', 'animations_sheet.png')],
  ];
  for (const [name, html, w, h, out] of jobs) {
    const htmlFile = path.join(TMP, `${name}.html`);
    fs.writeFileSync(htmlFile, html);
    let done = false;
    for (let attempt = 1; attempt <= 5 && !done; attempt++) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      await page.goto(pathToFileURL(htmlFile).href, { waitUntil: 'load', timeout: 60000 });
      const check = await page.evaluate(async () => {
        try { await window.__fontsPromise; } catch (e) { /* handled below */ }
        await document.fonts.ready;
        await Promise.all(Array.from(document.images).map(async (img) => { try { await img.decode(); } catch (e) { /* handled below */ } }));
        const h1 = document.querySelector('h1');
        return {
          fontsOk: document.fonts.check('600 40px Fredoka') && document.fonts.check('600 24px Nunito'),
          imgsOk: Array.from(document.images).every((i) => i.complete && i.naturalWidth > 0),
          textOk: !!h1 && h1.getBoundingClientRect().height > 20,
          bad: Array.from(document.images).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.src.split('/').pop()),
          fontStates: Array.from(document.fonts).map((f) => f.family + ':' + f.weight + ':' + f.status),
        };
      });
      await page.waitForTimeout(350);
      if (check.fontsOk && check.imgsOk && check.textOk) {
        await page.screenshot({ path: out, type: 'png' });
        done = true;
        await sharp(out).resize({ width: 1800 }).webp({ quality: 86, effort: 5 }).toFile(out.replace(/\.png$/, '.webp'));
        console.log('sheet', name, fs.statSync(out).size);
      } else {
        console.log('retry', name, attempt, JSON.stringify(check));
        await new Promise((r) => setTimeout(r, 500));
      }
      await page.close();
    }
    if (!done) throw new Error(`Could not render ${name}`);
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
