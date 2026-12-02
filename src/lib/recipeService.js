// Curated Indian & Hostel Recipe Engine (zero external random dishes)
import coreRecipes from '../data/recipes.json' with { type: 'json' };
import extraRecipes from '../data/recipes-extra.json' with { type: 'json' };

// Core pack + extended pack, de-duplicated by id so a recipe never appears twice.
export function getCuratedRecipes() {
  const seen = new Set();
  const merged = [];
  for (const recipe of [...coreRecipes, ...extraRecipes]) {
    if (!recipe?.id || seen.has(recipe.id)) continue;
    seen.add(recipe.id);
    merged.push(recipe);
  }
  return merged;
}
