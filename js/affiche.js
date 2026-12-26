/*
 * Bande-annonce : des vues du jeu, mises en mouvement par le lecteur commun (bande.js).
 */
if (window.SalleBande) {
  window.SalleBande.init(Object.assign({
    "titre": "Chocobo Odyssey",
    "album": {
      "lignes": [
        "CHOCOBO ODYSSEY"
      ],
      "devise": "Sub umbra alarum tuarum",
      "vues": [
        [
          "img/bande/2.jpg",
          "À l'étable : plumages, chariots et légumes"
        ],
        [
          "img/bande/3.jpg",
          "Slalom aux Ballons : attrapez-les, évitez les oiseaux"
        ],
        [
          "img/bande/4.jpg",
          "Donjon Mystère : deux chocobos dans le brouillard"
        ],
        [
          "img/bande/5.jpg",
          "Le plateau : dés, Gils et Étoiles de Cristal"
        ],
        [
          "img/bande/6.jpg",
          "La fin : l'abbé Benoît vous attend à la Citadelle"
        ],
        [
          "img/bande/7.jpg",
          "La carte et les épreuves de l’abbé Benoît"
        ]
      ]
    }
  },
  { titreVisible: '#nav-worldmap' }));
}
