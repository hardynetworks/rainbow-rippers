/** The 13 pictures. All names are our own. Four copies of each make the 52-card deck. */
export interface CardType { id: string; name: string; one: string }
export const TYPES: readonly CardType[] = [
  { id: 'unicorns', name: 'Gassy Unicorns', one: 'a Gassy Unicorn' },
  { id: 'volcanoes', name: 'Burping Volcanoes', one: 'a Burping Volcano' },
  { id: 'dinos', name: 'Dinos in Diapers', one: 'a Dino in a Diaper' },
  { id: 'spaghetti', name: 'Spaghetti Hairdos', one: 'a Spaghetti Hairdo' },
  { id: 'plungers', name: 'Singing Plungers', one: 'a Singing Plunger' },
  { id: 'squids', name: 'Squids in Your Socks', one: 'a Squid in a Sock' },
  { id: 'hamsters', name: 'Rocket Hamsters', one: 'a Rocket Hamster' },
  { id: 'cupcakes', name: 'Sumo Cupcakes', one: 'a Sumo Cupcake' },
  { id: 'llamas', name: 'Disco Llamas', one: 'a Disco Llama' },
  { id: 'pickles', name: 'Grumpy Pickles', one: 'a Grumpy Pickle' },
  { id: 'yetis', name: 'Sneezing Yetis', one: 'a Sneezing Yeti' },
  { id: 'grannies', name: 'Ninja Grannies', one: 'a Ninja Granny' },
  { id: 'undies', name: 'Haunted Undies', one: 'a pair of Haunted Undies' },
];
export const N_TYPES = 13;
export const COPIES = 4;
/** 7 cards each for 2 or 3 players, 5 cards each for 4 to 6. */
export const handSize = (players: number) => (players <= 3 ? 7 : 5);
/** Out of cards: draw this many. */
export const REFILL = 5;
