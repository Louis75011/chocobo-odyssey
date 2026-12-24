"use strict";

/* "Comment jouer": three or four bubbles for the screen in front of the player, and the controls table. */

const GUIDES = {
    worldmap: [
        { title: 'La carte', text: 'Déplacez votre chocobo (ZQSD, flèches, clic, stick ou croix). Devant un lieu nommé, Entrée ou A pour entrer.', at: '#canvas-worldmap' },
        { title: 'Picorer', text: 'F, X à la manette ou le bouton Picorer : vous grattez le sol. Les Chocographes indiquent où chercher.', at: '#wm-side' },
        { title: 'Les lieux', text: 'La barre du haut mène partout. À la manette : LB et RB changent d’écran, Y passe aux boutons.', at: 'header nav' }
    ],
    stable: [
        { title: 'L’étable', text: 'Nommez votre chocobo et choisissez son plumage : chacun apporte un art différent au donjon.', at: '#canvas-stable' },
        { title: 'Les légumes', text: 'Nourrissez-le pour monter ses quatre statistiques : elles comptent dans tous les jeux.', at: '#stable-greens' },
        { title: 'Chariots et forge', text: 'Quatre chariots à atteler, des serres et des colliers à forger avec le mythril du donjon.', at: '#stable-tab-carts' }
    ],
    market: [
        { title: 'Vendre', text: 'Les reliques de la fouille et du donjon se changent ici en Gils.', at: '#market-sell-list' },
        { title: 'Acheter', text: 'Légumes, plumes, chariots, équipement, Chocographes et plumages : choisissez l’onglet.', at: '#market-buy-list' }
    ],
    dig: [
        { title: 'Creuse !', text: 'Cinq coffres sont enfouis. Picorez (Espace, A ou le bouton) et écoutez le cri.', at: '#canvas-dig' },
        { title: 'Les cris', text: '« Koué... » : loin. « Kou-Koué ! » : proche. « KOU-KOUÉÉÉ !! » : dessous, picorez encore au même endroit.', at: '#dig-head' },
        { title: 'À deux', text: 'J1 : ZQSD et Espace. J2 : flèches et Entrée. Ou une manette chacun.', at: '#dig-mode' }
    ],
    race: [
        { title: 'La course', text: 'Dirigez votre chariot (ZQSD, flèches, stick). Espace ou A déclenche le turbo tant qu’il reste de l’endurance.', at: '#canvas-race' },
        { title: 'La piste', text: 'Grand Prix : la boue freine, les plaques bleues accélèrent. Slalom : les ballons retirent 3 secondes, les oiseaux en ajoutent 3.', at: '#race-head' },
        { title: 'À deux', text: 'J1 : ZQSD et Espace. J2 : flèches et Entrée. Ou une manette chacun.', at: '#race-players' }
    ],
    dungeon: [
        { title: 'Le donjon', text: 'Tour par tour : un pas ou un coup, puis les monstres répondent. Trouvez l’escalier doré.', at: '#canvas-dungeon' },
        { title: 'Vos actions', text: 'Art spécial, observer (révèle les pièges), légume de soin, plume pour sortir avec tout le butin.', at: '#dng-actions' },
        { title: 'Les Gardiens', text: 'Chaque ruine a le sien. Quand des cases rougissent, sortez-en avant le tour suivant.', at: '#dng-floors' },
        { title: 'Le risque', text: 'Si l’équipe tombe, vous ne gardez que la moitié du sac. La difficulté du menu Pause règle la force des monstres.', at: '#dng-heroes-ui' }
    ],
    party: [
        { title: 'Le plateau', text: 'De un à quatre joueurs locaux ou ordinateurs. Lancez le dé, gagnez des Gils, achetez les Étoiles de Cristal.', at: '#party-setup-view, #canvas-party' },
        { title: 'Les épreuves', text: 'À la fin de chaque tour, un mini-jeu rapporte des Gils à tout le monde.', at: '#party-setup-view, #party-scoreboard' },
        { title: 'À plusieurs', text: 'J1 : ZQSD et Espace. J2 : flèches et Entrée. J3 : IJKL et U. J4 : pavé 8456 et 0. Ou une manette chacun.', at: '#party-slots-config, #party-items-bar' }
    ]
};

function guideSteps() {
    return GUIDES[currentScreen] || GUIDES.worldmap;
}

const CONTROLS = [
    ['Se déplacer', 'ZQSD ou flèches, clic sur la carte', 'Stick ou croix'],
    ['Entrer dans un lieu', 'Entrée', 'A'],
    ['Picorer (carte)', 'F', 'X'],
    ['Picorer, turbo (J1)', 'Espace (Maj gauche : turbo)', 'A'],
    ['Joueur 2', 'Flèches et Entrée', 'Seconde manette'],
    ['Joueur 3', 'IJKL et U', 'Troisième manette'],
    ['Joueur 4', 'Pavé 8456 et 0', 'Quatrième manette'],
    ['Donjon : attendre', 'Espace', 'A'],
    ['Donjon : art, observer, soin, plume', '1, 2, 3, 4', 'X, Y, B, Back'],
    ['Changer d’écran', 'Clic sur la barre', 'LB et RB'],
    ['Boutons et fenêtres', 'Souris ou Tab et Entrée', 'Croix et A (A change une liste), B pour revenir'],
    ['Boutons depuis la carte', 'Souris', 'Y'],
    ['Pause', 'Échap', 'Start']
];
