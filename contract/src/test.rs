use super::*;
use soroban_sdk::{
    testutils::Address as _,
    token::{StellarAssetClient, TokenClient},
    vec,
};

macro_rules! fails {
    ($call:expr, $error:expr) => {
        assert_eq!($call.err(), Some(Ok($error.into())))
    };
}

struct World {
    env: Env,
    square: SquareClient<'static>,
    money: TokenClient<'static>,
    admin: Address,
    creator: Address,
}

impl World {
    /// An arcade with a 5% fee and one game, number 1.
    fn new() -> Self {
        let env = Env::default();
        env.mock_all_auths();
        let admin = Address::generate(&env);
        let token = env
            .register_stellar_asset_contract_v2(admin.clone())
            .address();
        let id = env.register(Square, (admin.clone(), token.clone(), 500u32));
        let square = SquareClient::new(&env, &id);
        let money = TokenClient::new(&env, &token);
        let creator = Address::generate(&env);
        let world = World {
            env,
            square,
            money,
            admin,
            creator,
        };
        world.square.add_game(
            &world.creator,
            &world.text("Rooftops"),
            &world.text("/games/rooftops/"),
        );
        world
    }

    fn text(&self, s: &str) -> String {
        String::from_str(&self.env, s)
    }

    /// A picture that is different for every `seed`.
    fn art(&self, seed: u8) -> Bytes {
        Bytes::from_array(&self.env, &[seed; 64])
    }

    fn player(&self, money: i128) -> Address {
        let who = Address::generate(&self.env);
        StellarAssetClient::new(&self.env, &self.money.address).mint(&who, &money);
        who
    }
}

#[test]
fn a_sale_pays_the_seller_and_the_fee_at_once() {
    let w = World::new();
    let (artist, buyer) = (w.player(0), w.player(300));
    let skin = w.square.list_texture(
        &artist,
        &Piece::Shirt,
        &w.text("Neon jacket"),
        &w.art(1),
        &200,
    );

    w.square.buy(&buyer, &skin);

    assert_eq!(w.env.auths()[0].0, buyer);
    assert_eq!(w.square.owned(&buyer, &skin), 1);
    assert_eq!(w.square.item(&skin).sold, 1);
    assert_eq!(w.money.balance(&buyer), 100);
    assert_eq!(w.money.balance(&artist), 190);
    assert_eq!(w.money.balance(&w.admin), 10);
    assert_eq!(w.money.balance(&w.square.address), 0);
    fails!(w.square.try_buy(&buyer, &skin), Error::AlreadyOwned);
}

#[test]
fn a_buyer_who_cannot_pay_gets_nothing() {
    let w = World::new();
    let buyer = w.player(199);
    let skin = w.square.list_texture(
        &w.creator,
        &Piece::Shirt,
        &w.text("Neon jacket"),
        &w.art(1),
        &200,
    );
    assert!(w.square.try_buy(&buyer, &skin).is_err());
    assert_eq!(w.square.owned(&buyer, &skin), 0);
    assert_eq!(w.square.item(&skin).sold, 0);
    assert_eq!(w.money.balance(&buyer), 199);
}

#[test]
fn a_pickaxe_is_bought_once_and_a_life_many_times() {
    let w = World::new();
    let buyer = w.player(100);
    let pickaxe = w
        .square
        .list_item(&w.creator, &1, &w.text("pickaxe"), &30, &true);
    let life = w
        .square
        .list_item(&w.creator, &1, &w.text("life"), &10, &false);
    w.square.buy(&buyer, &pickaxe);
    w.square.buy(&buyer, &life);
    w.square.buy(&buyer, &life);
    fails!(w.square.try_buy(&buyer, &pickaxe), Error::AlreadyOwned);
    assert_eq!(w.square.owned(&buyer, &life), 2);
    assert_eq!(w.money.balance(&buyer), 50);
}

#[test]
fn only_a_games_owner_sells_inside_it() {
    let w = World::new();
    let stranger = w.player(0);
    fails!(
        w.square
            .try_list_item(&stranger, &1, &w.text("pickaxe"), &30, &true),
        Error::NotGameOwner
    );
    fails!(
        w.square
            .try_list_item(&w.creator, &9, &w.text("pickaxe"), &30, &true),
        Error::NotFound
    );
}

#[test]
fn a_picture_is_listed_once_and_has_a_sensible_size() {
    let w = World::new();
    let thief = w.player(0);
    w.square.list_texture(
        &w.creator,
        &Piece::Shirt,
        &w.text("Neon jacket"),
        &w.art(1),
        &200,
    );
    fails!(
        w.square
            .try_list_texture(&thief, &Piece::Shirt, &w.text("My jacket"), &w.art(1), &1),
        Error::AlreadyListed
    );
    let junk = Bytes::from_array(&w.env, &[1; 8]);
    fails!(
        w.square
            .try_list_texture(&thief, &Piece::Shirt, &w.text("Junk"), &junk, &1),
        Error::BadArt
    );
    let mut huge = w.art(2);
    huge.append(&Bytes::from_array(&w.env, &[0; MAX_ART as usize]));
    fails!(
        w.square
            .try_list_texture(&thief, &Piece::Shirt, &w.text("Huge"), &huge, &1),
        Error::BadArt
    );
    fails!(
        w.square
            .try_list_texture(&thief, &Piece::Shirt, &w.text("Debt"), &w.art(3), &-1),
        Error::BadPrice
    );
    fails!(
        w.square
            .try_list_texture(&thief, &Piece::Shirt, &w.text(""), &w.art(3), &1),
        Error::BadText
    );
}

#[test]
fn a_player_wears_what_they_made_or_bought() {
    let w = World::new();
    let player = w.player(200);
    let shirt = w.square.list_texture(
        &w.creator,
        &Piece::Shirt,
        &w.text("Tartan"),
        &w.art(1),
        &200,
    );
    assert!(w.square.skin_of(&player).is_empty());

    let made = vec![
        &w.env,
        (Piece::Shirt, Some(w.art(2))),
        (Piece::Hat, Some(w.art(3))),
    ];
    w.square.wear(&player, &made);
    let skin = w.square.skin_of(&player);
    assert_eq!(skin.get(Piece::Shirt), Some(w.art(2)));
    assert_eq!(skin.get(Piece::Hat), Some(w.art(3)));

    let tartan = vec![&w.env, (Piece::Shirt, Some(w.square.art(&shirt)))];
    fails!(w.square.try_wear(&player, &tartan), Error::NotYours);
    w.square.buy(&player, &shirt);
    w.square.wear(&player, &tartan);
    assert_eq!(w.square.skin_of(&player).get(Piece::Shirt), Some(w.art(1)));
    w.square.wear(&w.creator, &tartan);

    w.square.wear(&player, &vec![&w.env, (Piece::Hat, None)]);
    assert_eq!(w.square.skin_of(&player).len(), 1);
}

#[test]
fn free_textures_are_for_everyone() {
    let w = World::new();
    let player = w.player(0);
    w.square
        .list_texture(&w.creator, &Piece::Shirt, &w.text("Denim"), &w.art(1), &0);
    w.square
        .wear(&player, &vec![&w.env, (Piece::Shirt, Some(w.art(1)))]);
    assert_eq!(w.square.skin_of(&player).len(), 1);
}

#[test]
fn the_same_picture_can_be_a_shirt_and_a_pair_of_shoes() {
    let w = World::new();
    let player = w.player(0);
    w.square
        .list_texture(&w.creator, &Piece::Shirt, &w.text("Denim"), &w.art(1), &200);
    w.square.list_texture(
        &w.creator,
        &Piece::Trousers,
        &w.text("Denim"),
        &w.art(1),
        &200,
    );
    w.square
        .wear(&player, &vec![&w.env, (Piece::Shoes, Some(w.art(1)))]);
}

#[test]
fn a_new_game_waits_for_its_review() {
    let w = World::new();
    assert!(!w.square.game(&1).approved);
    w.square.review_game(&1, &true);
    assert_eq!(w.env.auths()[0].0, w.admin);
    assert!(w.square.game(&1).approved);
    assert_eq!(w.square.counts(), (1, 0));
}

#[test]
#[should_panic]
fn nobody_buys_with_someone_elses_account() {
    let w = World::new();
    let buyer = w.player(100);
    let life = w
        .square
        .list_item(&w.creator, &1, &w.text("life"), &10, &false);
    w.env.set_auths(&[]);
    w.square.buy(&buyer, &life);
}
