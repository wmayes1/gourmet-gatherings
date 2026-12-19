// How many of the recipes each guest loves and how many they won't have, by the game's own guest rules.
// `node scripts/guest-counts.ts` prints one line per guest: id, name, loves, won't have, loved-but-refused.
// "Loves" leaves out dishes the guest also refuses (in play a refusal wins), and that overlap is the last number.
// The same three numbers sit in the card sheet's `guests` tab (loves_count, wont_count, loves_but_wont): re-run this
// and update them there whenever a guest's rule or the recipe list changes.
import { matches } from '../server/engine/guestRules.ts';
import { loadData } from '../server/engine/load.ts';

const data = loadData();
const recipes = Object.values(data.recipes);
console.log('id,name,loves_count,wont_count,loves_but_wont');
for (const g of Object.values(data.guests)) {
  const wont = recipes.filter((r) => matches(g.wontRule, r));
  const all = recipes.filter((r) => matches(g.lovesRule, r));
  const loves = all.filter((r) => !wont.includes(r));
  console.log([g.id, g.name, loves.length, wont.length, all.length - loves.length].join(','));
}
