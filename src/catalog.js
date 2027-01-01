// The games on the shelf and the textures on the wall.
export const PIECES = ['head', 'hair', 'shirt', 'trousers', 'shoes', 'hat', 'extra']

/** Prices are in USDC. `once` means it stays yours; the rest can be bought again. */
export const GAMES = [
  {
    id: 'rooftops', name: 'Rooftops', engine: 'three.js', url: '/games/rooftops/',
    about: { en: 'Run across the city. Do not look down.', es: 'Corre por los techos. No mires abajo.' },
    items: {
      boots: { price: 0.5, once: true, name: { en: 'Air boots', es: 'Botas de aire' }, does: { en: 'Jump twice.', es: 'Salta dos veces.' } },
      headstart: { price: 0.1, name: { en: '250 m head start', es: 'Ventaja de 250 m' } },
    },
  },
  {
    id: 'dig', name: 'Dig', engine: 'Phaser', url: '/games/dig/',
    about: { en: 'One tank of air. How deep can you get?', es: 'Un tanque de aire. ¿Qué tan hondo llegas?' },
    items: {
      pickaxe: { price: 0.3, once: true, name: { en: 'Steel pickaxe', es: 'Pico de acero' }, does: { en: 'Digs twice as fast.', es: 'Cava el doble de rápido.' } },
      air: { price: 0.1, name: { en: 'Spare air tank', es: 'Tanque de aire extra' } },
    },
  },
  {
    id: 'roll', name: 'Roll', engine: 'Babylon.js', url: '/games/roll/',
    about: { en: 'You are the ball. Mind the holes.', es: 'Tú eres la pelota. Cuidado con los huecos.' },
    items: {
      patch: { price: 0.4, once: true, name: { en: 'Patch kit', es: 'Kit de parches' }, does: { en: 'Survive one fall.', es: 'Sobrevive a una caída.' } },
      far: { price: 0.1, name: { en: '300 m head start', es: 'Ventaja de 300 m' } },
    },
  },
  {
    id: 'hats', name: 'Hats', engine: 'KAPLAY', url: '/games/hats/',
    about: { en: 'Wear every hat at once.', es: 'Ponte todos los sombreros a la vez.' },
    items: {
      glue: { price: 0.3, once: true, name: { en: 'Hat glue', es: 'Pegamento para sombreros' }, does: { en: 'Lose fewer hats.', es: 'Pierde menos sombreros.' } },
      pile: { price: 0.1, name: { en: 'Pile of 10 hats', es: 'Torre de 10 sombreros' } },
    },
  },
  {
    id: 'monday', name: 'Monday', engine: { en: 'No engine', es: 'Sin motor' }, url: '/games/monday/',
    about: { en: 'Survive it until five o’clock.', es: 'Sobrevívelo hasta las cinco.' },
    items: {
      umbrella: { price: 0.3, once: true, name: { en: 'Umbrella', es: 'Paraguas' }, does: { en: 'Blocks the first memo.', es: 'Para el primer aviso.' } },
      late: { price: 0.1, name: { en: 'Arrive late', es: 'Llegar tarde' } },
    },
  },
]

const texture = (id, en, es) => ({ id, name: { en, es }, url: `/textures/${id}.webp` })

const FACES = [
  texture('face-sly', 'Up to something', 'Tramando algo'),
  texture('face-tired', 'Three hours of sleep', 'Tres horas de sueño'),
  texture('face-freckles', 'Freckles', 'Pecas'),
  texture('face-moustache', 'The moustache', 'El bigote'),
  texture('face-alien', 'Third eye', 'Tercer ojo'),
  texture('face-robot', 'Tin face', 'Cara de lata'),
  texture('face-angry', 'Lost the match', 'Perdió la partida'),
  texture('face-hearts', 'On holiday', 'De vacaciones'),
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
export const TEXTURES = [...FACES, ...HAIR, ...CLOTH]

/** What hangs on the wall for a piece: what it is meant for, and what also fits. */
export function wall(piece) {
  if (piece === 'head') return { own: FACES, also: CLOTH }
  if (piece === 'hair') return { own: HAIR, also: CLOTH }
  return { own: CLOTH, also: HAIR }
}
