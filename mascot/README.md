# Gaufre Monsieur — bibliothèque d’assets de la mascotte 3D

Mascotte gaufre monsieur originale : deux gaufres épaisses à bord festonné et alvéoles profondes (grille 4 × 4), jambon rose et fromage fondu, gants crème et baskets orange. Pensée pour tourner au-dessus d’un food-truck, elle reste lisible de face, de profil et de dos. Tous les assets sortent du **même modèle 3D procédural** (Three.js), avec le même éclairage et la même caméra : la cohérence est garantie par construction, pas par retouche.

![Planche de personnage](concept/character_sheet.png)

## Démarrage rapide

```bash
# Depuis la racine du projet
python3 -m http.server 8080 --directory mascot
# Ouvrir http://localhost:8080/exports/web/index.html
```

Le showroom web (autonome) contient : galerie d’expressions et de poses avec lightbox et téléchargements, lecteur de spritesheets 2D, viewer 3D interactif du GLB (orbite, zoom, 9 clips), kit SVG et palette de la direction artistique. La direction artistique reprend la palette crème `#FFF6E9`, brun grillé `#5C3317`, fromage doré `#F5A623` et ketchup `#E5484D`, avec des cartes façon menu de food-truck et des apparitions au scroll. Le GLB (9 clips d’animation) n’est chargé qu’à l’approche de la section 3D (ou sur clic) pour ne pas bloquer le premier affichage ; la rotation automatique permet de contrôler la mascotte sur 360°. Il faut le servir en HTTP (les navigateurs bloquent `fetch` et les modules 3D en `file://`).

## Arborescence

```text
mascot/
├── README.md                     ce guide
├── concept/
│   ├── analysis.md               analyse de la référence & direction artistique
│   ├── character_sheet.png       planche de personnage 2400 × 1600 (+ .webp)
│   ├── main_character/           main_character.png — 1600 × 1600, PNG transparent
│   ├── front_view/               front_view.png — 1200 × 1200
│   ├── side_view/                side_view.png — 1200 × 1200
│   └── back_view/                back_view.png — 1200 × 1200
├── expressions/                  9 expressions — PNG 1024 × 1024 transparents
│   ├── happy.png                 Heureux
│   ├── very_enthusiastic.png     Très enthousiaste
│   ├── surprised.png             Surpris
│   ├── angry.png                 En colère
│   ├── sad.png                   Triste
│   ├── tired.png                 Fatigué
│   ├── proud.png                 Fier
│   ├── in_love.png               Amoureux
│   └── mischievous.png           Malicieux
├── poses/                        8 poses — PNG 1024 × 1024 transparents
│   ├── neutral.png               Debout, pose neutre
│   ├── running.png               En train de courir
│   ├── jumping.png               En train de sauter
│   ├── dancing.png               En train de danser
│   ├── thumbs_up.png             Pouce levé
│   ├── sleeping.png              En train de dormir
│   ├── presenting.png            Présente une gaufre
│   └── eating.png                En train de manger
├── animations/
│   ├── idle/                     frame_00.png … frame_31.png + metadata.json (32 i, 16 i/s, 2,0 s)
│   ├── walk/                     24 images, 16 i/s, 1,5 s
│   ├── run/                      16 images, 16 i/s, 1,0 s
│   ├── jump/                     24 images, 16 i/s, 1,5 s
│   ├── dance/                    32 images, 16 i/s, 2,0 s
│   ├── celebrate/                32 images, 16 i/s, 2,0 s
│   ├── blink/                    12 images, 12 i/s, 1,0 s
│   ├── sad/                      24 images, 12 i/s, 2,0 s
│   └── surprised/                16 images, 16 i/s, 1,0 s
└── exports/
    ├── manifest.json             catalogue complet (fichiers, tailles, formats, rôles)
    ├── 3d/gaufre_monsieur.glb    modèle + 9 clips d’animation (glTF 2.0 binaire)
    ├── spritesheets/             <id>.png + <id>.webp + <id>.json (cellules 256 px)
    ├── sheets/                   planches légendées : expressions, poses, animations (PNG + WebP)
    ├── svg/                      mascot_flat, mascot_icon, badge_gaufre, logo_horizontal, palette, pattern_gaufrier
    └── web/                      viewer autonome + dérivés web
        ├── index.html · viewer.css · viewer.js
        ├── concept/              main_character (PNG/WebP 1024, WebP 512) + vues 640/512
        ├── expressions/          <id>.webp + <id>.png — 512 px
        ├── poses/                <id>.webp + <id>.png — 512 px
        └── fonts/                Fredoka & Nunito (woff2, SIL OFL)
```

Toutes les frames d’animation font **512 × 512 px** sur fond transparent. Chaque dossier d’animation contient un `metadata.json` (fps, nombre d’images, durée, boucle, description, liste des fichiers). Les animations sont bouclables : l’image 0 suit naturellement la dernière image, sans doublon.

## Tableau des formats

| Usage | Format | Dimensions | Poids indicatif |
|---|---|---|---|
| Impression / bannières | PNG transparent | personnage 1600, vues 1200, expressions & poses 1024 | 100–400 Ko / image |
| Web & mobile | WebP (+ PNG de secours) | 512 (expressions, poses), 1024 / 640 / 512 (concept) | 25–120 Ko / image |
| Animations 2D | PNG transparent en séquence | 512 × 512 | ~55–150 Ko / image, 212 images |
| Spritesheets 2D | PNG + WebP + JSON | cellules 256 × 256 ; grille 8 colonnes (6 pour `blink`) | 150 Ko – 1,1 Mo / animation (selon la longueur) |
| 3D | glTF 2.0 binaire (.glb) | 1 scène, 9 clips, maillages et textures 512 px | ~13 Mo |
| Vectoriel | SVG | icône 512, badge 512, logo 1000 × 280, palette 1120 × 460, motif 360, mascotte plate 600 × 740 | 10–200 Ko |
| Planches | PNG 2400–2560 px + WebP 1800 px | 4 planches | 1,1–1,9 Mo |
| Documentation | Markdown + JSON | — | — |

Les PNG sont optimisés **sans perte** (compression maximale, RGBA conservé) : aucune bande visible, transparence nette. Les WebP utilisent qualité 86–90 et alpha 92.

## Utiliser les assets

### 1. Images dans une page web

```html
<img src="exports/web/expressions/happy.webp" width="512" height="512" alt="Gaufre Monsieur heureux">
<!-- PNG 1024 pour la production : expressions/happy.png -->
```

### 2. Animer une spritesheet (2D)

```js
const meta = await (await fetch('exports/spritesheets/dance.json')).json();
const sheet = new Image();
sheet.src = 'exports/spritesheets/' + meta.spriteSheet.webp;
// canvas 256 × 256 (ou 512 en haute densité) :
let frame = 0;
setInterval(() => {
  const r = meta.frameRects[frame % meta.frames];
  ctx.clearRect(0, 0, 256, 256);
  ctx.drawImage(sheet, r.x, r.y, r.w, r.h, 0, 0, 256, 256);
  frame++;
}, 1000 / meta.fps);
```

`meta.frameRects` donne le rectangle de chaque image ; `meta.cellSize`, `columns`, `rows`, `fps`, `loop` et `durationMs` sont inclus. Variante CSS : `background-image` + `steps(n)` sur la feuille complète.

### 3. Charger le modèle 3D (Three.js)

```js
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const gltf = await new GLTFLoader().loadAsync('exports/3d/gaufre_monsieur.glb');
scene.add(gltf.scene);
const mixer = new THREE.AnimationMixer(gltf.scene);
mixer.clipAction(gltf.animations.find((c) => c.name === 'dance')).play();
// dans la boucle : mixer.update(deltaTemps)
```

Clips intégrés : `idle`, `walk`, `run`, `jump`, `dance`, `celebrate`, `blink`, `sad`, `surprised`. Les accessoires cachés sont à l’échelle 0 et réapparaissent par animation d’échelle (glTF n’a pas de piste de visibilité). Le GLB s’ouvre dans tout visualiseur glTF 2.0 (Three.js, Babylon.js, model-viewer, Blender…).

### 4. SVG

Les 6 fichiers de `exports/svg/` sont prêts pour le web, les réseaux et la papeterie : `mascot_icon.svg` (favicon / icône d’app), `badge_gaufre.svg` (sceau rond), `logo_horizontal.svg` (marque + signature), `palette.svg` (8 couleurs), `pattern_gaufrier.svg` (motif sans couture) et `mascot_flat.svg` (mascotte plate complète). Les textes sont **convertis en tracés** : aucun fichier de police requis, rendu identique partout.

## Limites et alternatives

- **Pas de fichier `.blend` ni de personnage skinné** : le modèle est construit en code (Three.js) et le GLB est une hiérarchie d’objets avec transformations cuites image par image. Pour un rig éditable, importer le GLB dans Blender puis créer squelette et poids.
- **Taille du GLB (~13 Mo)** : les 9 clips, les maillages (gaufres, grilles en relief, garniture, visage, membres, accessoires) et les textures pèsent surtout en géométrie et en clés ; les textures sont déjà limitées à 512 px à l’export. Pour un web très léger, préférer les spritesheets ; pour alléger le GLB, appliquer Draco/KTX2 ou retirer les accessoires.
- **Expressions et poses hors GLB** : les 9 expressions et 8 poses sont livrées en images ; le GLB ne contient que les 9 clips d’animation (le visage y est animé). Pour les avoir en 3D, générer un clip d’une image par état avec `src/state.js`.
- **Visibilité dans le GLB** : remplacée par des échelles 0 → échelle réelle. Compatible glTF 2.0 standard.
- **Pas de GIF/APNG/WebM** : les séquences PNG 512 et les spritesheets PNG/WebP + JSON couvrent les usages web, mobiles et jeux ; un GIF/WebM peut être dérivé en quelques lignes (ffmpeg, gifski) depuis les frames.
- **Ombres** : seule une tache de contact douce est incluse (PNG transparents). Pas d’ombre portée sur décor.
- **SVG** : interprétations plates du personnage, pas un rendu 3D vectorisé ; la mascotte complète détaillée reste le PNG/GLB.
- **Rendu** : les images sont rendues hors écran en WebGL logiciel (Chromium headless + SwiftShader), sans GPU. La régénération complète prend quelques minutes.

## Régénérer les assets

Prérequis : Node.js ≥ 20, `npm install` (three 0.170, playwright 1.49, sharp 0.33, esbuild 0.24, @fontsource/fredoka, @fontsource/nunito, opentype.js), un Chromium headless pour Playwright. Sur une machine standard : `npx playwright install chromium`. Dans cet environnement, Chromium et ses bibliothèques système sont extraits localement (`.apt/sysroot`, `~/.cache/ms-playwright`) et `scripts/browser.js` les charge automatiquement.

```bash
# 1) Bundle du moteur de rendu
npx esbuild src/page.js --bundle --format=iife --outfile=dist/render.js

# 2) Rendus bruts (out/raw) — les 212 frames prennent ~5 min, découpables :
node scripts/render_assets.js concept,expressions,poses
node scripts/render_assets.js anims
#   ou par lot, avec reprise :
#   ANIM_FILTER=idle,walk,run,jump SKIP_EXISTING=1 node scripts/render_assets.js anims
#   POSE_FILTER=sleeping node scripts/render_assets.js poses

# 3) GLB (clips cuits depuis le moteur d’état)
node scripts/render_assets.js glb

# 4) Bibliothèque finale : PNG optimisés, WebP, frames, spritesheets + JSON
node scripts/build_library.js

# 5) Planches de présentation (Chromium, sans WebGL)
node scripts/build_sheets.js

# 6) Showroom web (bundle + contrôles statiques)
npm run build
npm test

# 7) Catalogue
node scripts/build_manifest.js

# (optionnel) après modification de textes dans badge/logo/palette SVG :
node scripts/svg_text_to_paths.js
```

Scripts de contrôle facultatifs (production uniquement) : `scripts/check_viewer.js` et `scripts/check_3d.js` testent le viewer servi sur `http://127.0.0.1:8123` ; `scripts/preview.js` sert aux aperçus de cadrage. Le dossier `out/` (rendus bruts, captures, pages de planches) est temporaire et peut être supprimé.

Fichiers source : `src/bread.js` (contour festonné et grille 4 × 4), `src/textures.js` (matières procédurales : gaufre, arêtes, croûte, jambon, fromage), `src/character.js` (modèle, grilles en relief, visage, membres, accessoires), `src/state.js` (expressions, poses, animations), `src/stage.js` (lumières, caméras, cadrages), `src/glb.js` (export GLB), `scripts/*` (pipeline).

## Crédits & licence

- Direction artistique et production : atelier Freebuff, décembre 2026.
- Polices : **Fredoka** (Milena Brandão, Hafontia) et **Nunito** (Vernon Adams et al.) — SIL Open Font License 1.1, fichiers `woff2` inclus dans `exports/web/fonts/`.
- La planche de référence et le poster de marque fournis par le client ont servi de cadre d’inspiration ; aucun de leurs éléments n’est redistribué dans `mascot/`.
