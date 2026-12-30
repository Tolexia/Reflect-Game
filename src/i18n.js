const en = {
  title: 'Reflection',
  board: 'Light table. Move to aim the beam. Arrow keys left and right turn it, up and down slide the lamp.',
  sheets: 'All sheets',
  hint: 'Hint',
  soundOn: 'Turn sound on',
  soundOff: 'Turn sound off',
  close: 'Close',
  next: 'Next sheet',
  see: 'See your prints',
  sheet: 'Sheet',
  done: 'Exposed',
  allDone: 'Eight sheets, eight prints. All drawn by your light.',
  wall: 'Your prints',
  wallText: 'Each solved sheet keeps the path your light took.',
  credits: 'Source and credits',
  noWebgl: 'This game needs WebGL 2, which this browser does not provide.',
  names: ['First light', 'Zigzag', 'The rail', 'Corridor', 'The way back', 'Stained', 'Last glass', 'Full spectrum'],
  tips: {
    mirror: 'Aim the light. Bounce it into the crystal.',
    zigzag: 'One beam, every crystal at once.',
    rail: 'Slide the lamp along its rail to find another angle.',
    corridor: 'Follow the mirrors backwards.',
    back: 'Light can cross its own path. Not every mirror is useful.',
    tint: 'Coloured glass tints the beam. A square needs amber light.',
    order: 'The last glass decides the colour.',
    finale: 'Everything you know, in one stroke.'
  }
}

const fr = {
  title: 'Reflection',
  board: 'Table lumineuse. Bougez pour orienter le rayon. Flèches gauche et droite : tourner. Haut et bas : déplacer la lampe.',
  sheets: 'Toutes les feuilles',
  hint: 'Indice',
  soundOn: 'Activer le son',
  soundOff: 'Couper le son',
  close: 'Fermer',
  next: 'Feuille suivante',
  see: 'Voir vos tirages',
  sheet: 'Feuille',
  done: 'Exposée',
  allDone: 'Huit feuilles, huit tirages, tous dessinés par votre lumière.',
  wall: 'Vos tirages',
  wallText: 'Chaque feuille résolue garde le chemin de votre lumière.',
  credits: 'Code et crédits',
  noWebgl: 'Ce jeu a besoin de WebGL 2, que ce navigateur ne propose pas.',
  names: ['Première lumière', 'Zigzag', 'Le rail', 'Corridor', 'Le retour', 'Verre teinté', 'Dernier verre', 'Tout le spectre'],
  tips: {
    mirror: 'Orientez la lumière. Un rebond, et le cristal s’allume.',
    zigzag: 'Un seul rayon, tous les cristaux à la fois.',
    rail: 'Glissez la lampe sur son rail pour trouver un autre angle.',
    corridor: 'Remontez les miroirs à l’envers.',
    back: 'La lumière peut croiser son chemin. Tous les miroirs ne servent pas.',
    tint: 'Un verre coloré teinte le rayon. Un carré veut une lumière ambrée.',
    order: 'Le dernier verre traversé décide de la couleur.',
    finale: 'Tout ce que vous savez, en un seul trait.'
  }
}

export const lang = (globalThis.navigator?.language || 'en').toLowerCase().startsWith('fr') ? 'fr' : 'en'
export const t = lang === 'fr' ? fr : en
