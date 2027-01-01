#![no_std]
//! One contract for the whole arcade: the games, what players buy, and what they wear.
//!
//! - Every game is free to play. A game's owner can sell things inside it that save time.
//! - A character is seven pieces, and each piece is one flat picture that works in every game.
//! - The seller is paid in the same step as the sale. The arcade never holds anyone's money.
//! - Clothes are kept here as pictures, not as links, so any game can read what a player wears
//!   even if the arcade's own website is gone.

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, panic_with_error, token,
    Address, Bytes, BytesN, Env, Map, String, Vec,
};

const BPS: u32 = 10_000;
const MAX_FEE: u32 = 2_000;
const MAX_TEXT: u32 = 200;
/// A 128 x 128 picture takes 3 to 8 KB.
const MAX_ART: u32 = 12 * 1024;
const MIN_ART: u32 = 32;
const DAY: u32 = 17_280;
const KEEP_MIN: u32 = 30 * DAY;
const KEEP_FOR: u32 = 120 * DAY;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotFound = 1,
    NotGameOwner = 2,
    BadPrice = 3,
    BadText = 4,
    BadArt = 5,
    AlreadyOwned = 6,
    /// This exact picture is already for sale.
    AlreadyListed = 7,
    /// This exact picture is for sale and the player has not bought it.
    NotYours = 8,
}

#[contracttype]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Piece {
    Head = 0,
    Hair = 1,
    Shirt = 2,
    Trousers = 3,
    Shoes = 4,
    Hat = 5,
    Extra = 6,
}

const PIECES: [Piece; 7] = [
    Piece::Head,
    Piece::Hair,
    Piece::Shirt,
    Piece::Trousers,
    Piece::Shoes,
    Piece::Hat,
    Piece::Extra,
];

/// What an item is.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum Kind {
    /// A picture for one piece of the character. It works in every game.
    Texture(Piece),
    /// Something sold inside one game.
    InGame(u32),
}

#[contracttype]
#[derive(Clone)]
enum Key {
    Admin,
    Token,
    Fee,
    Games,
    Items,
    Game(u32),
    Item(u32),
    Art(u32),
    Print(Piece, BytesN<32>),
    Owned(Address, u32),
    Worn(Address, Piece),
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Game {
    pub owner: Address,
    pub name: String,
    pub url: String,
    /// Set by the admin once the game has been seen dressing the player.
    pub approved: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Item {
    pub seller: Address,
    pub kind: Kind,
    pub name: String,
    pub price: i128,
    /// A pickaxe is bought once; an extra life can be bought again and again.
    pub once: bool,
    pub sold: u32,
}

#[contractevent]
pub struct GameAdded {
    #[topic]
    pub game: u32,
    pub owner: Address,
}

#[contractevent]
pub struct GameReviewed {
    #[topic]
    pub game: u32,
    pub approved: bool,
}

#[contractevent]
pub struct ItemListed {
    #[topic]
    pub item: u32,
    pub kind: Kind,
    pub seller: Address,
    pub price: i128,
}

#[contractevent]
pub struct ItemSold {
    #[topic]
    pub item: u32,
    #[topic]
    pub buyer: Address,
    pub to_seller: i128,
    pub fee: i128,
}

#[contractevent]
pub struct Dressed {
    #[topic]
    pub who: Address,
}

#[contract]
pub struct Square;

#[contractimpl]
impl Square {
    pub fn __constructor(env: Env, admin: Address, token: Address, fee_bps: u32) {
        if fee_bps > MAX_FEE {
            panic_with_error!(&env, Error::BadPrice);
        }
        let store = env.storage().instance();
        store.set(&Key::Admin, &admin);
        store.set(&Key::Token, &token);
        store.set(&Key::Fee, &fee_bps);
    }

    // ---- Games ----

    /// Adds a game. It stays out of the store until the admin approves it.
    pub fn add_game(env: Env, owner: Address, name: String, url: String) -> u32 {
        owner.require_auth();
        check_text(&env, &name);
        check_text(&env, &url);
        let id = next(&env, Key::Games);
        save(
            &env,
            &Key::Game(id),
            &Game {
                owner: owner.clone(),
                name,
                url,
                approved: false,
            },
        );
        GameAdded { game: id, owner }.publish(&env);
        id
    }

    pub fn review_game(env: Env, game: u32, approved: bool) {
        admin(&env).require_auth();
        let mut found: Game = load(&env, &Key::Game(game));
        found.approved = approved;
        save(&env, &Key::Game(game), &found);
        GameReviewed { game, approved }.publish(&env);
    }

    // ---- Selling ----

    /// Puts a texture on the wall. The same picture cannot be listed twice for the same piece.
    pub fn list_texture(
        env: Env,
        seller: Address,
        piece: Piece,
        name: String,
        art: Bytes,
        price: i128,
    ) -> u32 {
        seller.require_auth();
        let print = Key::Print(piece, check_art(&env, &art));
        if env.storage().persistent().has(&print) {
            panic_with_error!(&env, Error::AlreadyListed);
        }
        let id = list(&env, seller, Kind::Texture(piece), name, price, true);
        save(&env, &Key::Art(id), &art);
        save(&env, &print, &id);
        id
    }

    /// Puts something up for sale inside a game. Only the game's owner can.
    pub fn list_item(
        env: Env,
        seller: Address,
        game: u32,
        name: String,
        price: i128,
        once: bool,
    ) -> u32 {
        seller.require_auth();
        if load::<Game>(&env, &Key::Game(game)).owner != seller {
            panic_with_error!(&env, Error::NotGameOwner);
        }
        list(&env, seller, Kind::InGame(game), name, price, once)
    }

    /// Buys an item. The seller and the arcade's fee are both paid in this same step.
    pub fn buy(env: Env, buyer: Address, item: u32) {
        buyer.require_auth();
        let mut found: Item = load(&env, &Key::Item(item));
        let key = Key::Owned(buyer.clone(), item);
        let before: u32 = env.storage().persistent().get(&key).unwrap_or(0);
        if found.once && before > 0 {
            panic_with_error!(&env, Error::AlreadyOwned);
        }
        found.sold += 1;
        save(&env, &Key::Item(item), &found);
        save(&env, &key, &(before + 1));

        let store = env.storage().instance();
        let fee_bps: u32 = store.get(&Key::Fee).unwrap();
        let money = token::TokenClient::new(&env, &store.get(&Key::Token).unwrap());
        let fee = found.price * i128::from(fee_bps) / i128::from(BPS);
        let to_seller = found.price - fee;
        if to_seller > 0 {
            money.transfer(&buyer, &found.seller, &to_seller);
        }
        if fee > 0 {
            money.transfer(&buyer, &admin(&env), &fee);
        }
        ItemSold {
            item,
            buyer,
            to_seller,
            fee,
        }
        .publish(&env);
    }

    // ---- Wearing ----

    /// Changes what a player wears, all in one go. `None` takes a piece off.
    /// Players can wear free textures and anything they made themselves. If the exact picture is
    /// for sale, they must have bought it or be the one selling it.
    pub fn wear(env: Env, who: Address, pieces: Vec<(Piece, Option<Bytes>)>) {
        who.require_auth();
        for (piece, art) in pieces.iter() {
            let worn = Key::Worn(who.clone(), piece);
            let Some(art) = art else {
                env.storage().persistent().remove(&worn);
                continue;
            };
            let print = Key::Print(piece, check_art(&env, &art));
            if let Some(id) = env.storage().persistent().get::<_, u32>(&print) {
                let item: Item = load(&env, &Key::Item(id));
                let bought = env.storage().persistent().has(&Key::Owned(who.clone(), id));
                if item.price > 0 && !bought && item.seller != who {
                    panic_with_error!(&env, Error::NotYours);
                }
            }
            save(&env, &worn, &art);
        }
        Dressed { who }.publish(&env);
    }

    // ---- Reading ----

    /// What a player is wearing, as pictures. Any game or website can call this.
    pub fn skin_of(env: Env, who: Address) -> Map<Piece, Bytes> {
        let mut skin = Map::new(&env);
        for piece in PIECES {
            if let Some(art) = env
                .storage()
                .persistent()
                .get(&Key::Worn(who.clone(), piece))
            {
                skin.set(piece, art);
            }
        }
        skin
    }

    /// The picture of a texture on the wall.
    pub fn art(env: Env, item: u32) -> Bytes {
        load(&env, &Key::Art(item))
    }

    pub fn game(env: Env, id: u32) -> Game {
        load(&env, &Key::Game(id))
    }

    pub fn item(env: Env, id: u32) -> Item {
        load(&env, &Key::Item(id))
    }

    /// How many of an item someone has bought.
    pub fn owned(env: Env, who: Address, item: u32) -> u32 {
        env.storage()
            .persistent()
            .get(&Key::Owned(who, item))
            .unwrap_or(0)
    }

    /// How many games and items there are. Their numbers start at 1.
    pub fn counts(env: Env) -> (u32, u32) {
        let store = env.storage().instance();
        (
            store.get(&Key::Games).unwrap_or(0),
            store.get(&Key::Items).unwrap_or(0),
        )
    }
}

fn admin(env: &Env) -> Address {
    env.storage().instance().get(&Key::Admin).unwrap()
}

fn list(env: &Env, seller: Address, kind: Kind, name: String, price: i128, once: bool) -> u32 {
    check_text(env, &name);
    if price < 0 {
        panic_with_error!(env, Error::BadPrice);
    }
    let id = next(env, Key::Items);
    let item = Item {
        seller: seller.clone(),
        kind: kind.clone(),
        name,
        price,
        once,
        sold: 0,
    };
    save(env, &Key::Item(id), &item);
    ItemListed {
        item: id,
        kind,
        seller,
        price,
    }
    .publish(env);
    id
}

fn check_text(env: &Env, text: &String) {
    if text.is_empty() || text.len() > MAX_TEXT {
        panic_with_error!(env, Error::BadText);
    }
}

/// Makes sure the picture has a sensible size, and returns its fingerprint.
fn check_art(env: &Env, art: &Bytes) -> BytesN<32> {
    if art.len() < MIN_ART || art.len() > MAX_ART {
        panic_with_error!(env, Error::BadArt);
    }
    env.crypto().sha256(art).to_bytes()
}

fn next(env: &Env, counter: Key) -> u32 {
    let store = env.storage().instance();
    let id: u32 = store.get(&counter).unwrap_or(0) + 1;
    store.set(&counter, &id);
    store.extend_ttl(KEEP_MIN, KEEP_FOR);
    id
}

fn save<V: soroban_sdk::IntoVal<Env, soroban_sdk::Val>>(env: &Env, key: &Key, value: &V) {
    let store = env.storage().persistent();
    store.set(key, value);
    store.extend_ttl(key, KEEP_MIN, KEEP_FOR);
}

fn load<V: soroban_sdk::TryFromVal<Env, soroban_sdk::Val>>(env: &Env, key: &Key) -> V {
    env.storage()
        .persistent()
        .get(key)
        .unwrap_or_else(|| panic_with_error!(env, Error::NotFound))
}

#[cfg(test)]
mod test;
