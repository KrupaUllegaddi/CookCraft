export const LOCATIONS = [
  {
    id: 'hostel',
    label: 'PG Room',
    shortLabel: 'PG Room',
    defaultGear: ['kettle', 'no-cook'],
  },
  {
    id: 'shared',
    label: 'Shared Flat',
    shortLabel: 'Shared Flat',
    defaultGear: ['single-burner', 'kettle', 'microwave'],
  },
  {
    id: 'home',
    label: 'Home',
    shortLabel: 'Home',
    defaultGear: ['gas-stove', 'single-burner', 'microwave'],
  },
  {
    id: 'camp',
    label: 'Travel',
    shortLabel: 'Travel',
    defaultGear: ['no-cook', 'kettle'],
  },
];

export const EQUIPMENT_OPTIONS = [
  { id: 'kettle', label: 'Kettle', tag: 'KETTLE', sprite: 'kettle' },
  { id: 'single-burner', label: '1-Burner', tag: '1-BURNER', sprite: 'flame' },
  { id: 'gas-stove', label: 'Full Stove', tag: 'STOVE', sprite: 'stove' },
  { id: 'microwave', label: 'Microwave', tag: 'MICROWAVE', sprite: 'microwave' },
  { id: 'no-cook', label: 'No-Cook', tag: 'NO-COOK', sprite: 'heart-bolt' },
];

export const CATEGORIES = [
  'Dairy & Eggs',
  'Produce',
  'Grains & Noodles',
  'Pantry & Spices',
];

export const INGREDIENT_CATALOG = {
  egg: { key: 'egg', name: 'Egg', unit: 'pcs', category: 'Dairy & Eggs', sprite: 'egg', expiryHours: 168 },
  tomato: { key: 'tomato', name: 'Tomato', unit: 'pcs', category: 'Produce', sprite: 'tomato', expiryHours: 96 },
  onion: { key: 'onion', name: 'Onion', unit: 'pcs', category: 'Produce', sprite: 'onion', expiryHours: 336 },
  rice: { key: 'rice', name: 'Rice', unit: 'cups', category: 'Grains & Noodles', sprite: 'rice', expiryHours: 720 },
  milk: { key: 'milk', name: 'Milk', unit: 'ml', category: 'Dairy & Eggs', sprite: 'milk', expiryHours: 72 },
  paneer: { key: 'paneer', name: 'Paneer', unit: 'g', category: 'Dairy & Eggs', sprite: 'paneer', expiryHours: 96 },
  bread: { key: 'bread', name: 'Bread', unit: 'slices', category: 'Grains & Noodles', sprite: 'bread', expiryHours: 96 },
  butter: { key: 'butter', name: 'Butter', unit: 'tbsp', category: 'Dairy & Eggs', sprite: 'butter', expiryHours: 336 },
  potato: { key: 'potato', name: 'Potato', unit: 'pcs', category: 'Produce', sprite: 'potato', expiryHours: 336 },
  chilli: { key: 'chilli', name: 'Green Chilli', unit: 'pcs', category: 'Produce', sprite: 'chilli', expiryHours: 120 },
  lemon: { key: 'lemon', name: 'Lemon', unit: 'pcs', category: 'Produce', sprite: 'lemon', expiryHours: 168 },
  garlic: { key: 'garlic', name: 'Garlic', unit: 'cloves', category: 'Produce', sprite: 'garlic', expiryHours: 336 },
  curd: { key: 'curd', name: 'Curd', unit: 'cups', category: 'Dairy & Eggs', sprite: 'curd', expiryHours: 72 },
  noodles: { key: 'noodles', name: 'Noodles', unit: 'packs', category: 'Grains & Noodles', sprite: 'noodles', expiryHours: 720 },
  coffee: { key: 'coffee', name: 'Coffee', unit: 'tsp', category: 'Pantry & Spices', sprite: 'coffee', expiryHours: 720 },
  cheese: { key: 'cheese', name: 'Cheese', unit: 'slices', category: 'Dairy & Eggs', sprite: 'cheese', expiryHours: 168 },
  dal: { key: 'dal', name: 'Dal', unit: 'tbsp', category: 'Grains & Noodles', sprite: 'dal', expiryHours: 720 },
  peanuts: { key: 'peanuts', name: 'Peanuts', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'peanuts', expiryHours: 720 },
  bellpepper: { key: 'bellpepper', name: 'Bell Pepper', unit: 'pcs', category: 'Produce', sprite: 'bellpepper', expiryHours: 120 },
  chickpea: { key: 'chickpea', name: 'Chickpea', unit: 'cups', category: 'Grains & Noodles', sprite: 'chickpea', expiryHours: 720 },
  sugar: { key: 'sugar', name: 'Sugar', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'sugar', expiryHours: 720 },
  flour: { key: 'flour', name: 'Flour', unit: 'cups', category: 'Grains & Noodles', sprite: 'flour', expiryHours: 720 },
  peas: { key: 'peas', name: 'Green Peas', unit: 'cups', category: 'Produce', sprite: 'peas', expiryHours: 120 },
  cabbage: { key: 'cabbage', name: 'Cabbage', unit: 'cups', category: 'Produce', sprite: 'cabbage', expiryHours: 168 },
  cardamom: { key: 'cardamom', name: 'Cardamom', unit: 'pinch', category: 'Pantry & Spices', sprite: 'cardamom', expiryHours: 720 },
  spices: { key: 'spices', name: 'Spices & Masala', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'spices', expiryHours: 720 },
  soysauce: { key: 'soysauce', name: 'Soy Sauce', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'soysauce', expiryHours: 720 },
  oil: { key: 'oil', name: 'Cooking Oil', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'oil', expiryHours: 720 },

  // --- Extended pantry (added with the 60+ recipe pack) ---
  tea: { key: 'tea', name: 'Tea Leaves', unit: 'tsp', category: 'Pantry & Spices', sprite: 'coffee', expiryHours: 720 },
  ginger: { key: 'ginger', name: 'Ginger', unit: 'inch', category: 'Produce', sprite: 'garlic', expiryHours: 336 },
  coriander: { key: 'coriander', name: 'Coriander', unit: 'tbsp', category: 'Produce', sprite: 'spices', expiryHours: 96 },
  mint: { key: 'mint', name: 'Mint', unit: 'tbsp', category: 'Produce', sprite: 'cabbage', expiryHours: 96 },
  spinach: { key: 'spinach', name: 'Spinach', unit: 'cups', category: 'Produce', sprite: 'cabbage', expiryHours: 96 },
  corn: { key: 'corn', name: 'Sweet Corn', unit: 'cups', category: 'Produce', sprite: 'peas', expiryHours: 120 },
  okra: { key: 'okra', name: 'Okra', unit: 'cups', category: 'Produce', sprite: 'chilli', expiryHours: 120 },
  brinjal: { key: 'brinjal', name: 'Brinjal', unit: 'pcs', category: 'Produce', sprite: 'onion', expiryHours: 168 },
  springonion: { key: 'springonion', name: 'Spring Onion', unit: 'pcs', category: 'Produce', sprite: 'onion', expiryHours: 120 },
  curryleaves: { key: 'curryleaves', name: 'Curry Leaves', unit: 'sprig', category: 'Produce', sprite: 'spices', expiryHours: 168 },
  banana: { key: 'banana', name: 'Banana', unit: 'pcs', category: 'Produce', sprite: 'lemon', expiryHours: 120 },
  mango: { key: 'mango', name: 'Mango', unit: 'pcs', category: 'Produce', sprite: 'lemon', expiryHours: 120 },
  apple: { key: 'apple', name: 'Apple', unit: 'pcs', category: 'Produce', sprite: 'tomato', expiryHours: 336 },

  besan: { key: 'besan', name: 'Besan', unit: 'cups', category: 'Grains & Noodles', sprite: 'flour', expiryHours: 720 },
  sooji: { key: 'sooji', name: 'Sooji', unit: 'cups', category: 'Grains & Noodles', sprite: 'flour', expiryHours: 720 },
  poha: { key: 'poha', name: 'Poha', unit: 'cups', category: 'Grains & Noodles', sprite: 'rice', expiryHours: 720 },
  oats: { key: 'oats', name: 'Oats', unit: 'cups', category: 'Grains & Noodles', sprite: 'rice', expiryHours: 720 },
  pasta: { key: 'pasta', name: 'Pasta', unit: 'cups', category: 'Grains & Noodles', sprite: 'noodles', expiryHours: 720 },
  vermicelli: { key: 'vermicelli', name: 'Vermicelli', unit: 'cups', category: 'Grains & Noodles', sprite: 'noodles', expiryHours: 720 },
  sabudana: { key: 'sabudana', name: 'Sabudana', unit: 'cups', category: 'Grains & Noodles', sprite: 'rice', expiryHours: 720 },
  rajma: { key: 'rajma', name: 'Rajma', unit: 'cups', category: 'Grains & Noodles', sprite: 'dal', expiryHours: 720 },
  moong: { key: 'moong', name: 'Moong Dal', unit: 'cups', category: 'Grains & Noodles', sprite: 'dal', expiryHours: 720 },
  urad: { key: 'urad', name: 'Urad Dal', unit: 'cups', category: 'Grains & Noodles', sprite: 'dal', expiryHours: 720 },
  idlibatter: { key: 'idlibatter', name: 'Idli Batter', unit: 'cups', category: 'Grains & Noodles', sprite: 'flour', expiryHours: 96 },
  dosabatter: { key: 'dosabatter', name: 'Dosa Batter', unit: 'cups', category: 'Grains & Noodles', sprite: 'flour', expiryHours: 96 },
  breadcrumbs: { key: 'breadcrumbs', name: 'Breadcrumbs', unit: 'cups', category: 'Grains & Noodles', sprite: 'bread', expiryHours: 720 },

  tamarind: { key: 'tamarind', name: 'Tamarind', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'spices', expiryHours: 720 },
  jaggery: { key: 'jaggery', name: 'Jaggery', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'sugar', expiryHours: 720 },
  honey: { key: 'honey', name: 'Honey', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'sugar', expiryHours: 720 },
  cocoa: { key: 'cocoa', name: 'Cocoa Powder', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'coffee', expiryHours: 720 },
  chocolate: { key: 'chocolate', name: 'Chocolate', unit: 'g', category: 'Pantry & Spices', sprite: 'coffee', expiryHours: 720 },
  ketchup: { key: 'ketchup', name: 'Ketchup', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'soysauce', expiryHours: 720 },
  vinegar: { key: 'vinegar', name: 'Vinegar', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'soysauce', expiryHours: 720 },
  mustard: { key: 'mustard', name: 'Mustard Seeds', unit: 'tsp', category: 'Pantry & Spices', sprite: 'spices', expiryHours: 720 },
  sesame: { key: 'sesame', name: 'Sesame', unit: 'tsp', category: 'Pantry & Spices', sprite: 'peanuts', expiryHours: 720 },
  cashew: { key: 'cashew', name: 'Cashew', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'peanuts', expiryHours: 720 },
  raisins: { key: 'raisins', name: 'Raisins', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'peanuts', expiryHours: 720 },
  jam: { key: 'jam', name: 'Jam', unit: 'tbsp', category: 'Pantry & Spices', sprite: 'sugar', expiryHours: 720 },

  ghee: { key: 'ghee', name: 'Ghee', unit: 'tbsp', category: 'Dairy & Eggs', sprite: 'butter', expiryHours: 720 },
  cream: { key: 'cream', name: 'Cream', unit: 'ml', category: 'Dairy & Eggs', sprite: 'milk', expiryHours: 168 },
};

export const QUICK_ADD_PRESETS = [
  { key: 'egg', label: '+2 Eggs', qty: 2 },
  { key: 'milk', label: '+500ml Milk', qty: 500 },
  { key: 'paneer', label: '+200g Paneer', qty: 200 },
  { key: 'tomato', label: '+2 Tomatoes', qty: 2 },
  { key: 'onion', label: '+2 Onions', qty: 2 },
  { key: 'curd', label: '+1cup Curd', qty: 1 },
  { key: 'potato', label: '+3 Potatoes', qty: 3 },
  { key: 'noodles', label: '+1 Noodles', qty: 1 },
  { key: 'bread', label: '+4 Bread', qty: 4 },
  { key: 'butter', label: '+2tbsp Butter', qty: 2 },
  { key: 'rice', label: '+1cup Rice', qty: 1 },
  { key: 'cheese', label: '+2 Cheese', qty: 2 },
  { key: 'tea', label: '+2tsp Tea', qty: 2 },
  { key: 'poha', label: '+1cup Poha', qty: 1 },
  { key: 'sooji', label: '+1cup Sooji', qty: 1 },
  { key: 'pasta', label: '+1cup Pasta', qty: 1 },
  { key: 'corn', label: '+1cup Corn', qty: 1 },
  { key: 'spinach', label: '+1cup Spinach', qty: 1 },
  { key: 'rajma', label: '+1cup Rajma', qty: 1 },
  { key: 'moong', label: '+1cup Moong', qty: 1 },
  { key: 'ginger', label: '+2in Ginger', qty: 2 },
  { key: 'besan', label: '+1cup Besan', qty: 1 },
];

export function resolveIngredientMeta(nameOrKey = '') {
  const clean = String(nameOrKey).toLowerCase().trim();
  if (INGREDIENT_CATALOG[clean]) return INGREDIENT_CATALOG[clean];
  if (clean.includes('bell') || clean.includes('capsicum') || clean.includes('pepper') && clean.includes('sweet')) {
    return INGREDIENT_CATALOG.bellpepper;
  }
  if (clean.includes('chickpea') || clean.includes('chole') || clean.includes('chana')) return INGREDIENT_CATALOG.chickpea;
  if (clean.includes('soy')) return INGREDIENT_CATALOG.soysauce;
  if (clean.includes('chilli') || clean.includes('chili') || clean.includes('mirch')) return INGREDIENT_CATALOG.chilli;
  if (clean.includes('curd') || clean.includes('dahi') || clean.includes('yogurt')) return INGREDIENT_CATALOG.curd;
  if (clean.includes('peanut') || clean.includes('groundnut')) return INGREDIENT_CATALOG.peanuts;
  if (clean.includes('noodle') || clean.includes('maggi') || clean.includes('pasta')) return INGREDIENT_CATALOG.noodles;
  if (clean.includes('paneer') || clean.includes('cottage cheese') || clean.includes('tofu')) return INGREDIENT_CATALOG.paneer;
  if (clean.includes('egg')) return INGREDIENT_CATALOG.egg;
  if (clean.includes('tomato')) return INGREDIENT_CATALOG.tomato;
  if (clean.includes('onion') || clean.includes('shallot')) return INGREDIENT_CATALOG.onion;
  if (clean.includes('rice') || clean.includes('basmati')) return INGREDIENT_CATALOG.rice;
  if (clean.includes('milk') || clean.includes('cream')) return INGREDIENT_CATALOG.milk;
  if (clean.includes('bread') || clean.includes('toast') || clean.includes('bun')) return INGREDIENT_CATALOG.bread;
  if (clean.includes('butter') || clean.includes('ghee')) return INGREDIENT_CATALOG.butter;
  if (clean.includes('potato') || clean.includes('aloo')) return INGREDIENT_CATALOG.potato;
  if (clean.includes('lemon') || clean.includes('lime')) return INGREDIENT_CATALOG.lemon;
  if (clean.includes('garlic')) return INGREDIENT_CATALOG.garlic;
  if (clean.includes('coffee') || clean.includes('espresso')) return INGREDIENT_CATALOG.coffee;
  if (clean.includes('cheese') || clean.includes('cheddar') || clean.includes('mozzarella')) return INGREDIENT_CATALOG.cheese;
  if (clean.includes('dal') || clean.includes('lentil')) return INGREDIENT_CATALOG.dal;
  if (clean.includes('sugar') || clean.includes('honey') || clean.includes('jaggery')) return INGREDIENT_CATALOG.sugar;
  if (clean.includes('flour') || clean.includes('maida') || clean.includes('atta')) return INGREDIENT_CATALOG.flour;
  if (clean.includes('pea') || clean.includes('matar')) return INGREDIENT_CATALOG.peas;
  if (clean.includes('cabbage') || clean.includes('lettuce')) return INGREDIENT_CATALOG.cabbage;
  if (clean.includes('cardamom') || clean.includes('elaichi') || clean.includes('saffron')) return INGREDIENT_CATALOG.cardamom;
  if (clean.includes('oil')) return INGREDIENT_CATALOG.oil;
  if (
    clean.includes('spice') ||
    clean.includes('masala') ||
    clean.includes('turmeric') ||
    clean.includes('cumin') ||
    clean.includes('coriander') ||
    clean.includes('ginger') ||
    clean.includes('salt') ||
    clean.includes('pepper') ||
    clean.includes('garam') ||
    clean.includes('curry')
  ) {
    return INGREDIENT_CATALOG.spices;
  }
  return {
    key: clean.replace(/[^a-z0-9]/g, '') || 'dish',
    name: nameOrKey || 'Ingredient',
    unit: 'pcs',
    category: 'Pantry & Spices',
    sprite: 'dish',
    expiryHours: 120,
  };
}
