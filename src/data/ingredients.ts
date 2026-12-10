export interface AlternativeSource {
  name: string;
  gramsPerCup: number;
  note: string;
  url?: string;
}

export type IngredientCategory =
  | 'flour'
  | 'sugar'
  | 'butter'
  | 'grain'
  | 'liquid'
  | 'sweetener'
  | 'oil'
  | 'dairy'
  | 'baking'
  | 'nuts'
  | 'produce';

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, string> = {
  flour: 'Flours & Starches',
  sugar: 'Sugars',
  sweetener: 'Syrups & Sweeteners',
  butter: 'Butter',
  oil: 'Oils & Fats',
  dairy: 'Dairy & Cheese',
  liquid: 'Liquids',
  grain: 'Rice, Oats & Grains',
  baking: 'Chocolate & Baking Essentials',
  nuts: 'Nuts, Seeds & Dried Fruit',
  produce: 'Fruit & Vegetable Purées'
};

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  state: string;
  gramsPerReferenceCup: number;
  referenceCupMl: number; // reference cup volume used by source (default: 236.588 US Customary)
  measurementMethod: string;
  primarySource: {
    name: string;
    url?: string;
    publicationOrRecord?: string;
  };
  alternativeSources?: AlternativeSource[];
  confidence: 'high' | 'medium_pinned' | 'provisional';
  aliases: string[];
  stickEquivalentGrams?: number; // e.g. butter stick = 113.5g
  tablespoonEquivalentGrams?: number; // e.g. honey tbsp = 21g
  notes: string;
  metaDescription: string;
}

export const INGREDIENTS: Ingredient[] = [
  {
    id: 'flour',
    name: 'All-Purpose Flour',
    category: 'flour',
    state: 'Dry, spooned and leveled',
    gramsPerReferenceCup: 120,
    referenceCupMl: 236.588,
    measurementMethod: 'Fluffed, spooned gently into cup, and leveled with a straight edge',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart'
    },
    confidence: 'high',
    aliases: ['ap flour', 'white flour', 'plain flour', 'all purpose flour'],
    notes: 'Flour density varies greatly with technique. Dipping a measuring cup directly into a flour bag packs it down, resulting in up to 140g per cup.',
    metaDescription: 'Convert flour grams to cups with a source-backed 120g/cup reference (King Arthur Baking). Includes practical kitchen fractions and spooning tips.'
  },
  {
    id: 'sugar',
    name: 'Granulated White Sugar',
    category: 'sugar',
    state: 'Granulated, dry',
    gramsPerReferenceCup: 198,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured or scooped and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart'
    },
    confidence: 'high',
    aliases: ['white sugar', 'table sugar', 'granulated sugar', 'sugar'],
    notes: 'Granulated sugar has a consistent density because crystals do not pack or compress significantly.',
    metaDescription: 'Convert granulated white sugar grams to cups using source-backed weights. Get precise decimal cups, kitchen fractions, and quick baking charts.'
  },
  {
    id: 'butter',
    name: 'Butter',
    category: 'butter',
    state: 'Solid / softened (standard stick)',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Packed solid into cup or measured by stick',
    primarySource: {
      name: "Land O'Lakes",
      url: 'https://www.landolakes.com/kitchen-reference/measurements-abbreviations/',
      publicationOrRecord: 'Specific butter conversion table, 1 cup = 227g (2 sticks)'
    },
    confidence: 'high',
    aliases: ['unsalted butter', 'salted butter', 'butter stick'],
    stickEquivalentGrams: 113.5,
    notes: '1 cup of butter equals 2 standard US sticks (8 tablespoons or 227g). 1 stick equals 1/2 cup (113.5g).',
    metaDescription: 'Convert butter grams to cups, sticks, and tablespoons. Source-backed at 227g per cup (113.5g per stick) for precise baking.'
  },
  {
    id: 'brown-sugar',
    name: 'Brown Sugar (Packed)',
    category: 'sugar',
    state: 'Firmly packed',
    gramsPerReferenceCup: 213,
    referenceCupMl: 236.588,
    measurementMethod: 'Firmly packed into measuring cup until it holds its shape',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart'
    },
    confidence: 'high',
    aliases: ['light brown sugar', 'dark brown sugar', 'packed brown sugar'],
    notes: 'Standard baking recipes specify packed brown sugar. If your recipe calls for unpacked brown sugar, density is lower.',
    metaDescription: 'Convert packed brown sugar grams to cups with a source-backed 213g reference weight. Exposes packed vs loose preparation state.'
  },
  {
    id: 'powdered-sugar',
    name: 'Powdered / Confectioners\' Sugar',
    category: 'sugar',
    state: 'Unsifted',
    gramsPerReferenceCup: 113,
    referenceCupMl: 236.588,
    measurementMethod: 'Lightly spooned into cup unsifted',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart'
    },
    confidence: 'high',
    aliases: ['icing sugar', 'confectioners sugar', '10x sugar', 'powdered sugar'],
    notes: 'Always verify if a recipe asks to measure powdered sugar before or after sifting.',
    metaDescription: 'Convert powdered sugar (icing sugar) grams to cups with clear unsifted (113g/cup) source-backed reference weights.'
  },
  {
    id: 'oats',
    name: 'Rolled Oats',
    category: 'grain',
    state: 'Dry old-fashioned or quick-cooking oats',
    gramsPerReferenceCup: 89,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped gently and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Oats: old-fashioned or quick-cooking)'
    },
    alternativeSources: [
      {
        name: 'King Arthur Branded Rolled Oats',
        gramsPerCup: 113,
        note: 'Branded King Arthur Rolled Oats product is listed separately at 113g per cup.',
        url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart'
      }
    ],
    confidence: 'high',
    aliases: ['old fashioned oats', 'rolled oats', 'oatmeal', 'quick oats'],
    notes: 'Generic dry oat reference of 89g per cup. Steel-cut oats are much denser (approx 176g/cup).',
    metaDescription: 'Convert rolled oats grams to cups with source-backed references (King Arthur 89g standard). Get practical baking fractions.'
  },
  {
    id: 'rice',
    name: 'Uncooked White Rice',
    category: 'grain',
    state: 'Raw, regular long-grain white rice',
    gramsPerReferenceCup: 185,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry (USDA 1 cup reference)',
    primarySource: {
      name: 'USDA Home and Garden Bulletin 72 (Nutritive Value of Foods)',
      url: 'https://www.ars.usda.gov/ARSUserFiles/oc/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf#page=56',
      publicationOrRecord: 'Printed p. 50, food 635 (White, long grain, regular, raw)'
    },
    confidence: 'high',
    aliases: ['white rice', 'raw rice', 'jasmine rice', 'basmati rice', 'dry rice'],
    notes: '1 cup of uncooked white rice yields approximately 3 cups of cooked rice. Cooked rice density differs significantly.',
    metaDescription: 'Convert uncooked white rice grams to cups with dry state clearly identified. See common recipe conversion tables.'
  },
  {
    id: 'honey',
    name: 'Honey',
    category: 'sweetener',
    state: 'Strained or extracted honey',
    gramsPerReferenceCup: 339,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (USDA 1 cup reference)',
    primarySource: {
      name: 'USDA Home and Garden Bulletin 72 (Nutritive Value of Foods)',
      url: 'https://www.ars.usda.gov/ARSUserFiles/oc/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf#page=80',
      publicationOrRecord: 'Printed p. 74, food 1005 (Honey, strained or extracted, 1 cup)'
    },
    confidence: 'high',
    aliases: ['pure honey', 'raw honey', 'liquid honey'],
    tablespoonEquivalentGrams: 21,
    notes: 'Honey is a dense viscous liquid. 1 cup weighs 339 grams based on USDA HG72.',
    metaDescription: 'Convert honey grams to cups, tablespoons, and teaspoons. Source-backed at 339g/cup (USDA HG72) for sticky ingredient accuracy.'
  },
  {
    id: 'oil',
    name: 'Olive Oil',
    category: 'oil',
    state: 'Olive oil; not every cooking oil',
    gramsPerReferenceCup: 216,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (USDA 1 cup reference)',
    primarySource: {
      name: 'USDA Home and Garden Bulletin 72 (Nutritive Value of Foods)',
      url: 'https://www.ars.usda.gov/ARSUserFiles/oc/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf#page=30',
      publicationOrRecord: 'Printed p. 24, food 175 (Olive oil, 1 cup)'
    },
    confidence: 'high',
    aliases: ['olive oil', 'extra virgin olive oil', 'evoo'],
    notes: 'Olive oil reference weight from USDA HG72 (216g per US cup). Does not represent every cooking oil.',
    metaDescription: 'Convert olive oil grams to cups and tablespoons with USDA reference values (216g per US cup).'
  },
  {
    id: 'milk',
    name: 'Whole Milk',
    category: 'liquid',
    state: 'Fluid whole milk, 3.3% fat',
    gramsPerReferenceCup: 244,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (USDA 1 cup reference)',
    primarySource: {
      name: 'USDA Home and Garden Bulletin 72 (Nutritive Value of Foods)',
      url: 'https://www.ars.usda.gov/ARSUserFiles/oc/np/NutritiveValueofFoods/NutritiveValueofFoods.pdf#page=26',
      publicationOrRecord: 'Printed p. 20, food 118 (Fluid whole milk, 1 cup)'
    },
    confidence: 'high',
    aliases: ['whole milk', 'fresh milk', 'milk', 'dairy milk', 'full cream milk'],
    notes: 'Whole milk reference from USDA HG72 (3.3% fat, 244g per US cup). Does not describe condensed, evaporated or plant-based milks.',
    metaDescription: 'Convert whole milk grams to cups with USDA reference values (244g per US cup).'
  },

  // --- Flours & Starches ---
  {
    id: 'bread-flour',
    name: 'Bread Flour',
    category: 'flour',
    state: 'Dry, spooned and leveled',
    gramsPerReferenceCup: 120,
    referenceCupMl: 236.588,
    measurementMethod: 'Fluffed, spooned gently into cup, and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Bread Flour, 1 cup = 120g)'
    },
    confidence: 'high',
    aliases: ['strong flour', 'high protein flour', 'artisan bread flour'],
    notes: 'King Arthur lists unbleached bread flour at 120g per US cup when spooned and leveled, matching its all-purpose flour baseline.',
    metaDescription: 'Convert bread flour grams to cups using King Arthur Baking reference (120g per US cup).'
  },
  {
    id: 'cake-flour',
    name: 'Cake Flour',
    category: 'flour',
    state: 'Unbleached, spooned and leveled',
    gramsPerReferenceCup: 120,
    referenceCupMl: 236.588,
    measurementMethod: 'Fluffed, spooned gently into cup, and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Unbleached Cake Flour, 1 cup = 120g)'
    },
    confidence: 'high',
    aliases: ['pastry flour', 'soft flour', 'unbleached cake flour'],
    notes: 'King Arthur lists unbleached cake flour at 120g per cup; bleached or pre-sifted cake flours in other charts can weigh closer to 100-114g.',
    metaDescription: 'Convert cake flour grams to cups using King Arthur Baking reference (120g per US cup).'
  },
  {
    id: 'whole-wheat-flour',
    name: 'Whole Wheat Flour',
    category: 'flour',
    state: 'Dry, spooned and leveled',
    gramsPerReferenceCup: 113,
    referenceCupMl: 236.588,
    measurementMethod: 'Fluffed, spooned gently into cup, and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Premium 100% Whole Wheat Flour, 1 cup = 113g)'
    },
    confidence: 'high',
    aliases: ['wholemeal flour', 'whole grain flour', 'atta', 'wheat flour'],
    notes: 'Bran flakes keep whole wheat flour slightly lighter per spooned cup (113g) than white all-purpose flour (120g).',
    metaDescription: 'Convert whole wheat flour grams to cups using King Arthur Baking reference (113g per US cup).'
  },
  {
    id: 'self-rising-flour',
    name: 'Self-Rising Flour',
    category: 'flour',
    state: 'Dry, spooned and leveled',
    gramsPerReferenceCup: 113,
    referenceCupMl: 236.588,
    measurementMethod: 'Fluffed, spooned gently into cup, and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Self-Rising Flour, 1 cup = 113g)'
    },
    confidence: 'high',
    aliases: ['self raising flour', 'self-raising flour', 'self rising'],
    notes: 'Milled from softer winter wheat with leavening and salt blended in, weighing 113g per US cup.',
    metaDescription: 'Convert self-rising flour grams to cups using King Arthur Baking reference (113g per US cup).'
  },
  {
    id: 'almond-flour',
    name: 'Almond Flour',
    category: 'flour',
    state: 'Finely ground blanched almonds, unsifted',
    gramsPerReferenceCup: 96,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned gently into cup and leveled without packing',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Almond Flour, 1 cup = 96g)'
    },
    confidence: 'high',
    aliases: ['almond meal', 'ground almonds', 'blanched almond flour'],
    notes: 'Do not pack almond flour into the cup unless your recipe specifies packed almond meal.',
    metaDescription: 'Convert almond flour grams to cups using King Arthur Baking reference (96g per US cup).'
  },
  {
    id: 'coconut-flour',
    name: 'Coconut Flour',
    category: 'flour',
    state: 'Dry, spooned and leveled',
    gramsPerReferenceCup: 128,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled without pressing',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Coconut Flour, 1 cup = 128g)'
    },
    confidence: 'high',
    aliases: ['dried coconut flour', 'organic coconut flour'],
    notes: 'Coconut flour absorbs far more liquid than wheat flour, so weigh it on a scale when baking gluten-free recipes.',
    metaDescription: 'Convert coconut flour grams to cups using King Arthur Baking reference (128g per US cup).'
  },
  {
    id: 'oat-flour',
    name: 'Oat Flour',
    category: 'flour',
    state: 'Finely ground dry oats',
    gramsPerReferenceCup: 92,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned gently into cup and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Oat Flour, 1 cup = 92g)'
    },
    confidence: 'high',
    aliases: ['ground oats', 'whole oat flour'],
    notes: 'Homemade oat flour blended from rolled oats may pack slightly heavier than commercial stone-ground oat flour.',
    metaDescription: 'Convert oat flour grams to cups using King Arthur Baking reference (92g per US cup).'
  },
  {
    id: 'rice-flour',
    name: 'White Rice Flour',
    category: 'flour',
    state: 'Finely milled white rice',
    gramsPerReferenceCup: 142,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (White Rice Flour, 1 cup = 142g)'
    },
    confidence: 'high',
    aliases: ['rice flour', 'white rice flour'],
    notes: 'Rice flour is noticeably denser than wheat flour (142g vs 120g per cup).',
    metaDescription: 'Convert white rice flour grams to cups using King Arthur Baking reference (142g per US cup).'
  },
  {
    id: 'rye-flour',
    name: 'Rye Flour',
    category: 'flour',
    state: 'Medium or dark rye, spooned and leveled',
    gramsPerReferenceCup: 103,
    referenceCupMl: 236.588,
    measurementMethod: 'Fluffed, spooned into cup, and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Rye Flour, 1 cup = 103g)'
    },
    confidence: 'high',
    aliases: ['dark rye flour', 'medium rye flour', 'light rye'],
    notes: 'Rye flour is lighter by volume than bread flour at 103g per US cup.',
    metaDescription: 'Convert rye flour grams to cups using King Arthur Baking reference (103g per US cup).'
  },
  {
    id: 'semolina-flour',
    name: 'Semolina Flour',
    category: 'flour',
    state: 'Coarse durum wheat semolina',
    gramsPerReferenceCup: 163,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Semolina Flour, 1 cup = 163g)'
    },
    confidence: 'high',
    aliases: ['semolina', 'durum semolina', 'sooji', 'rava'],
    notes: 'Coarse durum particles settle tightly, making semolina much heavier per cup than all-purpose flour.',
    metaDescription: 'Convert semolina flour grams to cups using King Arthur Baking reference (163g per US cup).'
  },
  {
    id: 'cornstarch',
    name: 'Cornstarch (Cornflour)',
    category: 'flour',
    state: 'Dry fine starch, leveled',
    gramsPerReferenceCup: 112,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned gently into cup and leveled (scaled from 1/4 cup = 28g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Cornstarch, 1/4 cup = 28g; scaled 4x to 112g/cup)'
    },
    confidence: 'high',
    aliases: ['cornflour', 'corn starch', 'maize starch'],
    tablespoonEquivalentGrams: 7,
    notes: 'Derived directly from King Arthur\'s 28g per 1/4 cup listing (112g per cup, ~7g per tablespoon). Called cornflour in the UK and Australia.',
    metaDescription: 'Convert cornstarch (cornflour) grams to cups and tablespoons using King Arthur Baking reference (112g per US cup).'
  },

  // --- Sugars & Sweeteners ---
  {
    id: 'caster-sugar',
    name: 'Caster / Superfine Sugar',
    category: 'sugar',
    state: 'Fine granulated white crystals',
    gramsPerReferenceCup: 190,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Baker\'s Special / Superfine Sugar, 1 cup = 190g)'
    },
    confidence: 'high',
    aliases: ['castor sugar', 'superfine sugar', 'bakers sugar', 'bakers special sugar'],
    notes: 'King Arthur lists Baker\'s Special (superfine/caster) sugar at 190g per US cup, slightly lighter than standard granulated sugar (198g).',
    metaDescription: 'Convert caster sugar (superfine sugar) grams to cups using King Arthur Baking reference (190g per US cup).'
  },
  {
    id: 'coconut-sugar',
    name: 'Coconut Sugar',
    category: 'sugar',
    state: 'Dry granulated palm/coconut sugar',
    gramsPerReferenceCup: 154,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled (scaled from 1/2 cup = 77g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Coconut Sugar, 1/2 cup = 77g; scaled 2x to 154g/cup)'
    },
    confidence: 'high',
    aliases: ['coconut palm sugar', 'palm sugar'],
    notes: 'Derived from King Arthur\'s 77g per 1/2 cup entry (154g per US cup). Lighter than packed brown sugar.',
    metaDescription: 'Convert coconut sugar grams to cups using King Arthur Baking reference (154g per US cup).'
  },
  {
    id: 'maple-syrup',
    name: 'Maple Syrup',
    category: 'sweetener',
    state: 'Pure liquid maple syrup',
    gramsPerReferenceCup: 312,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (scaled from 1/2 cup = 156g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Maple Syrup, 1/2 cup = 156g; scaled 2x to 312g/cup)'
    },
    confidence: 'high',
    aliases: ['pure maple syrup', 'pancake syrup'],
    notes: 'Derived from King Arthur\'s 156g per 1/2 cup listing (312g per US cup). Less dense than honey (339g).',
    metaDescription: 'Convert maple syrup grams to cups using King Arthur Baking reference (312g per US cup).'
  },
  {
    id: 'molasses',
    name: 'Molasses',
    category: 'sweetener',
    state: 'Viscous liquid molasses',
    gramsPerReferenceCup: 340,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (scaled from 1/4 cup = 85g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Molasses, 1/4 cup = 85g; scaled 4x to 340g/cup)'
    },
    confidence: 'high',
    aliases: ['blackstrap molasses', 'treacle', 'dark molasses'],
    notes: 'Derived from King Arthur\'s 85g per 1/4 cup entry (340g per US cup). Scrape the cup thoroughly after pouring.',
    metaDescription: 'Convert molasses grams to cups using King Arthur Baking reference (340g per US cup).'
  },
  {
    id: 'corn-syrup',
    name: 'Corn Syrup',
    category: 'sweetener',
    state: 'Light or dark liquid corn syrup',
    gramsPerReferenceCup: 312,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Corn Syrup, 1 cup = 312g)'
    },
    confidence: 'high',
    aliases: ['light corn syrup', 'dark corn syrup', 'golden syrup'],
    notes: 'King Arthur lists corn syrup at 312g per US cup (11 oz).',
    metaDescription: 'Convert corn syrup grams to cups using King Arthur Baking reference (312g per US cup).'
  },

  // --- Oils & Fats ---
  {
    id: 'vegetable-oil',
    name: 'Vegetable / Canola Oil',
    category: 'oil',
    state: 'Liquid neutral cooking oil',
    gramsPerReferenceCup: 218,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (USDA 1 cup reference)',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Oil, vegetable / canola, 1 cup = 218g'
    },
    confidence: 'high',
    aliases: ['canola oil', 'sunflower oil', 'corn oil', 'neutral oil', 'cooking oil', 'salad oil'],
    notes: 'Neutral vegetable and canola oils weigh approximately 218g per US cup (about 0.92 g/mL), slightly lighter than water (236.6g).',
    metaDescription: 'Convert vegetable and canola oil grams to cups using USDA FoodData Central reference (218g per US cup).'
  },
  {
    id: 'coconut-oil',
    name: 'Coconut Oil',
    category: 'oil',
    state: 'Melted / liquid coconut oil',
    gramsPerReferenceCup: 218,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure (melted state)',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Oil, coconut, 1 cup = 218g'
    },
    confidence: 'high',
    aliases: ['virgin coconut oil', 'melted coconut oil'],
    notes: 'Applies to liquid/melted coconut oil (218g per US cup). Solid scooped coconut oil can trap small air pockets.',
    metaDescription: 'Convert coconut oil grams to cups using USDA FoodData Central reference (218g per US cup melted).'
  },
  {
    id: 'mayonnaise',
    name: 'Mayonnaise',
    category: 'oil',
    state: 'Standard creamy mayonnaise',
    gramsPerReferenceCup: 226,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled (scaled from 1/2 cup = 113g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Mayonnaise, 1/2 cup = 113g; scaled 2x to 226g/cup)'
    },
    confidence: 'high',
    aliases: ['mayo', 'real mayonnaise'],
    notes: 'Derived from King Arthur\'s 113g per 1/2 cup entry (226g per US cup).',
    metaDescription: 'Convert mayonnaise grams to cups using King Arthur Baking reference (226g per US cup).'
  },

  // --- Liquids & Dairy ---
  {
    id: 'water',
    name: 'Water',
    category: 'liquid',
    state: 'Room-temperature liquid water',
    gramsPerReferenceCup: 236.6,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure at eye level',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Beverages, water, tap (1.00 g/mL; 1 US cup = 236.6g)'
    },
    alternativeSources: [
      {
        name: 'King Arthur Baking (8 oz Cup Convention)',
        gramsPerCup: 227,
        note: 'King Arthur\'s baking chart lists 1 cup of water at 227g (8 oz weight convention).',
        url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart'
      }
    ],
    confidence: 'high',
    aliases: ['tap water', 'warm water', 'cold water', 'boiling water'],
    notes: 'Physically, 1 mL of pure water weighs about 1 gram, so 1 US Customary cup (236.6 mL) weighs 236.6g and 1 Metric cup (250 mL) weighs 250g.',
    metaDescription: 'Convert water grams to cups using physical density (236.6g per US cup; 250g per Metric cup).'
  },
  {
    id: 'plain-yogurt',
    name: 'Plain Yogurt',
    category: 'dairy',
    state: 'Regular unstrained plain yogurt',
    gramsPerReferenceCup: 245,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned and leveled in measuring cup',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Yogurt, plain, 1 cup = 245g'
    },
    alternativeSources: [
      {
        name: 'King Arthur Baking (Dairy Convention)',
        gramsPerCup: 227,
        note: 'King Arthur\'s baking chart groups yogurt at 227g per cup (8 oz).',
        url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart'
      }
    ],
    confidence: 'high',
    aliases: ['yogurt', 'yoghurt', 'natural yogurt', 'curd', 'dahi'],
    notes: 'USDA FoodData Central lists plain yogurt at 245g per US cup; some baking charts use 227g (8 oz).',
    metaDescription: 'Convert plain yogurt grams to cups using USDA FoodData Central (245g per US cup) with King Arthur comparison.'
  },
  {
    id: 'greek-yogurt',
    name: 'Greek Yogurt',
    category: 'dairy',
    state: 'Thick strained plain Greek yogurt',
    gramsPerReferenceCup: 245,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup without air gaps',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Yogurt, Greek, plain, 1 cup = 245g'
    },
    confidence: 'high',
    aliases: ['greek yoghurt', 'strained yogurt'],
    notes: 'Thick strained yogurt can trap air pockets in a cup, so press gently or weigh on a scale for consistent baking.',
    metaDescription: 'Convert Greek yogurt grams to cups using USDA FoodData Central reference (245g per US cup).'
  },
  {
    id: 'heavy-cream',
    name: 'Heavy Cream',
    category: 'dairy',
    state: 'Liquid heavy whipping cream (unwhipped)',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Heavy Cream / Light Cream / Half & Half, 1 cup = 227g)'
    },
    confidence: 'high',
    aliases: ['whipping cream', 'heavy whipping cream', 'double cream', 'half and half'],
    notes: 'Applies to liquid unwhipped cream (227g per cup). Whipped cream weighs roughly half as much per cup because of whipped air.',
    metaDescription: 'Convert heavy cream grams to cups using King Arthur Baking reference (227g per US cup).'
  },
  {
    id: 'buttermilk',
    name: 'Buttermilk',
    category: 'dairy',
    state: 'Cultured fluid buttermilk',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured liquid measure',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Buttermilk, 1 cup = 227g)'
    },
    confidence: 'high',
    aliases: ['cultured buttermilk'],
    notes: 'King Arthur lists buttermilk at 227g (8 oz) per US cup; USDA lists cultured buttermilk slightly higher around 245g.',
    metaDescription: 'Convert buttermilk grams to cups using King Arthur Baking reference (227g per US cup).'
  },
  {
    id: 'sour-cream',
    name: 'Sour Cream',
    category: 'dairy',
    state: 'Cultured full-fat sour cream',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned and leveled in dry cup',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Sour Cream, 1 cup = 227g)'
    },
    confidence: 'high',
    aliases: ['creme fraiche', 'soured cream'],
    notes: 'King Arthur lists sour cream at 227g (8 oz) per US cup.',
    metaDescription: 'Convert sour cream grams to cups using King Arthur Baking reference (227g per US cup).'
  },
  {
    id: 'cream-cheese',
    name: 'Cream Cheese',
    category: 'dairy',
    state: 'Softened block cream cheese',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Packed solid into measuring cup (equals one 8 oz block)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Cream Cheese, 1 cup = 227g)'
    },
    confidence: 'high',
    aliases: ['philadelphia cream cheese', 'block cream cheese'],
    notes: 'One standard US 8 oz brick of cream cheese equals 1 cup (227g). Whipped tub cream cheese is lighter.',
    metaDescription: 'Convert cream cheese grams to cups using King Arthur Baking reference (227g per US cup / 8 oz block).'
  },
  {
    id: 'condensed-milk',
    name: 'Sweetened Condensed Milk',
    category: 'dairy',
    state: 'Thick canned sweetened condensed milk',
    gramsPerReferenceCup: 312,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured into cup and scraped clean (scaled from 1/4 cup = 78g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Sweetened Condensed Milk, 1/4 cup = 78g; scaled 4x to 312g/cup)'
    },
    confidence: 'high',
    aliases: ['condensed milk', 'sweetened milk'],
    notes: 'Derived from King Arthur\'s 78g per 1/4 cup entry (312g per US cup). Much heavier than fluid milk (244g) due to added sugar.',
    metaDescription: 'Convert sweetened condensed milk grams to cups using King Arthur Baking reference (312g per US cup).'
  },
  {
    id: 'powdered-milk',
    name: 'Powdered Whole Milk',
    category: 'dairy',
    state: 'Dry whole milk powder',
    gramsPerReferenceCup: 100,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned lightly and leveled (scaled from 1/2 cup = 50g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Dried Whole Milk, 1/2 cup = 50g; scaled 2x to 100g/cup)'
    },
    alternativeSources: [
      {
        name: 'King Arthur Nonfat Dry Milk',
        gramsPerCup: 112,
        note: 'Baker\'s Special Dry Milk (nonfat) is listed at 28g per 1/4 cup (112g/cup).',
        url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart'
      }
    ],
    confidence: 'high',
    aliases: ['dry milk', 'milk powder', 'dried milk', 'full cream powdered milk'],
    notes: 'Derived from King Arthur\'s 50g per 1/2 cup listing for dried whole milk (100g/cup). Nonfat dry milk is denser at 112g/cup.',
    metaDescription: 'Convert powdered milk grams to cups using King Arthur Baking reference (100g whole / 112g nonfat per US cup).'
  },
  {
    id: 'ricotta-cheese',
    name: 'Ricotta Cheese',
    category: 'dairy',
    state: 'Whole-milk ricotta, spooned',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Ricotta Cheese, 1 cup = 227g)'
    },
    confidence: 'high',
    aliases: ['ricotta'],
    notes: 'King Arthur lists ricotta cheese at 227g (8 oz) per US cup.',
    metaDescription: 'Convert ricotta cheese grams to cups using King Arthur Baking reference (227g per US cup).'
  },
  {
    id: 'parmesan-cheese',
    name: 'Grated Parmesan Cheese',
    category: 'dairy',
    state: 'Finely grated, unsifted',
    gramsPerReferenceCup: 100,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned loosely into cup (scaled from 1/2 cup = 50g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Parmesan Cheese, grated, 1/2 cup = 50g; scaled 2x to 100g/cup)'
    },
    confidence: 'high',
    aliases: ['parmesan', 'parmigiano reggiano', 'grated parmesan'],
    notes: 'Derived from King Arthur\'s 50g per 1/2 cup entry (100g per cup). Shaved or coarsely shredded parmesan holds more air and weighs less.',
    metaDescription: 'Convert grated parmesan cheese grams to cups using King Arthur Baking reference (100g per US cup).'
  },
  {
    id: 'shredded-cheese',
    name: 'Shredded Cheddar / Mozzarella',
    category: 'dairy',
    state: 'Loosely shredded hard/semi-hard cheese',
    gramsPerReferenceCup: 113,
    referenceCupMl: 236.588,
    measurementMethod: 'Placed loosely in cup without packing down',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Cheese, cheddar / mozzarella, shredded, 1 cup = 113g (4 oz)'
    },
    confidence: 'high',
    aliases: ['shredded cheese', 'grated cheese', 'cheddar', 'mozzarella'],
    notes: 'Loosely filled shredded cheese weighs roughly 113g (4 oz) per US cup. Pressing it down tightly can raise the weight past 135g.',
    metaDescription: 'Convert shredded cheddar or mozzarella cheese grams to cups using USDA reference (113g per US cup).'
  },

  // --- Rice, Oats & Grains ---
  {
    id: 'cooked-white-rice',
    name: 'Cooked White Rice',
    category: 'grain',
    state: 'Cooked, long-grain regular white rice',
    gramsPerReferenceCup: 158,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned loosely into measuring cup after cooking',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Rice, white, long-grain, regular, cooked, 1 cup = 158g'
    },
    confidence: 'high',
    aliases: ['cooked rice', 'steamed white rice', 'boiled rice'],
    notes: 'USDA FoodData Central lists 1 cup of cooked long-grain white rice at 158g (packed or short-grain sticky rice can weigh closer to 185-205g).',
    metaDescription: 'Convert cooked white rice grams to cups using USDA FoodData Central reference (158g per US cup).'
  },
  {
    id: 'cooked-brown-rice',
    name: 'Cooked Brown Rice',
    category: 'grain',
    state: 'Cooked, medium-grain brown rice',
    gramsPerReferenceCup: 195,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into measuring cup after cooking',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Rice, brown, medium-grain, cooked, 1 cup = 195g'
    },
    confidence: 'high',
    aliases: ['brown rice cooked', 'steamed brown rice'],
    notes: 'Cooked medium-grain brown rice weighs about 195g per US cup under USDA FoodData Central (long-grain cooked brown rice is ~202g).',
    metaDescription: 'Convert cooked brown rice grams to cups using USDA FoodData Central reference (195g per US cup).'
  },
  {
    id: 'steel-cut-oats',
    name: 'Steel-Cut Oats (Dry)',
    category: 'grain',
    state: 'Raw, uncooked steel-cut oats',
    gramsPerReferenceCup: 176,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Oats, steel-cut, uncooked, 1 cup = 176g'
    },
    confidence: 'high',
    aliases: ['irish oats', 'pinhead oats', 'steel cut oats'],
    notes: 'Steel-cut oats are chopped groats rather than rolled flakes, making 1 dry cup nearly twice as heavy (176g) as rolled oats (89g).',
    metaDescription: 'Convert dry steel-cut oats grams to cups using USDA FoodData Central reference (176g per US cup).'
  },
  {
    id: 'quinoa-raw',
    name: 'Uncooked Quinoa',
    category: 'grain',
    state: 'Dry whole quinoa grain',
    gramsPerReferenceCup: 177,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Quinoa, whole dry, 1 cup = 177g)'
    },
    confidence: 'high',
    aliases: ['quinoa', 'dry quinoa', 'raw quinoa'],
    notes: 'Applies to dry uncooked quinoa (177g per US cup). Cooked quinoa weighs about 184g per cup.',
    metaDescription: 'Convert uncooked quinoa grams to cups using King Arthur Baking reference (177g per US cup).'
  },
  {
    id: 'cornmeal',
    name: 'Yellow Cornmeal',
    category: 'grain',
    state: 'Dry medium/fine cornmeal',
    gramsPerReferenceCup: 156,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Cornmeal, yellow, 1 cup = 156g)'
    },
    confidence: 'high',
    aliases: ['polenta', 'corn meal', 'fine cornmeal'],
    notes: 'King Arthur lists yellow cornmeal at 156g per US cup; stone-ground whole cornmeal can weigh closer to 138g.',
    metaDescription: 'Convert yellow cornmeal and polenta grams to cups using King Arthur Baking reference (156g per US cup).'
  },
  {
    id: 'panko-breadcrumbs',
    name: 'Panko Breadcrumbs',
    category: 'grain',
    state: 'Dry flaky Japanese-style panko',
    gramsPerReferenceCup: 50,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured loosely without crushing flakes',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Breadcrumbs, Japanese Panko, 1 cup = 50g)'
    },
    confidence: 'high',
    aliases: ['panko', 'breadcrumbs', 'bread crumbs', 'japanese breadcrumbs'],
    notes: 'Light, airy panko flakes weigh only 50g per cup; fine dry traditional breadcrumbs weigh roughly twice as much (~108-113g).',
    metaDescription: 'Convert panko breadcrumbs grams to cups using King Arthur Baking reference (50g per US cup).'
  },

  // --- Baking Essentials & Chocolate ---
  {
    id: 'cocoa-powder',
    name: 'Unsweetened Cocoa Powder',
    category: 'baking',
    state: 'Natural or Dutch-process, spooned',
    gramsPerReferenceCup: 84,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled (scaled from 1/2 cup = 42g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Cocoa, unsweetened, 1/2 cup = 42g; scaled 2x to 84g/cup)'
    },
    confidence: 'high',
    aliases: ['cocoa', 'cacao powder', 'dutch process cocoa', 'baking cocoa'],
    notes: 'Derived from King Arthur\'s 42g per 1/2 cup entry (84g per US cup). Sift cocoa if your tin is lumpy before spooning.',
    metaDescription: 'Convert unsweetened cocoa powder grams to cups using King Arthur Baking reference (84g per US cup).'
  },
  {
    id: 'chocolate-chips',
    name: 'Chocolate Chips',
    category: 'baking',
    state: 'Standard semi-sweet morsels',
    gramsPerReferenceCup: 170,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured level into measuring cup',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Chocolate Chips, 1 cup = 170g / 6 oz)'
    },
    confidence: 'high',
    aliases: ['choc chips', 'semi-sweet chocolate chips', 'milk chocolate chips', 'dark chocolate chips'],
    notes: 'King Arthur lists 1 cup of chocolate chips at 170g (6 oz), half of a standard 12 oz bag.',
    metaDescription: 'Convert chocolate chips grams to cups using King Arthur Baking reference (170g per US cup).'
  },
  {
    id: 'baking-powder',
    name: 'Baking Powder',
    category: 'baking',
    state: 'Dry double-acting baking powder',
    gramsPerReferenceCup: 192,
    referenceCupMl: 236.588,
    measurementMethod: 'Leveled by teaspoon (4g per tsp; scaled 48x for cup model)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Baking Powder, 1 tsp = 4g)'
    },
    confidence: 'high',
    aliases: ['double acting baking powder'],
    tablespoonEquivalentGrams: 12,
    notes: 'Baking powder is measured in teaspoons (4g per tsp, 12g per tbsp); the cup figure (192g) scales that teaspoon rate for small gram inputs.',
    metaDescription: 'Convert baking powder grams to teaspoons and tablespoons using King Arthur Baking reference (4g per tsp).'
  },
  {
    id: 'baking-soda',
    name: 'Baking Soda',
    category: 'baking',
    state: 'Dry sodium bicarbonate',
    gramsPerReferenceCup: 288,
    referenceCupMl: 236.588,
    measurementMethod: 'Leveled by teaspoon (6g per tsp from 1/2 tsp = 3g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Baking Soda, 1/2 tsp = 3g; 6g/tsp)'
    },
    confidence: 'high',
    aliases: ['bicarbonate of soda', 'bicarb', 'bicarb soda'],
    tablespoonEquivalentGrams: 18,
    notes: 'Usually measured in teaspoons (6g per tsp, 3g per 1/2 tsp). The 288g/cup baseline scales that teaspoon weight cleanly for small gram amounts.',
    metaDescription: 'Convert baking soda grams to teaspoons using King Arthur Baking reference (3g per 1/2 tsp / 6g per tsp).'
  },
  {
    id: 'table-salt',
    name: 'Table Salt',
    category: 'baking',
    state: 'Fine iodized or plain table salt',
    gramsPerReferenceCup: 288,
    referenceCupMl: 236.588,
    measurementMethod: 'Leveled by tablespoon (18g per tbsp / 6g per tsp)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Salt, table, 1 tbsp = 18g; scaled 16x to 288g/cup)'
    },
    confidence: 'high',
    aliases: ['fine salt', 'salt', 'sea salt fine'],
    tablespoonEquivalentGrams: 18,
    notes: 'Fine table salt weighs 18g per tablespoon (6g per teaspoon). Coarse kosher salt is much lighter per spoon.',
    metaDescription: 'Convert table salt grams to teaspoons and tablespoons using King Arthur Baking reference (18g per tbsp).'
  },
  {
    id: 'kosher-salt-morton',
    name: 'Kosher Salt (Morton)',
    category: 'baking',
    state: 'Coarse flaked kosher salt (Morton)',
    gramsPerReferenceCup: 256,
    referenceCupMl: 236.588,
    measurementMethod: 'Leveled by tablespoon (16g per tbsp; Diamond Crystal is 8g/tbsp)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Morton Kosher Salt, 1 tbsp = 16g)'
    },
    alternativeSources: [
      {
        name: 'Diamond Crystal Kosher Salt',
        gramsPerCup: 128,
        note: 'Diamond Crystal kosher salt is half as dense at 8g per tbsp (128g/cup).',
        url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart'
      }
    ],
    confidence: 'high',
    aliases: ['kosher salt', 'morton kosher salt', 'coarse salt'],
    tablespoonEquivalentGrams: 16,
    notes: 'Morton kosher salt weighs 16g per tbsp (~5.3g per tsp). Diamond Crystal weighs half as much (8g per tbsp), so never swap them 1:1 by volume.',
    metaDescription: 'Convert kosher salt grams to teaspoons and tablespoons with Morton (16g/tbsp) and Diamond Crystal (8g/tbsp) comparison.'
  },
  {
    id: 'instant-yeast',
    name: 'Instant / Active Dry Yeast',
    category: 'baking',
    state: 'Dry granular yeast',
    gramsPerReferenceCup: 144,
    referenceCupMl: 236.588,
    measurementMethod: 'Leveled by teaspoon/tablespoon (9g per tbsp / 3g per tsp)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Yeast, instant, 1 tbsp = 9g / 2.25 tsp = 7g)'
    },
    confidence: 'high',
    aliases: ['dry yeast', 'yeast', 'active dry yeast', 'rapid rise yeast'],
    tablespoonEquivalentGrams: 9,
    notes: 'One standard 1/4 oz yeast packet (2 1/4 teaspoons) weighs 7g; 1 level tablespoon weighs 9g.',
    metaDescription: 'Convert dry yeast grams to teaspoons and tablespoons using King Arthur Baking reference (9g per tbsp / 7g per packet).'
  },

  // --- Nuts, Seeds & Dried Fruit ---
  {
    id: 'peanut-butter',
    name: 'Peanut Butter',
    category: 'nuts',
    state: 'Smooth or creamy commercial peanut butter',
    gramsPerReferenceCup: 270,
    referenceCupMl: 236.588,
    measurementMethod: 'Packed level into dry cup (scaled from 1/2 cup = 135g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Peanut Butter, 1/2 cup = 135g; scaled 2x to 270g/cup)'
    },
    confidence: 'high',
    aliases: ['creamy peanut butter', 'nut butter', 'almond butter'],
    notes: 'Derived from King Arthur\'s 135g per 1/2 cup listing (270g per US cup). Stir natural oil-separated peanut butter before measuring.',
    metaDescription: 'Convert peanut butter grams to cups using King Arthur Baking reference (270g per US cup).'
  },
  {
    id: 'almonds-whole',
    name: 'Whole Almonds',
    category: 'nuts',
    state: 'Whole unblanched raw or roasted almonds',
    gramsPerReferenceCup: 142,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped loosely into measuring cup',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Almonds, whole unblanched, 1 cup = 142g)'
    },
    confidence: 'high',
    aliases: ['almonds', 'raw almonds', 'whole almonds'],
    notes: 'Applies to whole almonds (142g/cup). Sliced almonds pack lighter (~86g/cup), while slivered almonds are ~114g/cup.',
    metaDescription: 'Convert whole almonds grams to cups using King Arthur Baking reference (142g per US cup).'
  },
  {
    id: 'walnuts-chopped',
    name: 'Chopped Walnuts',
    category: 'nuts',
    state: 'Coarsely chopped walnut pieces',
    gramsPerReferenceCup: 113,
    referenceCupMl: 236.588,
    measurementMethod: 'Measured loosely in dry cup',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Walnuts, chopped, 1 cup = 113g / 4 oz)'
    },
    confidence: 'high',
    aliases: ['walnuts', 'walnut pieces', 'chopped nuts', 'pecans'],
    notes: 'Chopped walnuts weigh about 113g (4 oz) per US cup; walnut halves leave larger air gaps and weigh slightly less (~99g/cup).',
    metaDescription: 'Convert chopped walnuts grams to cups using King Arthur Baking reference (113g per US cup).'
  },
  {
    id: 'raisins',
    name: 'Raisins (Loose)',
    category: 'nuts',
    state: 'Loose dried raisins (unpacked)',
    gramsPerReferenceCup: 149,
    referenceCupMl: 236.588,
    measurementMethod: 'Poured loosely into cup without pressing',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Raisins, loose, 1 cup = 149g)'
    },
    alternativeSources: [
      {
        name: 'King Arthur Packed Raisins',
        gramsPerCup: 170,
        note: 'Packed raisins are listed at 85g per 1/2 cup (170g per cup).',
        url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart'
      }
    ],
    confidence: 'high',
    aliases: ['sultanas', 'dried raisins', 'dried fruit'],
    notes: 'Loose raisins weigh 149g per US cup; pressing them down firmly raises the cup weight to 170g.',
    metaDescription: 'Convert raisins grams to cups using King Arthur Baking reference (149g loose / 170g packed per US cup).'
  },
  {
    id: 'shredded-coconut',
    name: 'Shredded Sweetened Coconut',
    category: 'nuts',
    state: 'Flaked / shredded sweetened coconut',
    gramsPerReferenceCup: 85,
    referenceCupMl: 236.588,
    measurementMethod: 'Measured loosely without packing',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Coconut, sweetened shredded, 1 cup = 85g / 3 oz)'
    },
    confidence: 'high',
    aliases: ['desiccated coconut', 'coconut flakes', 'shredded coconut'],
    notes: 'Sweetened shredded coconut weighs 85g (3 oz) per cup; unsweetened finely grated desiccated coconut can weigh slightly more.',
    metaDescription: 'Convert shredded coconut grams to cups using King Arthur Baking reference (85g per US cup).'
  },
  {
    id: 'chia-seeds',
    name: 'Chia Seeds',
    category: 'nuts',
    state: 'Whole dry chia seeds',
    gramsPerReferenceCup: 148,
    referenceCupMl: 236.588,
    measurementMethod: 'Scooped and leveled dry (scaled from 1/4 cup = 37g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Chia seeds, 1/4 cup = 37g; scaled 4x to 148g/cup)'
    },
    confidence: 'high',
    aliases: ['chia'],
    notes: 'Derived from King Arthur\'s 37g per 1/4 cup listing (148g per US cup, ~9.3g per tablespoon).',
    metaDescription: 'Convert chia seeds grams to cups and tablespoons using King Arthur Baking reference (148g per US cup).'
  },
  {
    id: 'flax-meal',
    name: 'Ground Flaxseed Meal',
    category: 'nuts',
    state: 'Finely ground flax meal',
    gramsPerReferenceCup: 100,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned and leveled (scaled from 1/2 cup = 50g)',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Flax meal, 1/2 cup = 50g; scaled 2x to 100g/cup)'
    },
    confidence: 'high',
    aliases: ['flaxseed meal', 'ground flax', 'linseed meal', 'flaxseed'],
    notes: 'Derived from King Arthur\'s 50g per 1/2 cup entry (100g/cup). Whole unground flaxseeds are denser (~140g/cup).',
    metaDescription: 'Convert ground flaxseed meal grams to cups using King Arthur Baking reference (100g per US cup).'
  },

  // --- Fruit & Vegetable Purees ---
  {
    id: 'pumpkin-puree',
    name: 'Pumpkin Purée',
    category: 'produce',
    state: 'Canned solid-pack pumpkin purée',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Pumpkin purée, 1 cup = 227g / 8 oz)'
    },
    confidence: 'high',
    aliases: ['canned pumpkin', 'pumpkin puree'],
    notes: 'King Arthur lists canned pumpkin purée at 227g (8 oz) per US cup; thinner homemade purée may weigh closer to 245g.',
    metaDescription: 'Convert pumpkin puree grams to cups using King Arthur Baking reference (227g per US cup).'
  },
  {
    id: 'mashed-banana',
    name: 'Mashed Banana',
    category: 'produce',
    state: 'Ripe mashed banana',
    gramsPerReferenceCup: 227,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled',
    primarySource: {
      name: 'King Arthur Baking Company',
      url: 'https://www.kingarthurbaking.com/learn/ingredient-weight-chart',
      publicationOrRecord: 'Official Ingredient Weight Chart (Mashed banana, 1 cup = 227g / 8 oz)'
    },
    confidence: 'high',
    aliases: ['banana puree', 'banana mashed'],
    notes: '1 cup of mashed ripe banana weighs about 227g (roughly 2 medium bananas).',
    metaDescription: 'Convert mashed banana grams to cups using King Arthur Baking reference (227g per US cup).'
  },
  {
    id: 'applesauce',
    name: 'Applesauce (Unsweetened)',
    category: 'produce',
    state: 'Smooth canned or jarred applesauce',
    gramsPerReferenceCup: 255,
    referenceCupMl: 236.588,
    measurementMethod: 'Spooned into cup and leveled',
    primarySource: {
      name: 'USDA FoodData Central',
      url: 'https://fdc.nal.usda.gov/',
      publicationOrRecord: 'Applesauce, canned, unsweetened, 1 cup = 255g'
    },
    confidence: 'high',
    aliases: ['apple sauce', 'apple puree'],
    notes: 'USDA FoodData Central lists unsweetened applesauce at 255g per US cup (sweetened varieties may be slightly denser).',
    metaDescription: 'Convert applesauce grams to cups using USDA FoodData Central reference (255g per US cup).'
  }
];

// O(1) Map index — built once at module load, zero per-call cost.
const INGREDIENT_MAP = new Map<string, Ingredient>(
  INGREDIENTS.map(ing => [ing.id, ing])
);

export function getIngredientById(id: string): Ingredient | undefined {
  return INGREDIENT_MAP.get(id);
}

export function searchIngredients(query: string): Ingredient[] {
  const cleanQuery = query.trim().toLowerCase().slice(0, 200); // guard against pathological strings
  if (!cleanQuery) return INGREDIENTS;
  return INGREDIENTS.filter(item =>
    item.name.toLowerCase().includes(cleanQuery) ||
    item.state.toLowerCase().includes(cleanQuery) ||
    item.category.toLowerCase().includes(cleanQuery) ||
    item.aliases.some(alias => alias.toLowerCase().includes(cleanQuery))
  );
}
