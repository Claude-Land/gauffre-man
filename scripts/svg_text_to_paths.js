// Converts <text> elements in the brand SVGs to outline <path>s so the files
// render identically everywhere without needing installed fonts.
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');

const ROOT = path.resolve(__dirname, '..');
const fontsDir = (pkg, file) => path.join(ROOT, 'node_modules', '@fontsource', pkg, 'files', file);
const FONTS = {
  'Fredoka:700': fontsDir('fredoka', 'fredoka-latin-700-normal.woff'),
  'Fredoka:600': fontsDir('fredoka', 'fredoka-latin-600-normal.woff'),
  'Nunito:400': fontsDir('nunito', 'nunito-latin-400-normal.woff'),
  'Nunito:600': fontsDir('nunito', 'nunito-latin-600-normal.woff'),
  'Nunito:700': fontsDir('nunito', 'nunito-latin-700-normal.woff'),
  'Nunito:800': fontsDir('nunito', 'nunito-latin-800-normal.woff'),
};
const loaded = {};
function font(key) {
  if (!loaded[key]) {
    const buf = fs.readFileSync(FONTS[key]);
    loaded[key] = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  }
  return loaded[key];
}
const unescape = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function attrs(str) {
  const out = {};
  const re = /([a-zA-Z:-]+)="([^"]*)"/g;
  let m;
  while ((m = re.exec(str))) out[m[1]] = m[2];
  return out;
}

function textToPath(inner, defaults = {}) {
  return (match, attrStr, content) => {
    const a = { ...defaults, ...attrs(attrStr) };
    const text = unescape(content.replace(/<[^>]+>/g, ''));
    const family = (a['font-family'] || 'Nunito').split(',')[0].trim().replace(/^['"]|['"]$/g, '');
    let weight = String(a['font-weight'] || defaults['font-weight'] || 700);
    if (!FONTS[`${family}:${weight}`]) weight = '700';
    const f = font(`${family}:${weight}`);
    const size = parseFloat(a['font-size'] || 24);
    const ls = parseFloat(a['letter-spacing'] || 0);
    const x0 = parseFloat(a['x'] || 0);
    const y = parseFloat(a['y'] || 0);
    const scale = size / f.unitsPerEm;
    // measure
    let width = 0;
    const glyphs = f.stringToGlyphs(text);
    for (let i = 0; i < glyphs.length; i++) {
      width += glyphs[i].advanceWidth * scale;
      if (i < glyphs.length - 1) width += ls + f.getKerningValue(glyphs[i], glyphs[i + 1]) * scale;
    }
    let x = x0;
    const anchor = a['text-anchor'] || defaults['text-anchor'] || 'start';
    if (anchor === 'middle') x -= width / 2;
    else if (anchor === 'end') x -= width;
    let d = '';
    for (let i = 0; i < glyphs.length; i++) {
      const g = glyphs[i];
      const p = g.getPath(x, y, size);
      const s = p.toPathData(2);
      if (s) d += s;
      x += g.advanceWidth * scale + ls;
      if (i < glyphs.length - 1) x += f.getKerningValue(glyphs[i], glyphs[i + 1]) * scale;
    }
    const fill = a.fill || defaults.fill || '#000';
    const opacity = a.opacity ? ` opacity="${a.opacity}"` : '';
    return `<path aria-label="${escAttr(text)}" fill="${fill}"${opacity} d="${d}"/>`;
  };
}

function convert(file, defaults) {
  const p = path.join(ROOT, 'mascot', 'exports', 'svg', file);
  let svg = fs.readFileSync(p, 'utf8');
  svg = svg.replace(/<text\b([^>]*)>([\s\S]*?)<\/text>/g, textToPath(null, defaults));
  fs.writeFileSync(p, svg);
  console.log('converted', file, Math.round(fs.statSync(p).size / 1024) + ' Ko');
}

convert('badge_gaufre.svg', { 'font-family': 'Fredoka', 'font-weight': 700, fill: '#7a3e1d' });
convert('logo_horizontal.svg', { 'font-family': 'Fredoka', 'font-weight': 700, fill: '#7a3e1d' });
convert('palette.svg', { 'font-family': 'Nunito', 'font-weight': 700, fill: '#5e341a' });
