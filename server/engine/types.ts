// Shapes for the rules engine. No logic here.

export const INGREDIENTS = ['staple', 'dairy', 'meat', 'veg', 'fruit', 'spice', 'alcohol'] as const;
export type Ingredient = (typeof INGREDIENTS)[number];
export type Token = Ingredient | 'wild';
export const TOKENS: Token[] = [...INGREDIENTS, 'wild'];

export const STATIONS = [
  'pantry', 'fridge', 'fruitbowl', 'spicerack', 'prep', 'bar', 'stove', 'oven', 'fryer', 'icecream', 'computer',
] as const;
export type Station = (typeof STATIONS)[number];

export type Course = 'appetizer' | 'main' | 'side' | 'dessert' | 'drink';
export type PowerKey = '' | 'spare' | 'quick' | 'search' | 'pairing' | 'ice' | 'second' | 'crowd' | 'hot' | 'twin';

export type Recipe = {
  id: string;
  name: string;
  subtitle: string;
  course: Course;
  points: number;
  station: Station;
  cost: Record<Ingredient, number>;
  diet: string;
  cuisine: string;
  fusion: boolean;
  allergens: string[];
  power: PowerKey;
  twin: string; // the twin's name, or ''
  quote: string;
  art: string; // file name under print/art/recipes
};

export type Guest = { id: string; name: string; loves: string; wont: string; lovesRule: string; wontRule: string };
export type Chef = { id: string; name: string; ability: string; start: Ingredient[] };
export type Theme = { id: string; name: string; condition: string; points: string };

export type GameData = {
  recipes: Record<string, Recipe>;
  guests: Record<string, Guest>;
  chefs: Record<string, Chef>;
  themes: Record<string, Theme>;
};

export type Inventory = Record<Token, number>;

export type Prepared = { id: string; round: number };
export type Served = { id: string; round: number; lovedBy: string[]; points: number };

export type Player = {
  seat: number;
  chef: string | null; // chef card id, or null in a first game
  chefOptions: string[]; // the two dealt, until one is kept
  inv: Inventory;
  hand: string[];
  prepared: Prepared[];
  served: Served[];
  score: number;
  chefsPlaced: number; // this round (or this Morning)
  sousUsed: boolean; // Skinny Sous, once per round
};

export type Phase = 'draft' | 'morning' | 'cooking' | 'serving' | 'over';

// What the player whose turn it is may still do before the turn passes.
export type Choice =
  | { kind: 'spare' }
  | { kind: 'search'; cards: string[]; given?: string[]; kept?: string[] } // given: hand cards put back; kept: cards taken this search
  | { kind: 'pairing'; guests: string[] }
  | { kind: 'ice'; guests: string[] }
  | { kind: 'second'; guests: string[] };

export type TurnCtx = {
  station: Station | null; // where the chef just went (cooking, morning)
  prepares: number; // recipes still allowed at that station
  weaverDrink: boolean; // Spirit Weaver's extra drink still available
  canSearch: boolean; // Computer: Search not yet taken
  choice: Choice | null;
  lovedThisTurn: string[]; // serving: guests who loved an earlier dish this turn
};

export type Result = {
  seat: number;
  dishes: number; // printed points and bonuses scored during play
  guests: number;
  themes: number;
  twins: number;
  adjust: number;
  total: number;
  leftovers: number;
  served: number;
  place: number; // 1 = winner; equal numbers are a true tie
};

export type State = {
  v: 1;
  seed: number;
  options: { chefs: boolean };
  phase: Phase;
  round: number; // 0 = Morning, 1..7
  firstPlayer: number;
  turn: number; // seat to act (ignored in draft)
  players: Player[];
  deck: string[]; // top of the deck is index 0
  market: string[];
  discard: string[]; // recipes cleared from the Market after their course ended
  guests: string[];
  themes: string[];
  spaces: Record<Station, number[]>; // seats of the chefs standing there
  favor: Record<string, number[]>; // guest id -> markers per seat
  adjust: number[]; // host score adjustments per seat (kept apart so they show in the result)
  ctx: TurnCtx | null;
  results: Result[] | null;
};

export type Payment = Partial<Record<Token, number>>;

export type Action =
  | { type: 'chooseChef'; seat: number; chef: string }
  | { type: 'place'; seat: number; station: Station; take?: 'meat' | 'dairy'; noTake?: boolean }
  | { type: 'prepare'; seat: number; recipe: string; from: 'hand' | 'market'; pay?: Payment; weaver?: boolean }
  | { type: 'takeIngredient'; seat: number; ingredient: Ingredient }
  | { type: 'search'; seat: number }
  | { type: 'searchKeep'; seat: number; keep: string | null; give: string | null }
  | { type: 'serve'; seat: number; recipe: string }
  | { type: 'chooseGuest'; seat: number; guest: string }
  | { type: 'endTurn'; seat: number }
  // Host only. Never offered by legalActions; always logged.
  | { type: 'adjust'; seat: number; what: 'score'; delta: number; note?: string }
  | { type: 'adjust'; seat: number; what: 'inventory'; token: Token; delta: number; note?: string }
  | { type: 'adjust'; seat: number; what: 'favor'; guest: string; delta: number; note?: string };

export type GameEvent = { type: string; seat?: number; [k: string]: unknown };

export class RuleError extends Error {}
