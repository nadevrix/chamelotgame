// Every word on the site, in English and Spanish.
const WORDS = {
  en: {
    play: 'Games', dress: 'Wardrobe', create: 'For creators', enter: 'Connect wallet',
    title: ['Dress once.', 'Play everything.'],
    lead: 'Choose your character’s clothes one time and wear them in every game. All the games are free.',
    dressUp: 'Choose my clothes',
    playGame: 'Play',
    same: 'The same character in every game', sameLead: 'Each game draws it in its own style. Pick an outfit and watch it change in all five.',
    sell: 'For creators',
    playNow: 'Play now', publish: 'Publish your game', publishLead: 'Upload it as a ZIP file and set the price of your upgrades. Players pay in USDC, and 95% of every sale goes straight to your account.', publishGo: 'Publish a game', yourGame: 'Your game here',
    foot: 'ChamelotGame runs on the Stellar test network. The money is test money and has no value.', code: 'Source code', looks: ['Tartan', 'Hibiscus', 'Circuit', 'Leather'], try: 'Outfits',
    wardrobe: 'Your wardrobe', wardrobeLead: 'Choose a part of the body, then the texture you want on it.',
    inGame: 'This is you in', findGame: 'Search for a game', opening: 'Opening', noGame: 'No game has that name.', lastGame: 'Previous game', nextGame: 'Next game',
    pieces: { head: 'Head', hair: 'Hair', shirt: 'Shirt', trousers: 'Trousers', shoes: 'Shoes', hat: 'Hat', extra: 'Extra' },
    none: 'None', start: 'Basic', upload: 'Use my photo', paint: 'Draw my own', surprise: 'Random outfit', reset: 'Reset',
    paintTitle: 'Draw your', size: 'Brush', wearIt: 'Wear it', clear: 'Clear', cancel: 'Cancel',
    back: 'All games', change: 'Change clothes', full: 'Full screen',
    ageTitle: 'This site is for adults', ageLead: 'The games sell items for USDC, a digital dollar. Today it is test money with no value. You must be 18 or older to enter.', ageYes: 'I am 18 or older', ageNo: 'I am under 18', ageOut: 'You need to be 18 or older to use this site.',
    buyYes: 'Pay', buying: 'Paying…', buyFree: 'The game can be finished without it.', buyOnce: 'You pay once and keep it forever.', buyAgain: 'It lasts for one game.', creator: 'The creator receives', arcade: 'ChamelotGame receives',
    theirs: 'Games from other creators',
    skip: 'Optional upgrades', skipLead: 'Every game can be finished for free. An upgrade only saves you time, and 95% of its price goes to the creator of the game.', yours: 'You own it',
    contract: 'Contract on Stellar', paid: 'Paid.', proof: 'See it on Stellar', goOn: 'Keep playing',
    enterTitle: 'Connect your wallet', enterLead: 'You can play without a wallet. You need one to buy upgrades and to save your clothes.', enterToBuy: 'Connect a wallet to buy this upgrade.',
    finger: 'Create a wallet here', fingerLead: 'Nothing to install. You approve each payment with the lock of your device: PIN, face or fingerprint.', again: 'I already created one here', guest: 'Try with a test wallet', guestLead: 'It opens by itself in this browser, with 5 test USDC.', noWallet: 'I do not have a wallet', noWallets: 'The wallets could not be loaded. Reload the page to try again.', install: 'Install', connect: 'Connect', kind: 'Wallet', address: 'Address', balance: 'Balance', copy: 'Copy', copied: 'Copied', from: 'Paid from', adding: 'Adding test USDC…',
    making: 'Creating your wallet and adding test USDC. It takes up to twenty seconds…', askWallet: 'Confirm in your wallet…', notHere: 'not installed', later: 'Continue without a wallet', close: 'Close', done: 'Done.',
    account: 'My wallet', is: { passkey: 'Created here', guest: 'Test wallet' }, bought: 'Your purchases', nothing: 'You have not bought anything yet.', topUp: 'Get test USDC', signOut: 'Disconnect',
    keep: 'Save to my wallet', keeping: 'Saving your clothes on Stellar…', kept: 'Saved. Every game can read it now.', free: 'Free textures', premium: 'Premium textures', premiumLead: 'Try them on for free. Buy one and wear it in every game.', tryingOn: 'You are trying on', takeOff: 'Take it off', buyFor: 'Buy for', enterForTexture: 'Connect a wallet to buy this texture.', everyGame: 'You can wear it in every game.',
    broken: 'Something went wrong. You were not charged.', loading: 'Loading…',
    testMoney: 'Test money, with no value.',
  },
  es: {
    play: 'Juegos', dress: 'Ropero', create: 'Para creadores', enter: 'Conectar billetera',
    title: ['Vístete una vez.', 'Juega a todo.'],
    lead: 'Elige la ropa de tu personaje una sola vez y úsala en todos los juegos. Todos son gratis.',
    dressUp: 'Elegir mi ropa',
    playGame: 'Jugar',
    same: 'El mismo personaje en todos los juegos', sameLead: 'Cada juego lo dibuja con su propio estilo. Elige un conjunto y mira cómo cambia en los cinco.',
    sell: 'Para creadores',
    playNow: 'Jugar ahora', publish: 'Publica tu juego', publishLead: 'Súbelo en un archivo ZIP y pon el precio de tus mejoras. Los jugadores pagan en USDC y el 95 % de cada venta va directo a tu cuenta.', publishGo: 'Publicar un juego', yourGame: 'Aquí va tu juego',
    foot: 'ChamelotGame funciona en la red de prueba de Stellar. El dinero es de prueba y no tiene valor.', code: 'Código fuente', looks: ['Escocés', 'Hibisco', 'Circuito', 'Cuero'], try: 'Conjuntos',
    wardrobe: 'Tu ropero', wardrobeLead: 'Elige una parte del cuerpo y luego la textura que quieres ponerle.',
    inGame: 'Así te ves en', findGame: 'Busca un juego', opening: 'Abriendo', noGame: 'No hay un juego con ese nombre.', lastGame: 'Juego anterior', nextGame: 'Juego siguiente',
    pieces: { head: 'Cabeza', hair: 'Pelo', shirt: 'Polera', trousers: 'Pantalón', shoes: 'Zapatos', hat: 'Sombrero', extra: 'Extra' },
    none: 'Ninguno', start: 'Básico', upload: 'Usar mi foto', paint: 'Dibujar la mía', surprise: 'Ropa al azar', reset: 'Restablecer',
    paintTitle: 'Dibuja tu', size: 'Pincel', wearIt: 'Ponérmelo', clear: 'Borrar', cancel: 'Cancelar',
    back: 'Todos los juegos', change: 'Cambiar de ropa', full: 'Pantalla completa',
    ageTitle: 'Este sitio es para adultos', ageLead: 'Los juegos venden mejoras en USDC, un dólar digital. Por ahora es dinero de prueba, sin valor. Debes tener 18 años o más para entrar.', ageYes: 'Tengo 18 años o más', ageNo: 'Soy menor de 18', ageOut: 'Necesitas tener 18 años o más para usar este sitio.',
    buyYes: 'Pagar', buying: 'Pagando…', buyFree: 'El juego se puede terminar sin esto.', buyOnce: 'Lo pagas una vez y es tuyo para siempre.', buyAgain: 'Dura una partida.', creator: 'El creador recibe', arcade: 'ChamelotGame recibe',
    theirs: 'Juegos de otros creadores',
    skip: 'Mejoras opcionales', skipLead: 'Todos los juegos se pueden terminar gratis. Una mejora solo te ahorra tiempo, y el 95 % de su precio es para el creador del juego.', yours: 'Ya es tuyo',
    contract: 'Contrato en Stellar', paid: 'Pagado.', proof: 'Verlo en Stellar', goOn: 'Seguir jugando',
    enterTitle: 'Conecta tu billetera', enterLead: 'Puedes jugar sin billetera. La necesitas para comprar mejoras y para guardar tu ropa.', enterToBuy: 'Conecta una billetera para comprar esta mejora.',
    finger: 'Crear una billetera aquí', fingerLead: 'Sin instalar nada. Apruebas cada pago con el bloqueo de tu equipo: PIN, cara o huella.', again: 'Ya creé una aquí', guest: 'Probar con una billetera de prueba', guestLead: 'Se abre sola en este navegador, con 5 USDC de prueba.', noWallet: 'No tengo una billetera', noWallets: 'No se pudieron cargar las billeteras. Recarga la página para intentar otra vez.', install: 'Instalar', connect: 'Conectar', kind: 'Billetera', address: 'Dirección', balance: 'Saldo', copy: 'Copiar', copied: 'Copiada', from: 'Se paga desde', adding: 'Cargando USDC de prueba…',
    making: 'Creando tu billetera y cargando USDC de prueba. Tarda hasta veinte segundos…', askWallet: 'Confirma en tu billetera…', notHere: 'no instalada', later: 'Seguir sin billetera', close: 'Cerrar', done: 'Listo.',
    account: 'Mi billetera', is: { passkey: 'Creada aquí', guest: 'De prueba' }, bought: 'Tus compras', nothing: 'Todavía no compraste nada.', topUp: 'Conseguir USDC de prueba', signOut: 'Desconectar',
    keep: 'Guardar en mi billetera', keeping: 'Guardando tu ropa en Stellar…', kept: 'Guardada. Todos los juegos ya pueden leerla.', free: 'Texturas gratis', premium: 'Texturas premium', premiumLead: 'Pruébatelas gratis. Compra una y úsala en todos los juegos.', tryingOn: 'Te estás probando', takeOff: 'Quitármela', buyFor: 'Comprar por', enterForTexture: 'Conecta una billetera para comprar esta textura.', everyGame: 'La puedes usar en todos los juegos.',
    broken: 'Algo falló. No se te cobró nada.', loading: 'Cargando…',
    testMoney: 'Dinero de prueba, sin valor.',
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
