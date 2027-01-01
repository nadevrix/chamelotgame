// The games on the shelf and the textures on the wall.
export const PIECES = ['head', 'hair', 'shirt', 'trousers', 'shoes', 'hat', 'extra']

/** Prices are in USDC. `once` means it stays yours; the rest can be bought again. */
export const GAMES = [
  {
    id: 'rooftops', name: 'Rooftops', engine: 'three.js', url: '/games/rooftops/',
    about: { en: 'Run and jump from roof to roof.', es: 'Corre y salta de techo en techo.' },
    items: {
      boots: { price: 0.5, once: true, name: { en: 'Air boots', es: 'Botas de aire' }, does: { en: 'Lets you jump twice.', es: 'Te deja saltar dos veces.' } },
      headstart: { price: 0.1, name: { en: '250 m head start', es: 'Ventaja de 250 m' } },
    },
  },
  {
    id: 'dig', name: 'Dig', engine: 'Phaser', url: '/games/dig/',
    about: { en: 'Dig as deep as you can before your air runs out.', es: 'Cava lo más hondo que puedas antes de quedarte sin aire.' },
    items: {
      pickaxe: { price: 0.3, once: true, name: { en: 'Steel pickaxe', es: 'Pico de acero' }, does: { en: 'Digs twice as fast.', es: 'Cava el doble de rápido.' } },
      air: { price: 0.1, name: { en: 'Spare air tank', es: 'Tanque de aire extra' } },
    },
  },
  {
    id: 'roll', name: 'Roll', engine: 'Babylon.js', url: '/games/roll/',
    about: { en: 'Roll along the track and avoid the gaps.', es: 'Rueda por la pista y evita los huecos.' },
    items: {
      patch: { price: 0.4, once: true, name: { en: 'Patch kit', es: 'Kit de parches' }, does: { en: 'Saves you from one fall.', es: 'Te salva de una caída.' } },
      far: { price: 0.1, name: { en: '300 m head start', es: 'Ventaja de 300 m' } },
    },
  },
  {
    id: 'hats', name: 'Hats', engine: 'KAPLAY', url: '/games/hats/',
    about: { en: 'Catch the hats and keep the tower standing.', es: 'Atrapa los sombreros y mantén la torre en pie.' },
    items: {
      glue: { price: 0.3, once: true, name: { en: 'Hat glue', es: 'Pegamento para sombreros' }, does: { en: 'The tower leans less.', es: 'La torre se inclina menos.' } },
      pile: { price: 0.1, name: { en: 'Pile of 10 hats', es: 'Torre de 10 sombreros' } },
    },
  },
  {
    id: 'monday', name: 'Monday', engine: { en: 'No engine', es: 'Sin motor' }, url: '/games/monday/',
    about: { en: 'Dodge the memos until the workday ends.', es: 'Esquiva los avisos hasta que termine la jornada.' },
    items: {
      umbrella: { price: 0.3, once: true, name: { en: 'Umbrella', es: 'Paraguas' }, does: { en: 'Blocks one memo a day.', es: 'Detiene un aviso por día.' } },
      late: { price: 0.1, name: { en: 'Arrive late', es: 'Llegar tarde' } },
    },
  },
]

const texture = (id, en, es) => ({ id, name: { en, es }, url: `/textures/${id}.webp` })

const FACES = [
  texture('face-sly', 'Sly smile', 'Sonrisa pícara'),
  texture('face-tired', 'Tired', 'Cara de sueño'),
  texture('face-freckles', 'Freckles', 'Pecas'),
  texture('face-moustache', 'Moustache', 'Bigote'),
  texture('face-alien', 'Three eyes', 'Tres ojos'),
  texture('face-robot', 'Robot', 'Robot'),
  texture('face-angry', 'Angry', 'Enojo'),
  texture('face-hearts', 'Heart glasses', 'Lentes de corazón'),
]
const HAIR = [
  texture('hair-curls', 'Black curls', 'Rizos negros'),
  texture('hair-waves', 'Copper waves', 'Ondas de cobre'),
  texture('hair-platinum', 'Platinum', 'Platino'),
  texture('hair-teal', 'Teal dye', 'Tinte turquesa'),
  texture('hair-braids', 'Silver braids', 'Trenzas plateadas'),
  texture('hair-locks', 'Locks', 'Rastas'),
  texture('hair-buzz', 'Leopard buzz cut', 'Rapado de leopardo'),
  texture('hair-ringlets', 'Pink ringlets', 'Bucles rosados'),
]
const CLOTH = [
  texture('tartan', 'Tartan', 'Tela escocesa'),
  texture('denim', 'Denim', 'Jean'),
  texture('leopard', 'Leopard', 'Leopardo'),
  texture('raincoat', 'Raincoat', 'Impermeable'),
  texture('knit', 'Green knit', 'Tejido verde'),
  texture('studs', 'Studs', 'Tachas'),
  texture('pizza', 'Pepperoni', 'Pepperoni'),
  texture('hibiscus', 'Hibiscus', 'Hibisco'),
  texture('lava', 'Lava', 'Lava'),
  texture('bubblewrap', 'Bubble wrap', 'Plástico de burbujas'),
  texture('corduroy', 'Corduroy', 'Pana'),
  texture('camo', 'Camouflage', 'Camuflaje'),
  texture('watermelon', 'Watermelon', 'Sandía'),
  texture('circuit', 'Circuit board', 'Circuito'),
  texture('sequins', 'Pink sequins', 'Lentejuelas'),
  texture('foil', 'Kitchen foil', 'Papel aluminio'),
]
/** Textures the arcade sells, each for one piece. The small picture is the exact one listed in the contract. */
const premium = (id, piece, price, en, es) => ({ ...texture(id, en, es), piece, price, url: `/textures/premium/${id}.webp`, small: `/textures/premium/${id}-128.webp` })
export const PREMIUM = [
  premium('gold-mask', 'head', 1, 'Gold mask', 'Máscara de oro'),
  premium('fire-hair', 'hair', 0.75, 'Fire hair', 'Pelo de fuego'),
  premium('galaxy', 'shirt', 1, 'Galaxy velvet', 'Terciopelo galaxia'),
  premium('stained-glass', 'shirt', 0.75, 'Stained glass', 'Vitral'),
  premium('koi-silk', 'trousers', 0.75, 'Koi silk', 'Seda koi'),
  premium('molten-gold', 'shoes', 0.5, 'Molten gold', 'Oro líquido'),
  premium('peacock', 'hat', 0.75, 'Peacock', 'Pavo real'),
  premium('butterfly', 'extra', 0.5, 'Butterfly wing', 'Ala de mariposa'),
]
export const TEXTURES = [...FACES, ...HAIR, ...CLOTH, ...PREMIUM]

/** What hangs on the wall for a piece: what it is meant for, and what also fits. */
export function wall(piece) {
  const sold = PREMIUM.filter((texture) => texture.piece === piece)
  if (piece === 'head') return { own: FACES, also: CLOTH, sold }
  if (piece === 'hair') return { own: HAIR, also: CLOTH, sold }
  return { own: CLOTH, also: HAIR, sold }
}
