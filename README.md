# Chocobo Odyssey

Treizième jeu de la [salle de jeux](https://salle-de-jeux-louis.vercel.app). Un jeu de rôle léger autour d'un chocobo : une carte du monde à explorer, une étable à soigner, des mini-jeux et un plateau à partager, à un ou jusqu'à quatre joueurs sur le même écran.

En ligne : <https://chocobo-odyssey.vercel.app>

Jeu de fan non officiel, fait pour le plaisir, sans lien avec Square Enix ni Nintendo. Les dessins sont tracés par le code et les sons sont synthétisés ; le jeu ne contient aucune image ni aucun son repris d'un autre jeu.

## Ce que contient le jeu

- **Profil persistant** : nom, plumage, quatre statistiques, Gils, sac, équipement, chariots, trophées.
- **Carte du monde** : six lieux et les Chocographes, des cartes qui indiquent où picorer.
- **Étable et forge** : légumes, cinq plumages qui donnent chacun un art au donjon, quatre chariots, serres et colliers.
- **Comptoir de négoce** : vente des reliques, achat de légumes, plumes, chariots, équipement, Chocographes et plumages.
- **Creuse ! Chocobo !** : fouille contre la montre, à un ou deux.
- **Grand Prix des Chariots** et **Slalom aux Ballons** : à un ou deux, avec des adversaires ordinateurs.
- **Donjon Mystère** : au tour par tour, brouillard et pièges, à un ou deux. Chaque ruine a son Gardien, qui annonce son coup spécial : la Tarasque (5 étages), le Graoully (7) et le Behemoth de Cristal (10).
- **Plateau Party-Game** : de un à quatre joueurs locaux ou ordinateurs, deux plateaux, quatre mini-jeux entre les tours.
- **Un fil conducteur** : un récit d'entrée, deux fois trois épreuves confiées par l'abbé Benoît (les trois Chocographes, un Gardien, un Grand Prix ; puis les trois Gardiens, le Slalom et un tournoi du Plateau), avec deux écrans de fin. La partie continue ensuite.

La difficulté (facile, normal, difficile) se choisit dans le menu Pause et agit sur le donjon, la fouille, les courses et les épreuves du plateau.

## Commandes

| Action | Clavier et souris | Manette |
|---|---|---|
| Se déplacer | ZQSD ou flèches, clic sur la carte | Stick ou croix |
| Entrer dans un lieu | Entrée | A |
| Picorer (carte) | F | X |
| Picorer, turbo (joueur 1) | Espace (Maj gauche : turbo) | A |
| Joueur 2 | Flèches et Entrée | Seconde manette |
| Joueur 3 | IJKL et U | Troisième manette |
| Joueur 4 | Pavé 8456 et 0 | Quatrième manette |
| Donjon : attendre | Espace | A |
| Donjon : art, observer, soin, plume | 1, 2, 3, 4 | X, Y, B, Back |
| Changer d'écran | Clic sur la barre | LB et RB |
| Boutons et fenêtres | Souris, ou Tab et Entrée | Croix et A (A change une liste), B pour revenir |
| Boutons depuis la carte | Souris | Y |
| Pause | Échap | Start |

Le jeu lit la position physique des touches : ZQSD sur un clavier AZERTY, WASD sur un clavier QWERTY.

Sur téléphone et tablette, une croix glissante et des boutons apparaissent quand une partie en a besoin ; les menus se jouent au toucher. Le tournoi de plateau à plusieurs se joue au clavier ou à la manette.

## Sauvegarde

Tout reste dans le navigateur (`localStorage`), rien n'est envoyé.

| Clé | Contenu |
|---|---|
| `arcade_chocobo_odyssey_save` | le profil |
| `chocobo_odyssey_complete_v3` | ancienne clé du fichier d'origine, reprise une fois si la nouvelle est absente, puis laissée en place |
| `chocobo_odyssey_son` | son coupé et volume général |
| `salle_reglages_chocobo-odyssey`, `salle_records_chocobo-odyssey`, `salle_guide_chocobo-odyssey` | réglages, records et bulles d'aide du socle commun |

Deux façons de transporter sa partie : le bouton disquette (fichier JSON à exporter ou importer) et le menu Pause, « Sauvegarde », qui donne un code à copier.

## Organisation

```
index.html            les écrans
css/style.css         mise en page, téléphone compris
js/socle.js           menu Pause commun (copie de ../socle.js)
js/intro.js           intro commune (copie de ../intro.js)
js/tactile.js         commandes tactiles (copie de ../tactile.js)
js/donnees.js         catalogues et table de difficulté
js/sauvegarde.js      profil, reprise, import et export
js/audio.js           sons synthétisés
js/rendu.js           dessin du chocobo
js/entrees.js         clavier, manettes, navigation dans les menus
js/interface.js       écrans, bandeau du haut, boucle à 60 pas par seconde
js/carte.js           carte du monde
js/etable.js          étable et forge
js/negoce.js          comptoir
js/fouille.js         Creuse ! Chocobo !
js/course.js          Grand Prix et Slalom
js/gardiens.js        les trois Gardiens du donjon
js/donjon.js          Donjon Mystère
js/plateau.js         Plateau Party-Game
js/recit.js           récit, épreuves de l'abbé, fin
js/aide.js            « Comment jouer » et tableau des commandes
js/extras.js          réglages du socle, tactile, version, mode hors ligne
sw.js                 jeu disponible hors ligne
```

Aucune compilation : des fichiers servis tels quels.

## Lancer en local

```
npx serve .
```

puis ouvrir l'adresse affichée.

## Tests

Ils tournent dans un Chromium invisible et sans son (Playwright, pris dans `~/outils/arx-playwright`) :

```
node outils/controle.mjs                      tout le jeu : écrans, mini-jeux joués jusqu'à une fin, sauvegarde, manettes, téléphone, hors ligne
node outils/controle.mjs --captures dossier   le même, avec des captures d'écran
node outils/banniere.mjs                      redessine img/partage.jpg avec l'art du jeu
node outils/captures.mjs dossier              les neuf images de présentation
bash outils/vers_portail.sh dossier           leur conversion pour le portail
```

Après un changement, monter la version dans `js/extras.js` et `sw.js`. Après un changement de la bannière, monter aussi le `?v=` des balises de partage.

## Licence

MIT, voir [LICENSE](LICENSE). Les noms et personnages évoqués appartiennent à leurs ayants droit et ne sont pas couverts par cette licence.
