[简体中文](README.zh-Hans.md) · [繁體中文](README.zh-Hant.md) · [English](README.md) · [日本語](README.ja.md) · [한국어](README.ko.md) · [Español](README.es.md) · Français

# Storm Window · Lumières après la panne

Une ville miniature tient dans une fenêtre. Poussez le nuage d’orage pour éclairer la route du dernier tram. Après le passage du nuage, chaque foyer laisse ses lumières un moment, puis s’endort, fenêtre après fenêtre. En bas à droite, le quai des pêcheurs : une barque entre dans son poste, et le feu de balisage balaie lentement l’eau.

[![Storm Window : le dernier tram est rentré, et le quai des pêcheurs est encore éclairé. L’interface est en anglais](aasets/storm-en.png)](aasets/storm-en.mp4)

Cliquez sur l’image pour lire la démo, environ 37 secondes. La capture est en anglais ; la langue se change dans la barre de titre.

## En local

Node.js 20.19 ou plus, ou 22.12 ou plus.

```sh
npm ci
npm run dev
```

Ouvrez [http://127.0.0.1:4362/](http://127.0.0.1:4362/).

- **Le nuage :** Faites-le glisser à l’horizontale. Une fois arrêté, maintenez. Le nuage enfle et sa base s’éclaire. Relâchez pour déclencher la foudre. Environ trois secondes donnent une charge complète ; une touche brève lâche un petit éclair. Les toits qui brillent en bleu indiquent où la foudre peut tomber. Faire glisser la barre de titre secoue aussi le nuage dans la fenêtre.
- **Ramener le dernier tram :** Allumez la vieille gare pour le faire partir, puis le marché et le pont. Si le tronçon devant lui est encore noir, le tram attend. Les lumières d’un tronçon déjà franchi peuvent s’éteindre peu à peu.
- **Le port :** On peut passer de la bruine à l’orage ou à la brume marine. La pluie, l’eau et le faisceau de la balise suivent la météo. Attendez un peu : un bateau de pêche accoste, et quelqu’un traverse le quai avec une caisse de poisson.
- **Langue :** L’anglais est la langue par défaut. Le menu globe, en haut à droite de la barre de titre, passe de 简体中文 à 繁體中文, English, 日本語, 한국어, Español et Français. Le choix est retenu dans ce navigateur.
- **Clavier :** Une fois la vue de la ville au premier plan, les flèches gauche et droite déplacent le nuage. Maj agrandit le pas. Maintenez la barre d’espace pour charger, puis relâchez pour frapper. Avec « Réduire les animations » activé, les éclairs au hasard disparaissent, et les flashs comme le mouvement ambiant sont atténués.

À l’ouverture, les fenêtres sont éteintes et quelques lampadaires restent allumés. Sans tenir le nuage, le ciel clignote encore de temps en temps. Ces éclairs restent dans les nuages et n’allument pas les maisons. « Voir la démo » lance la même démonstration d’environ 37 secondes.

La scène 3D utilise Three.js et WebGL. Immeubles, tram, pont de fer et port de pêche sont une géométrie procédurale. Le GLSL dessine les nuages volumétriques et le rideau de pluie. Un plan de rendu reflète l’eau en direct, et un calque Canvas 2D ajoute les gouttes sur la vitre. Chaque lumière de fenêtre est pilotée à part, par un attribut d’instance. Le rythme des lumières est dans [src/power.js](src/power.js). La charge et les règles du tram sont dans [src/play.js](src/play.js). Les textes de l’interface sont dans [src/i18n.js](src/i18n.js).

```sh
npm test
npm run build
```

`dist/` peut être publié comme site statique. La police est Instrument Serif.
