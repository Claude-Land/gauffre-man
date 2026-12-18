# Gaufre Monsieur — analyse de référence & direction artistique

## 1. Ce que dit la planche de référence

La planche fournie (« Planche de personnage — Gaufre-Monsieur ») montre le cap à atteindre :

- **Une vraie gaufre, pas une tranche de pain** : deux gaufres épaisses et croustillantes, à bord festonné, avec de **grandes alvéoles profondes** (grille 4 × 4) sur toute la surface.
- **Un sandwich généreux** : jambon rose et fromage fondu visibles entre les deux gaufres, principalement sur le flanc gauche et le bas, avec un fromage qui coule au coin inférieur droit.
- **Un visage qui occupe la gaufre** : grands yeux noirs brillants, sourcils mobiles, joues pêche, grande bouche gourmande.
- **Des accessoires signature** : gants blanc crème à revers, baskets orange à embout crème, lacets et semelle claire, membres brun cacao.
- **Une lecture 360°** : face expressive, profil épais avec la garniture visible, dos à la grille de gaufre propre et lisible. La mascotte est pensée pour tourner au-dessus d’un food-truck : la silhouette et le quadrillage doivent rester reconnaissables de tous les côtés.

## 2. Choix de conception : la gaufre avant tout

| Élément | Notre mascotte Gaufre Monsieur |
|---|---|
| Corps | **Deux gaufres épaisses** (≈ 0,26 unité chacune) à contour festonné, cuites en dégradé doré avec croûte plus foncée sur les bords |
| Quadrillage | **4 × 4 alvéoles profondes** : poches texturées (creux sombre en haut à gauche, lumière en bas à droite, pores) + **3 barres en relief par axe** sur chaque face extérieure |
| Garniture | **Jambon rose et fromage fondu** en couches ondulées entre les gaufres, lisibles sur le flanc gauche et le bas |
| Coulant | **Fromage qui déborde** au coin inférieur droit, en deux coulures, sans gêner les jambes |
| Structure | La gaufre avant pivote légèrement (0,17 rad) pour entrouvrir le sandwich et révéler la garniture |
| Visage | Yeux noirs brillants avec reflets doubles, sourcils épais, joues pêche, 8 bouches, larmes, clignements |
| Membres | Gants crème à revers, baskets orange à embout crème, lacets et liserés |
| Rotation | Face et dos partagent la même grille profonde ; le dos est une gaufre complète, sans accessoire qui dépasse |

**Décisions clés :**

1. **Silhouette festonnée** : contour presque carré (1,31 × 1,35 unité), angles très arrondis et bords légèrement ondulés pour évoquer le bord croustillant d’une gaufre moulée.
2. **Alvéoles lisibles à distance** : la texture procédurale et les barres 3D suivent exactement la même grille 4 × 4. Les poches sont volontairement sombres et profondes, les arêtes dorées attrapent la lumière.
3. **Garniture maîtrisée** : les lobes de jambon et de fromage sont concentrés à gauche et en bas pour ne pas créer un halo rose autour de la tête et garder une silhouette nette de dos.
4. **Proportions** : la gaufre occupe environ deux tiers de la hauteur ; jambes courtes, gants et chaussures surdimensionnés. Le visage est centré sur la grille, les yeux dans la moitié haute.
5. **Personnalité** : clin d’œil, pouce levé, fromage qui coule, expressions très lisibles. Ton gourmand et complice, jamais niais.

## 3. Palette et matières

| Rôle | Hex | Matière |
|---|---|---|
| Gaufre dorée | `#F7BF58` | Base procédurale 1024 px : dégradé doré, taches de cuisson, alvéoles, pores |
| Croûte toastée | `#C06A24` | Bande de croûte + bump, plus foncée sur les arêtes ; texture de flanc dédiée |
| Fromage fondu | `#FFC83D` | Jaune satiné, forte brillance (clearcoat), bords arrondis et coulures |
| Jambon rose | `#F58A8F` | Rose tendre, ondulations et liseré plus soutenu |
| Gants crème | `#FFF1DD` | Crème chaud, ombrage doux |
| Baskets orange | `#F5A03C` | Orange franc + embout, semelle et lacets crème |
| Yeux & cacao | `#3A1C10` | Brun très foncé, reflets blancs |
| Joues pêche | `#FF8B66` | Rose pêche doux, opacité variable selon l’expression |

**Éclairage** : clé chaude venant de la gauche (`#FFF0DD`), débouchage pêche à droite, contre-jour doré et contre-jour gauche, demi-sphère ciel chaud/sol brun, environnement de studio doux (RoomEnvironment) pour les reflets PBR. Tone mapping ACES, exposition 0,92. Fond transparent : une tache de contact douce est incluse pour asseoir le personnage.

## 4. Cohérence : un seul modèle, un seul moteur

Tous les assets proviennent du **même modèle 3D construit en code** (Three.js 0.170), sans génération d’image par IA et sans retouche image par image :

- `src/bread.js` — contour festonné de la gaufre et définition de la grille 4 × 4 (`WAFFLE_GRID`).
- `src/textures.js` — textures procédurales : gaufre (face + bump), arêtes, croûte, jambon, fromage, grain, ombre, vapeur.
- `src/character.js` — modèle complet : deux gaufres, grilles en relief, garniture, visage, membres, accessoires.
- `src/state.js` — 9 expressions, 8 poses, 9 animations ; chaque état pilote les mêmes paramètres (yeux, sourcils, bouche, bras, jambes, props).
- `src/stage.js` — lumières, caméra, cadrages nommés.
- `src/glb.js` — export GLB standard avec les 9 clips.

Chaque rendu final est une capture WebGL hors écran (Chromium + SwiftShader) à 1600, 1200, 1024 ou 512 px, puis optimisé sans perte avec Sharp. Les planches de présentation sont composées en HTML/CSS avec les polices de marque (Fredoka & Nunito, SIL OFL). Les SVG sont des interprétations vectorielles plates cohérentes avec le modèle 3D (gaufre, alvéoles, visage, garniture, gants, baskets).

## 5. Limites réelles et alternatives

| Limite | Ce que nous livrons | Alternative / évolution |
|---|---|---|
| Pas de fichier Blender / rig skinné | Modèle procédural Three.js + GLB à hiérarchie d’objets et pistes de transformation cuites | Exporter vers Blender (.glb → FBX/rig) pour un squelette éditable ; le code source suffit à régénérer |
| Poids du GLB | 9 clips, maillages et textures 512 px embarquées | Draco/KTX2 ou fusion des maillages/matériaux ; pour le web léger, utiliser les spritesheets 256 px |
| Expressions et poses hors GLB | PNG/WebP haute définition ; le GLB contient les 9 animations (visage inclus) | Ajouter 17 clips courts au GLB depuis `src/state.js` |
| Visibilité des accessoires | glTF n’a pas de piste de visibilité : les props cachés sont à l’échelle 0 et réapparaissent par animation d’échelle | Standard courant ; compatible Three.js, Babylon.js, model-viewer |
| Rendu 3D logiciel | 212 images 512 px et 21 rendus HD issus de captures WebGL | Pas de GPU : régénération en plusieurs minutes, résultats reproductibles |
| Ombres | Tache de contact douce incluse dans les PNG (pas d’ombre portée sur décor) | Intégrer le PNG sur un décor clair ; le blob suit le personnage et s’estompe quand il saute |
| SVG | 6 éléments vectoriels plats (icône, badge, logo, palette, motif, mascotte plate), textes convertis en tracés | Pour un logo modifiable, repasser par une police ou éditer les tracés |
| Animations 2D | 212 frames 512 px, 9 spritesheets 256 px PNG + WebP + JSON | GIF/APNG/WebM non fournis (les spritesheets + JSON couvrent le web et le mobile) |

## 6. Ce qui rend la bibliothèque exploitable

- **Nommage stable et documenté** : `expressions/{id}.png`, `poses/{id}.png`, `animations/{id}/frame_XX.png`, `spritesheets/{id}.{png,webp,json}`, `3d/gaufre_monsieur.glb`.
- **Trois niveaux de poids** : PNG 1024 transparent (production), WebP 512 + PNG 512 (web), spritesheets 256 (2D légère).
- **Viewer autonome** : `exports/web/index.html` regroupe galerie, lecteur spritesheet, viewer 3D et kit SVG ; il suffit de servir le dossier `mascot/`.
- **Catalogue lisible par machine** : `exports/manifest.json` décrit chaque fichier, ses dimensions et son rôle.
