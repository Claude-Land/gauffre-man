# Croq’ Monsieur — analyse de référence & direction artistique

## 1. Ce que dit la planche de référence

La planche fournie (« Gaufre-Monsieur », 1402 × 1122 px) donne le cap suivant :

- **Rendu 3D cartoon chaleureux** : volumes épais et ronds, matériaux appétissants, lumière de studio douce, ombres propres.
- **Silhouette compacte et lisible** : une grande « tranche » presque carrée qui porte tout le personnage, des membres courts, de grosses mains et de grosses chaussures.
- **Visage très expressif** : grands yeux noirs brillants, sourcils mobiles, joues roses, bouche large et gourmande.
- **Accessoires signature** : gants blanc crème à revers et baskets à lacets et embout clair.
- **Atmosphère de marque locale** : tons crème, pain doré, orange toasté, fromage jaune, jambon rose ; le poster « CROQ. » accompagne cette envie de snacks gourmands et généreux.

La référence montre un personnage à la texture de gaufre. **Le brief demande explicitement un vrai croque-monsieur, pas une gaufre.** Nous avons donc gardé la grammaire visuelle (proportions, matière, lumière, regard, gants, baskets) et changé le sujet : pain de mie toasté, jambon et fromage.

## 2. Choix de conception : croque-monsieur, pas gaufre

| Élément | Référence gaufre | Notre mascotte Croq’ Monsieur |
|---|---|---|
| Corps | Pâte à gaufre quadrillée | **Pain de mie** à deux lobes, croûte dorée, mie claire et poreuse |
| Quadrillage | Alvéoles profondes de gaufrier | **Marques carrées du gaufrier**, peu profondes, gaufrées à la surface du pain |
| Garniture | Absente / décorative | **Jambon rose et fromage fondu** en couche ondulée entre deux tranches, visibles sur la tranche et en bordure |
| Coulant | — | **Un fromage qui déborde** au coin inférieur droit, lisible sans gêner les jambes |
| Structure | Une seule plaque | **Deux tranches** distinctes, légèrement entrouvertes (la tranche avant pivote de quelques degrés) |
| Visage | Yeux, bouche, joues | Même énergie : yeux noirs brillants, sourcils épais, joues pêche, 8 bouches, larmes, clignements |
| Membres | Gants crème, chaussures claires | **Gants crème à revers** et **baskets orange** à embout crème, lacets et liserés |
| Palette | Dorés, crème, orange | Identique, complétée par le rose jambon et le jaune fromage |

**Décisions clés :**

1. **Silhouette pain de mie** : deux bosses douces en haut, flancs légèrement bombés, base arrondie. La croûte est une bordure épaisse orange-brun ; la mie est un dégradé doré avec pores et taches de grillé.
2. **Marques de gaufrier peu profondes** : quadrillage régulier (4 × 5 cases) gravé dans la texture et le relief, avec une arête claire/sombre pour suggérer le creux sans transformer le pain en gaufre.
3. **Garniture généreuse mais lisible** : deux bandes ondulées (jambon rose et fromage jaune) entourent l’intérieur ; le jambon dépasse sur le haut et le côté gauche, le fromage sur le bas et le coin droit. Un seul coulant de fromage, décalé à droite, pour éviter l’effet « troisième jambe ».
4. **Proportions** : le pain occupe environ deux tiers de la hauteur ; jambes courtes, gants surdimensionnés, chaussures massives mais arrondies. Les yeux sont placés dans la moitié haute pour garder un visage « bébé cartoon » universel.
5. **Personnalité** : un clin d’œil, un pouce levé, un fromage qui coule et des expressions très lisibles. Le ton est gourmand, complice, jamais niais.

## 3. Palette et matières

| Rôle | Hex | Matière |
|---|---|---|
| Pain doré (mie) | `#F7BF58` | Map procédurale : pores, taches de toast, dégradé chaud |
| Croûte toastée | `#C06A24` | Bande de croûte + bump, plus foncée sur les arêtes |
| Fromage fondu | `#FFC83D` | Jaune satiné, reflets doux, bords arrondis |
| Jambon rose | `#F58A8F` | Rose tendre, ondulations et fin liseré plus soutenu |
| Gants crème | `#FFF1DD` | Crème chaud, ombrage doux |
| Baskets orange | `#F5A03C` | Orange franc + embout, semelle et lacets crème |
| Yeux & cacao | `#3A1C10` | Brun très foncé, reflets blancs |
| Joues pêche | `#FF8B66` | Rose pêche doux, opacité variable selon l’expression |

**Éclairage** : clé chaude venant de la gauche (`#FFF0DD`), débouchage pêche à droite, contre-jour doré et contre-jour gauche, demi-sphère ciel chaud/sol brun, environnement de studio doux (RoomEnvironment) pour les reflets PBR. Tone mapping ACES, exposition 0,92. Le fond reste transparent : une tache de contact douce est incluse dans les images pour asseoir le personnage.

## 4. Cohérence : un seul modèle, un seul moteur

Tous les assets proviennent du **même modèle 3D construit en code** (Three.js 0.170), sans génération d’image par IA et sans retouche image par image :

- `src/bread.js` : silhouette du pain.
- `src/textures.js` : textures procédurales (mie, croûte, jambon, fromage, grain, ombre, vapeur).
- `src/character.js` : modèle complet (tranches, garniture, visage, membres, accessoires).
- `src/state.js` : 9 expressions, 8 poses, 9 animations — chaque état pilote les mêmes paramètres (yeux, sourcils, bouche, bras, jambes, props).
- `src/stage.js` : lumières, caméra, cadrages nommés.
- `src/glb.js` : mise en cache des clips dans un GLB standard.

Chaque rendu final est un screenshot WebGL hors écran (Chromium + SwiftShader) à 1600, 1200, 1024 ou 512 px, puis optimisé sans perte avec Sharp. Les planches de présentation sont composées en HTML/CSS avec les polices de marque (Fredoka & Nunito, SIL OFL). Les SVG sont des interprétations vectorielles plates dérivées du modèle, pas des traces automatiques des rendus.

**Contrôles effectués** : inspection visuelle des planches et des images clés (expressions, poses, 9 animations), vérification des dimensions et de la transparence, rechargement du GLB dans le viewer web avec les 9 clips, test des interactions (lightbox, lecteur de spritesheet, sélection de clip, orbite).

## 5. Limites réelles et alternatives

| Limite | Ce que nous livrons | Alternative / évolution |
|---|---|---|
| Pas de fichier Blender / rig skinné | Modèle procédural Three.js + GLB à hiérarchie d’objets et pistes de transformation cuites | Exporter vers Blender (.glb → FBX/rig) si une équipe 3D veut un squelette éditable ; le code source suffit pour régénérer |
| GLB de 10,9 Mo | 9 clips (5 040 clés d’animation), 8 textures 512 px embarquées, 141 maillages | Draco/KTX2 ou fusion des maillages/matériaux pour viser < 5 Mo côté web ; pour le web léger, utiliser les spritesheets 256 px (une animation ≈ 150 Ko – 1,1 Mo) |
| Expressions et poses non intégrées comme clips GLB | Elles existent en PNG/WebP haute définition ; le GLB contient les 9 animations (qui embarquent le visage) | Ajouter 17 clips courts (1 image) au GLB ou produire un fichier par pose depuis `src/state.js` |
| Visibilité des accessoires | glTF n’a pas de piste de visibilité : les props cachés sont réduits à l’échelle 0 et réapparaissent par animation d’échelle | Standard courant ; si un moteur tiers gère mal l’échelle 0, utiliser un format à visibility tracks (USDZ, Lottie) |
| Rendu 3D hors ligne logiciel | 212 images 512 px et 21 rendus HD issus de captures WebGL | Pas de GPU : rendu plus lent à régénérer (5–10 min), mais résultats reproductibles |
| Ombres | Tache de contact douce vectorielle incluse dans les PNG (pas d’ombre portée sur un décor) | Intégrer le PNG sur un décor clair ; le blob suit le personnage et s’estompe quand il saute |
| SVG | 6 éléments vectoriels plats (icône, badge, logo, palette, motif, mascotte plate), textes convertis en tracés | Pour un logo modifiable, repasser par une police ou éditer les tracés ; les SVG ne remplacent pas le rendu 3D |
| Animations 2D | 212 frames 512 px, 9 spritesheets 256 px PNG + WebP + JSON | GIF/APNG/WebM non fournis (les spritesheets + JSON couvrent le web et le mobile) |

## 6. Ce qui rend la bibliothèque exploitable

- **Nommage stable et documenté** : `expressions/{id}.png`, `poses/{id}.png`, `animations/{id}/frame_XX.png`, `spritesheets/{id}.{png,webp,json}`, `3d/croq_monsieur.glb`.
- **Trois niveaux de poids** : PNG 1024 transparent (production), WebP 512 + PNG 512 (web), spritesheets 256 (2D légère).
- **Viewer autonome** : `exports/web/index.html` regroupe galerie, lecteur spritesheet, viewer 3D et kit SVG ; il suffit de servir le dossier `mascot/`.
- **Catalogue lisible par machine** : `exports/manifest.json` décrit chaque fichier, ses dimensions et son rôle.
