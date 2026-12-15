"use strict";

/* Catalogues: plumages, chariots, gear, vegetables, relics, chocographs, map and board items. */
const PLUMAGES = {
    yellow: { id: 'yellow', name: "Jaune d'Or",    main: '#facc15', shade: '#ca8a04', beak: '#f97316', price: 0,    desc: 'Plumage classique équilibré.', skill: 'Chocokick', cost: 4, skillDesc: 'Coup de patte puissant au corps à corps (180% dégâts).' },
    blue:   { id: 'blue',   name: 'Bleu Rivière',  main: '#38bdf8', shade: '#0284c7', beak: '#fb923c', price: 450,  desc: 'Reflets des lagunes cristallines.', skill: 'Souffle Aquatique', cost: 5, skillDesc: 'Jet d’eau à distance jusqu’à 3 cases.' },
    green:  { id: 'green',  name: 'Vert Montagne', main: '#4ade80', shade: '#15803d', beak: '#f97316', price: 600,  desc: 'Agile sur les hauteurs.', skill: 'Rafale Émeraude', cost: 5, skillDesc: 'Tourbillon frappant tous les ennemis adjacents.' },
    black:  { id: 'black',  name: 'Noir Ébène',    main: '#475569', shade: '#0f172a', beak: '#fbbf24', price: 1100, desc: 'Coureur nocturne légendaire.', skill: 'Météore Noir', cost: 7, skillDesc: 'Impact astral dévastateur dans un rayon de 3 cases.' },
    gold:   { id: 'gold',   name: 'Or Royal',      main: '#fde047', shade: '#b45309', beak: '#ef4444', price: 2200, desc: 'Plumage mythique rayonnant.', skill: 'Lumière Sacrée', cost: 6, skillDesc: 'Frappe tous les ennemis visibles et soigne 30% PV.' }
};

const CARTS = {
    sulky:   { id: 'sulky',   name: 'Sulky Éolien',   price: 0,    desc: 'Bois léger : +15% Agilité et accélération vive.', mods: { speed: 1.0, stamina: 1.0, flair: 1.0, agility: 1.15 }, mudResist: false, gilsBonus: 1.0,  driftBonus: 1.0,  c1: '#b45309', c2: '#fde68a' },
    magitek: { id: 'magitek', name: 'Char Magitek',   price: 850,  desc: 'Acier vapeur : +20% Vitesse max, -15% Agilité, ignore la boue.', mods: { speed: 1.20, stamina: 1.05, flair: 0.95, agility: 0.85 }, mudResist: true,  gilsBonus: 1.0,  driftBonus: 0.95, c1: '#64748b', c2: '#ef4444' },
    royal:   { id: 'royal',   name: 'Carrosse Royal', price: 1400, desc: 'Or et velours : +10% partout et +30% de Gils gagnés !', mods: { speed: 1.10, stamina: 1.10, flair: 1.10, agility: 1.10 }, mudResist: false, gilsBonus: 1.30, driftBonus: 1.05, c1: '#eab308', c2: '#be123c' },
    aero:    { id: 'aero',    name: 'Aéro-Traîneau',  price: 2000, desc: 'Cristal volant : ignore terrains difficiles et longs turbos !', mods: { speed: 1.15, stamina: 1.15, flair: 1.15, agility: 1.20 }, mudResist: true,  gilsBonus: 1.15, driftBonus: 1.35, c1: '#06b6d4', c2: '#e0f2fe' }
};

const TALONS = {
    wood_talons:    { id: 'wood_talons',    name: 'Serres de Bois',    atk: 4,  crit: 2,  price: 0,    desc: 'Serres légères d’entraînement.' },
    iron_talons:    { id: 'iron_talons',    name: 'Serres de Fer',     atk: 10, crit: 5,  price: 380,  desc: 'Acier trempé taillé pour les donjons.' },
    mythril_talons: { id: 'mythril_talons', name: 'Serres de Mythril', atk: 18, crit: 10, price: 950,  desc: 'Légères et tranchantes comme le cristal.' },
    ultima_talons:  { id: 'ultima_talons',  name: 'Serres Ultima',     atk: 28, crit: 18, price: 1850, desc: 'Forgées dans la lumière ancienne.' }
};

const COLLARS = {
    leather_collar: { id: 'leather_collar', name: 'Collier de Cuir',    def: 3,  hp: 10, price: 0,    desc: 'Protection souple de voyageur.' },
    chain_collar:   { id: 'chain_collar',   name: 'Plastron Maillé',    def: 8,  hp: 25, price: 400,  desc: 'Anneaux métalliques absorbant les chocs.' },
    mythril_collar: { id: 'mythril_collar', name: 'Collier de Mythril', def: 15, hp: 45, price: 980,  desc: 'Défense runique renforcée.' },
    genji_collar:   { id: 'genji_collar',   name: 'Armure Genji',       def: 24, hp: 75, price: 1900, desc: 'Armure légendaire quasi impénétrable.' }
};

const GREENS = {
    gysahl: { id: 'gysahl', name: 'Légume Gysahl', price: 60,  desc: '+2 Vitesse',               stats: { speed: 2, stamina: 0, flair: 0, agility: 0 }, color: '#4ade80' },
    reagan: { id: 'reagan', name: 'Légume Reagan', price: 90,  desc: '+2 Endurance, +2 Agilité', stats: { speed: 0, stamina: 2, flair: 0, agility: 2 }, color: '#38bdf8' },
    mimett: { id: 'mimett', name: 'Légume Mimett', price: 90,  desc: '+3 Flair',                 stats: { speed: 0, stamina: 0, flair: 3, agility: 0 }, color: '#c084fc' },
    sylkis: { id: 'sylkis', name: 'Légume Sylkis', price: 220, desc: '+2 à TOUTES les stats !',  stats: { speed: 2, stamina: 2, flair: 2, agility: 2 }, color: '#facc15' }
};

const RELICS = {
    gold_shard:     { id: 'gold_shard',     name: "Fragment d'Or",    sell: 120, icon: '🪙' },
    old_feather:    { id: 'old_feather',    name: 'Plume Ancienne',   sell: 180, icon: '🪶' },
    raw_crystal:    { id: 'raw_crystal',    name: 'Cristal Brut',     sell: 280, icon: '💎' },
    mog_statue:     { id: 'mog_statue',     name: 'Statuette Mog',    sell: 450, icon: '🗿' },
    ancient_tablet: { id: 'ancient_tablet', name: 'Tablette Runique', sell: 600, icon: '📜' },
    royal_crown:    { id: 'royal_crown',    name: 'Couronne Antique', sell: 750, icon: '👑' }
};

const CHOCOGRAPHS = [
    {
        id: 'cg_beach', name: 'Chocographe : Rivage Azur', price: 250,
        hint: 'Au sud-est, là où le sable doré rencontre les vagues.',
        x: 525, y: 325, r: 42,
        rewardText: '+600 Gils, Plumage Bleu Rivière & 2 Légumes Sylkis !',
        apply: (s) => { s.gils += 600; if (!s.unlockedPlumages.includes('blue')) s.unlockedPlumages.push('blue'); s.greens.sylkis += 2; }
    },
    {
        id: 'cg_peak', name: 'Chocographe : Pic des Brumes', price: 450,
        hint: 'Tout au nord-ouest, au pied des montagnes enneigées.',
        x: 115, y: 85, r: 42,
        rewardText: '+1000 Gils, Plumage Vert Montagne & Couronne Antique !',
        apply: (s) => { s.gils += 1000; if (!s.unlockedPlumages.includes('green')) s.unlockedPlumages.push('green'); s.relics.royal_crown++; }
    },
    {
        id: 'cg_sky', name: 'Chocographe : Sanctuaire Céleste', price: 750,
        hint: 'Sur la presqu’île isolée à l’extrême nord-est.',
        x: 555, y: 75, r: 42,
        rewardText: 'AÉRO-TRAÎNEAU débloqué + Plumage Or Royal + 1200 Gils !',
        apply: (s) => { s.gils += 1200; if (!s.unlockedCarts.includes('aero')) s.unlockedCarts.push('aero'); if (!s.unlockedPlumages.includes('gold')) s.unlockedPlumages.push('gold'); }
    }
];

const WORLD_NODES = [
    { id: 'stable',   name: 'Ranch & Forge',          x: 185, y: 225, screen: 'stable',   color: '#4ade80' },
    { id: 'forest',   name: 'Forêt Sacrée (Creuse !)',x: 320, y: 120, screen: 'dig',      color: '#10b981' },
    { id: 'market',   name: 'Hameau du Négoce',       x: 325, y: 300, screen: 'market',   color: '#f59e0b' },
    { id: 'coliseum', name: 'Colisée Gold Saucer',    x: 475, y: 180, screen: 'race_gp',  color: '#ef4444' },
    { id: 'valley',   name: 'Vallée des Ballons',     x: 130, y: 330, screen: 'race_bal', color: '#38bdf8' },
    { id: 'ruins',    name: 'Ruines (Donjon)',        x: 480, y: 315, screen: 'dungeon',  color: '#c084fc' },
    { id: 'party',    name: 'Palais Party-Game',      x: 320, y: 215, screen: 'party',    color: '#fde047' }
];

const PARTY_ITEMS = {
    double_dice: { id: 'double_dice', name: 'Dé Double',     price: 8,  icon: '🎲🎲', desc: 'Lance 2 dés (2 à 12 cases).' },
    loaded_dice: { id: 'loaded_dice', name: 'Dé Pipé (6)',   price: 10, icon: '🎯',   desc: 'Garantit un déplacement exact de 6 cases.' },
    turbo_green: { id: 'turbo_green', name: 'Légume Turbo',  price: 7,  icon: '🥕',   desc: 'Ajoute +3 cases à votre lancer.' },
    mud_trap:    { id: 'mud_trap',    name: 'Piège à Boue',  price: 9,  icon: '💩',   desc: 'Pose de la boue sur votre case (-5 Gils aux rivaux).' }
};

/* What the three levels of the Pause menu change. "normal" is the balance of the original game. */
const DIFF = {
    facile: { dngHp: 0.7, dngAtk: 0.7, dngEnemies: 3, trap: 0.6, digTime: 75, digDepth: 0.8, speed: 0.88, boost: 0.012, peck: 0.8, walk: 0.8, birds: 7, trophyNet: 5, dodge: false, wander: true },
    normal: { dngHp: 1, dngAtk: 1, dngEnemies: 4, trap: 1, digTime: 60, digDepth: 1, speed: 1, boost: 0.03, peck: 0.55, walk: 1, birds: 11, trophyNet: 5, dodge: false, wander: false },
    difficile: { dngHp: 1.3, dngAtk: 1.3, dngEnemies: 6, trap: 1.4, digTime: 50, digDepth: 1.2, speed: 1.09, boost: 0.07, peck: 0.4, walk: 1.15, birds: 16, trophyNet: 2, dodge: true, wander: false }
};
