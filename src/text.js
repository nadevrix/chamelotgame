// Every word on the site, in English and Spanish.
const WORDS = {
  en: {
    play: 'Games', dress: 'Wardrobe', create: 'For creators', enter: 'Sign in',
    title: ['Dress once.', 'Play everything.'],
    lead: 'Free web games where you always look like you.',
    dressUp: 'Dress up',
   
    playGame: 'Play',
    same: 'This is one person', sameLead: 'Same clothes, five games, five different engines.',
    sell: 'Make a game for us',
   
    foot: 'He has never caught it. He has all night.',
    wardrobe: 'Your wardrobe', wardrobeLead: 'Pick a piece, then hang something on it. Every texture is free.',
    mirror: 'You', drag: 'Drag to turn', inGame: 'This is you in', live: 'The real game, running now',
    pieces: { head: 'Head', hair: 'Hair', shirt: 'Shirt', trousers: 'Trousers', shoes: 'Shoes', hat: 'Hat', extra: 'Extra' },
    none: 'Nothing', start: 'Plain', upload: 'Use a photo', paint: 'Paint it', surprise: 'Surprise me', reset: 'Start over',
    paintTitle: 'Paint your', size: 'Brush', wearIt: 'Wear it', clear: 'Clear', cancel: 'Cancel',
    back: 'All games', change: 'Change clothes', full: 'Full screen',
    ageTitle: 'Are you 18 or older?', ageLead: 'The games are silly, but the money in them is meant to be real one day. So this place is for adults.', ageYes: 'Yes, let me in', ageNo: 'No', ageOut: 'Come back when you are 18. The chameleon will wait.',
    buyYes: 'Pay', buying: 'Paying…', buyFree: 'You can keep playing without it.', buyOnce: 'Pay once and it stays yours.', buyAgain: 'Good for one run.', creator: 'To the creator', arcade: 'To the arcade',
    theirs: 'From other creators',
    skip: 'Skip ahead', skipLead: 'Every game is free to finish. These only get you there faster, and 95% goes to whoever made the game.', yours: 'Yours',
    contract: 'The contract on Stellar', paid: 'Paid.', proof: 'See it on Stellar', goOn: 'Keep playing',
    enterTitle: 'Come in', enterLead: 'You can play without an account. You need one to buy things and to keep your clothes.', enterToBuy: 'To buy something you need an account. It takes one tap.',
    finger: 'Use my fingerprint', fingerLead: 'Or your face, or your PIN. No password, no seed phrase, no fees. It starts with 5 test USDC.', again: 'I have been here before', guest: 'This device has no fingerprint', wallet: 'Use my wallet', walletLead: 'Freighter, LOBSTR, xBull or Albedo, on the test network.',
    making: 'Opening your account and getting test USDC. This takes about ten seconds…', askWallet: 'Check your wallet…', notHere: 'not installed', later: 'Just let me play', close: 'Close', done: 'Done.',
    account: 'Your account', is: { passkey: 'Opened with your fingerprint:', guest: 'Test account in this browser:', wallet: 'Your wallet:' }, bought: 'What you bought', nothing: 'Nothing yet.', topUp: 'Get test USDC', signOut: 'Sign out',
    keep: 'Save to my account', keeping: 'Saving your clothes on Stellar…', kept: 'Saved. Any game can read it now.', others: 'These fit too',
    broken: 'That did not work. Nothing was charged.', loading: 'Loading…',
    testMoney: 'Test money. It has no value.',
  },
  es: {
    play: 'Juegos', dress: 'Ropero', create: 'Para creadores', enter: 'Entrar',
    title: ['Vístete una vez.', 'Juega a todo.'],
    lead: 'Juegos web gratis donde siempre te ves como tú.',
    dressUp: 'Vestirme',
   
    playGame: 'Jugar',
    same: 'Esta es una sola persona', sameLead: 'La misma ropa, cinco juegos, cinco motores distintos.',
    sell: 'Haz un juego para aquí',
   
    foot: 'Nunca la ha atrapado. Tiene toda la noche.',
    wardrobe: 'Tu ropero', wardrobeLead: 'Elige una prenda y cuélgale algo. Todas las texturas son gratis.',
    mirror: 'Tú', drag: 'Arrastra para girar', inGame: 'Así te ves en', live: 'El juego real, funcionando ahora',
    pieces: { head: 'Cabeza', hair: 'Pelo', shirt: 'Polera', trousers: 'Pantalón', shoes: 'Zapatos', hat: 'Sombrero', extra: 'Extra' },
    none: 'Nada', start: 'Básico', upload: 'Usar una foto', paint: 'Pintarlo', surprise: 'Sorpréndeme', reset: 'Empezar de nuevo',
    paintTitle: 'Pinta tu', size: 'Pincel', wearIt: 'Ponérmelo', clear: 'Borrar', cancel: 'Cancelar',
    back: 'Todos los juegos', change: 'Cambiar de ropa', full: 'Pantalla completa',
    ageTitle: '¿Tienes 18 años o más?', ageLead: 'Los juegos son una broma, pero la plata que se usa en ellos quiere ser real algún día. Por eso este lugar es para adultos.', ageYes: 'Sí, déjame entrar', ageNo: 'No', ageOut: 'Vuelve cuando tengas 18. El camaleón te espera.',
    buyYes: 'Pagar', buying: 'Pagando…', buyFree: 'Puedes seguir jugando sin esto.', buyOnce: 'Se paga una vez y queda tuyo.', buyAgain: 'Sirve para una partida.', creator: 'Para el creador', arcade: 'Para la tienda',
    theirs: 'De otros creadores',
    skip: 'Adelanta', skipLead: 'Todos los juegos se terminan gratis. Esto solo te lleva más rápido, y el 95 % es para quien hizo el juego.', yours: 'Tuyo',
    contract: 'El contrato en Stellar', paid: 'Pagado.', proof: 'Verlo en Stellar', goOn: 'Seguir jugando',
    enterTitle: 'Pasa', enterLead: 'Puedes jugar sin cuenta. La necesitas para comprar y para guardar tu ropa.', enterToBuy: 'Para comprar necesitas una cuenta. Es un solo toque.',
    finger: 'Entrar con mi huella', fingerLead: 'O tu cara, o tu PIN. Sin contraseña, sin frase secreta y sin comisiones. Empieza con 5 USDC de prueba.', again: 'Ya estuve aquí', guest: 'Este equipo no tiene huella', wallet: 'Usar mi billetera', walletLead: 'Freighter, LOBSTR, xBull o Albedo, en la red de prueba.',
    making: 'Abriendo tu cuenta y consiguiendo USDC de prueba. Tarda unos diez segundos…', askWallet: 'Mira tu billetera…', notHere: 'no instalada', later: 'Solo quiero jugar', close: 'Cerrar', done: 'Listo.',
    account: 'Tu cuenta', is: { passkey: 'Abierta con tu huella:', guest: 'Cuenta de prueba en este navegador:', wallet: 'Tu billetera:' }, bought: 'Lo que compraste', nothing: 'Todavía nada.', topUp: 'Conseguir USDC de prueba', signOut: 'Salir',
    keep: 'Guardar en mi cuenta', keeping: 'Guardando tu ropa en Stellar…', kept: 'Guardada. Ya la puede leer cualquier juego.', others: 'Estas también quedan',
    broken: 'No funcionó. No se cobró nada.', loading: 'Cargando…',
    testMoney: 'Dinero de prueba. No tiene valor.',
  },
}

export const lang = () => localStorage.getItem('lang') === 'es' ? 'es' : 'en'
export const t = () => WORDS[lang()]
/** Picks the right language out of { en, es }. Plain strings pass through. */
export const say = (words) => (typeof words === 'string' ? words : words[lang()])

export function setLang(next) {
  localStorage.setItem('lang', next)
  document.documentElement.lang = next
  dispatchEvent(new Event('lang'))
}
