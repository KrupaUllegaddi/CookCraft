// Quantity-aware fridge matching, substitute detection, 3x3 crafting grid evaluation, and fridge deduction.

function toComparableQty(qty, fromUnit = '', toUnit = '') {
  const num = Number(qty) || 0;
  const f = String(fromUnit).toLowerCase();
  const t = String(toUnit).toLowerCase();
  if (!f || !t || f === t) return num;
  if (f === 'cups' && t === 'ml') return num * 240;
  if (f === 'ml' && t === 'cups') return num / 240;
  if (f === 'tbsp' && t === 'tsp') return num * 3;
  if (f === 'tsp' && t === 'tbsp') return num / 3;
  if (f === 'kg' && t === 'g') return num * 1000;
  if (f === 'g' && t === 'kg') return num / 1000;
  return num;
}

export function buildFridgeMap(fridgeItems = []) {
  const map = new Map();
  for (const item of fridgeItems) {
    const key = String(item.key || '').toLowerCase();
    if (!key || Number(item.qty) <= 0) continue;
    const prev = map.get(key);
    if (!prev) {
      map.set(key, {
        ...item,
        qty: Number(item.qty),
        expiryHours: Number(item.expiryHours ?? 120),
      });
    } else {
      const converted = toComparableQty(item.qty, item.unit, prev.unit);
      map.set(key, {
        ...prev,
        qty: prev.qty + converted,
        expiryHours: Math.min(prev.expiryHours, Number(item.expiryHours ?? 120)),
      });
    }
  }
  return map;
}

export function getExpiringItems(fridgeItems = [], maxHours = 48) {
  return fridgeItems.filter(
    (item) => Number(item.qty) > 0 && Number(item.expiryHours ?? 999) <= maxHours
  );
}

export function matchRecipeWithFridge(recipe, fridgeItems = []) {
  const fridgeMap = buildFridgeMap(fridgeItems);
  const ingredients = recipe.ingredients || [];
  if (!ingredients.length) {
    return {
      recipe,
      matchPct: 100,
      isReady: true,
      matchedItems: [],
      missingItems: [],
      substituteHints: [],
      rescueItemsUsed: [],
      usesExpiring: false,
    };
  }

  let totalScore = 0;
  const matchedItems = [];
  const missingItems = [];
  const substituteHints = [];
  const rescueItemsUsed = [];

  for (const req of ingredients) {
    const have = fridgeMap.get(req.key);
    const haveQty = have ? toComparableQty(have.qty, have.unit, req.unit) : 0;
    const reqQty = Math.max(0.1, Number(req.qty) || 1);
    const ratio = Math.min(haveQty / reqQty, 1);

    if (ratio >= 1) {
      totalScore += 1;
      matchedItems.push({ ...req, haveQty, ratio: 1 });
      if (have && Number(have.expiryHours) <= 48) {
        rescueItemsUsed.push(have);
      }
    } else if (ratio > 0) {
      totalScore += ratio;
      matchedItems.push({ ...req, haveQty, ratio });
      const deficit = Math.max(1, Math.ceil((reqQty - haveQty) * 10) / 10);
      missingItems.push({
        ...req,
        haveQty,
        needQty: deficit,
        partial: true,
      });
      if (have && Number(have.expiryHours) <= 48) {
        rescueItemsUsed.push(have);
      }
    } else {
      // Check smart substitutes in fridge
      let foundSub = null;
      for (const sub of req.substitutes || []) {
        const subHave = fridgeMap.get(sub.key);
        if (subHave && Number(subHave.qty) > 0) {
          foundSub = {
            missingKey: req.key,
            missingName: req.name,
            subKey: sub.key,
            subName: sub.name,
            note: sub.note,
          };
          break;
        }
      }
      if (foundSub) {
        totalScore += 0.65; // Partial substitute credit
        substituteHints.push(foundSub);
      }
      missingItems.push({
        ...req,
        haveQty: 0,
        needQty: req.qty,
        partial: false,
        substitute: foundSub,
      });
    }
  }

  const matchPct = Math.round((totalScore / ingredients.length) * 100);
  const isReady = missingItems.length === 0;

  return {
    recipe,
    matchPct,
    isReady,
    matchedItems,
    missingItems,
    substituteHints,
    rescueItemsUsed,
    usesExpiring: rescueItemsUsed.length > 0,
  };
}

export function isRecipeCompatibleWithGear(recipe, selectedGear = []) {
  if (!selectedGear || selectedGear.length === 0) return true;
  if (selectedGear.includes('no-cook') && selectedGear.length === 1) {
    return recipe.equipment.includes('no-cook');
  }
  return recipe.equipment.some((eq) => selectedGear.includes(eq));
}

export function evaluateCraftingGrid(gridSlots = [], recipes = [], fridgeItems = []) {
  const placedKeys = [...new Set(gridSlots.filter(Boolean).map((s) => s.key))];
  if (placedKeys.length === 0) {
    return { placedKeys: [], bestMatch: null, candidates: [] };
  }

  const scored = recipes
    .map((recipe) => {
      const recipeKeys = recipe.ingredients.map((i) => i.key);
      const placedMatchedKeys = placedKeys.filter((k) => recipeKeys.includes(k));
      if (placedMatchedKeys.length === 0) return null;

      const fridgeEval = matchRecipeWithFridge(recipe, fridgeItems);
      const placementCoverage = placedMatchedKeys.length / placedKeys.length;
      const recipeCoverage = placedMatchedKeys.length / recipeKeys.length;

      // Composite ranking: prioritize matching as many placed items as possible + fridge readiness
      const rankScore =
        placedMatchedKeys.length * 100 +
        placementCoverage * 40 +
        recipeCoverage * 25 +
        fridgeEval.matchPct * 0.3;

      return {
        ...fridgeEval,
        placedMatchedKeys,
        placementCoverage: Math.round(placementCoverage * 100),
        rankScore,
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.rankScore - a.rankScore);

  return {
    placedKeys,
    bestMatch: scored[0] || null,
    candidates: scored.slice(1, 7),
  };
}

export function deductIngredientsFromFridge(fridgeItems = [], recipe, activeOwnerId = '') {
  const next = fridgeItems.map((item) => ({ ...item }));
  for (const req of recipe.ingredients || []) {
    let remainingToDeduct = Number(req.qty) || 1;
    const sortedIndices = next
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item.key === req.key && Number(item.qty) > 0)
      .sort((a, b) => {
        const aMine = a.item.ownerId === activeOwnerId;
        const bMine = b.item.ownerId === activeOwnerId;
        if (aMine && !bMine) return -1;
        if (!aMine && bMine) return 1;
        return Number(a.item.expiryHours) - Number(b.item.expiryHours);
      });

    for (const { index } of sortedIndices) {
      if (remainingToDeduct <= 0) break;
      const item = next[index];
      const deductInItemUnit = toComparableQty(remainingToDeduct, req.unit, item.unit);
      if (item.qty >= deductInItemUnit) {
        item.qty = Math.round((item.qty - deductInItemUnit) * 100) / 100;
        remainingToDeduct = 0;
      } else {
        const coveredInReqUnit = toComparableQty(item.qty, item.unit, req.unit);
        remainingToDeduct = Math.max(0, remainingToDeduct - coveredInReqUnit);
        item.qty = 0;
      }
    }
  }
  return next.filter((item) => Number(item.qty) > 0.01);
}

export function formatExpiryBadge(expiryHours) {
  const hrs = Math.max(1, Math.round(Number(expiryHours) || 24));
  const days = Math.max(1, Math.ceil(hrs / 24));
  if (hrs <= 48) {
    return { label: `! ${days}D`, urgent: true, tier: 'urgent' };
  }
  if (days <= 4) {
    return { label: `${days}D`, urgent: false, tier: 'soon' };
  }
  return { label: `${days}D`, urgent: false, tier: 'fresh' };
}
