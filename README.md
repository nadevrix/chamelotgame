![ChamelotGame: dress once, play everything](docs/cover.webp)

# ChamelotGame

**Dress once. Play everything.** An arcade of free web games where you are the same person, in the same clothes, in every one of them, no matter what each game was built with.

**[Play it](https://chamelotgame.pages.dev)** · **[Watch the trailer](https://youtu.be/cBE2bUCnfm4)** · **[The contract on Stellar](https://stellar.expert/explorer/testnet/contract/CB7AZIX55KHNHAWGRXKLWB2YUAQAV47AUBLKACZL4PD5FEQ5WA7EK7ST)** · **[Make a game for it](https://chamelotgame.pages.dev/#/create)**

![The same person in five games: 3D, pixel art, a ball, paper and typed letters](docs/same-you.webp)

## What it does

- **Players** pick a texture for each of seven pieces (head, hair, shirt, trousers, shoes, hat, extra), use a photo, or paint their own. The wardrobe shows them inside any real game they choose.
- **Games** ask the arcade what the player is wearing and draw it their own way. One wraps the pictures around a 3D body, one turns them into pixels, one stitches them into a ball, one cuts them out of paper, and one types them.
- **Creators** upload a ZIP, decide the price of the upgrades inside their game, and are paid in USDC at the moment of each sale. Every game has to be free to finish.
- **The arcade** earns in two ways: 5% of every upgrade, and its own premium textures. Players can try a premium texture on, inside the real games, before paying for it.

## Who it is for

People who play short web games and want to look like themselves, without learning anything about crypto. And people who make those games and today can only earn from ads: here they sell a pickaxe for 30 cents and keep 95% of it.

## Try it in two minutes

1. Open [chamelotgame.pages.dev](https://chamelotgame.pages.dev) and go to **Wardrobe**. Change something and watch the game below it change too.
2. Open **Dig**. Next to you there is a steel pickaxe on a pedestal, at 0.30 USDC. Touch it.
3. Connect a wallet: Freighter, LOBSTR, xBull or Albedo. If you have none, choose **Try with a test wallet**, which opens by itself with 5 test USDC, or **Create a wallet here**, which is approved with the lock of your device (PIN, face or fingerprint) and has no seed phrase.
4. Pay. The window links to the payment on Stellar: 0.285 went to the creator and 0.015 to the arcade, in the same transaction.

## How to run it

Node 22.12 or newer. One command, and there is nothing to configure:

```
npm install && npm start
```

Open http://localhost:5200. It uses the same contract on the Stellar test network as the live site.

| Command | What it does |
|---|---|
| `npm test` | Tests for the store, the uploads and the rules every game must follow |
| `npm run contract:test` | The contract's tests (Rust) |
| `tools/deploy.sh <site>` | Puts your own copy of the contract on the test network and stocks it (Stellar CLI 30) |
| `tools/textures.sh` | Puts the premium textures up for sale |
| `tools/review.sh <game>` | Approves a game that someone sent in |

## What runs on Stellar

Everything about money, ownership and clothes is in one Soroban contract, [`contract/src/lib.rs`](contract/src/lib.rs). There is no database of users, balances or purchases anywhere else.

| | On the test network |
|---|---|
| Contract | [`CB7AZIX55KHNHAWGRXKLWB2YUAQAV47AUBLKACZL4PD5FEQ5WA7EK7ST`](https://stellar.expert/explorer/testnet/contract/CB7AZIX55KHNHAWGRXKLWB2YUAQAV47AUBLKACZL4PD5FEQ5WA7EK7ST) |
| Money | Circle's own test USDC, `USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5` |
| An account opened with a passkey | [`CCUUSRWY…`](https://stellar.expert/explorer/testnet/contract/CCUUSRWYIHGMW4KUXXEOYVCC7WTG473WNJGAYIYJVTFHML435KXNGQUB) |
| That account buying the pickaxe inside Dig | [`f6c00dd0…`](https://stellar.expert/explorer/testnet/tx/f6c00dd0e3cdbbe0b84a6c3e77254731f6758c4ad90d069c4ffac974e15a4f64) |
| An outfit being saved | [`74dc5b4f…`](https://stellar.expert/explorer/testnet/tx/74dc5b4f3b3cc5820a86d7233b3577c9cf2c91f437f6b679e95d124d7c5f6b20) |
| Buying a premium texture | [`c810cecf…`](https://stellar.expert/explorer/testnet/tx/c810cecf09032bccb40d6287e42b9f533b1a0690bb006a641da4e2a4a8469203) |
| A game sent in from a ZIP | [`59052b18…`](https://stellar.expert/explorer/testnet/tx/59052b18a6542d1f2bc21416aac9c7fe66582e0d97ab944973d8d7794ee14452) |

- `buy` pays the creator and the arcade in the same step. The contract never holds anyone's money, so there is nothing to withdraw and nothing to lose.
- `skin_of` returns what an address is wearing as pictures, not links. Any game or website can read it without asking us, and it still works if this website disappears.
- `add_game` is open to anyone. A game appears in the store only after `review_game`, once someone has seen that it dresses the player and is free to finish. Uploaded games live at an address made from their own files, so a game cannot change after its review.
- **Three ways in.** Freighter, LOBSTR, xBull and Albedo connect through Stellar Wallets Kit. People without a wallet can create one on the page: a passkey opens a smart account (OpenZeppelin's contract, through [Smart Account Kit](https://github.com/stellar/smart-account-kit)) whose key never leaves the device. And there is a plain test wallet, for trying the site.
- Test USDC is not invented here: it is bought with Friendbot's XLM on Stellar's own exchange.

## Make a game for it

```html
<script src="https://chamelotgame.pages.dev/square.js"></script>
<script type="module">
  const square = await Square.ready()

  square.onSkin(() => {                          // now, and whenever they change clothes
    hero.body.texture = square.piece('shirt')    // a 128 x 128 canvas
    hero.legs.color = square.color('trousers')   // or just its colour
    hero.hat.visible = square.has('hat')
  })

  // You decide what you sell and the price. The arcade reads this when you upload the game.
  square.sells({ 'Golden pickaxe': 2, 'Air tank': { price: 0.1, once: false } })
  sign.text = square.price('Golden pickaxe')     // '2.00 USDC'
  if (await square.buy('Golden pickaxe')) digTwiceAsFast()
</script>
```

Why flat squares and not a 3D model? A 3D avatar only fits 3D games. A square picture can be a texture, a sprite, a colour or a letter, so a text game can dress you too.

[`public/square.js`](public/square.js) is the whole SDK: one file, no dependencies, any engine. [`examples/starter`](examples/starter/index.html) is a complete small game in one file: zip it and drop it in [For creators](https://chamelotgame.pages.dev/#/create). Opened on its own, outside the arcade, any game still works with sample clothes.

**Games are not trusted.** Each one runs in a frame with no origin of its own. It cannot read the page, its storage or a wallet. All it can do is ask, and only the arcade's own window can take a payment.

## What is not done, and what is not real

- It runs on the Stellar **test network**. The money is test money.
- The fees of passkey accounts are paid by a throwaway test account that lives in the browser and is filled by Friendbot. It cannot touch the player's money. On the real network that job belongs to a relayer, and we have not built one.
- The test wallet keeps its key in the browser's storage. Fine for play money only.
- Smart Account Kit has not been audited, and neither has our contract.
- The site was tested in Chromium and Firefox. Passkeys were tested with a simulated fingerprint reader in Chromium only. Paying with a real Freighter, LOBSTR, xBull or Albedo wallet has not been tested yet.
- The five games were made by us, and so was "Starter: catch the coins": it is the example game, sent in through the upload page to prove that the path works. No outside creator has used it yet.
- Premium textures are sold only by the arcade. The contract lets anyone list one (`list_texture`), but whoever lists a picture first owns it, so before opening that door it needs a way to prove who made it. The contract refuses to save a premium texture that was not bought; a changed copy of the picture counts as the player's own.
- Reviewing a game is done by a person with a command. There are no refunds and no ratings.
- Being over 18 is asked, not verified.

## How it is built

| Folder | What is inside |
|---|---|
| `contract/` | The Soroban contract and its tests |
| `public/square.js` | The SDK that games use |
| `src/` | The store, the wardrobe and the talk with Stellar. Plain JavaScript, no framework |
| `games/` | Rooftops (three.js), Dig (Phaser), Roll (Babylon.js), Hats (KAPLAY) and Monday (no engine) |
| `functions/` | Two small Cloudflare functions that receive and serve uploaded games |
| `kit/` | A three.js person that wears the seven pictures, free to copy |

Built on 1 January 2027. The code was written with Claude Code. Pictures were generated with Codex, and none of them shows a real person. Fonts: Shrikhand and Onest, both under the Open Font License. Code is under the [MIT License](LICENSE).
