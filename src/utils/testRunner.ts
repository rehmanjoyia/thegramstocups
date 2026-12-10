import { INGREDIENTS, getIngredientById, searchIngredients } from '../data/ingredients.ts';
import { CUP_STANDARDS } from '../data/cupStandards.ts';
import { convertGramsToCups, convertCupsToGrams, compareAcrossCupStandards, scaleRecipeItem, formatCupDecimal, formatGramDecimal } from './converter.ts';

function runTests() {
  console.log('--- STARTING CONVERSION ENGINE UNIT TESTS ---\n');
  let passed = 0;
  let total = 0;

  function assert(condition: boolean, testName: string) {
    total++;
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
    }
  }

  const flour = getIngredientById('flour')!;
  const butter = getIngredientById('butter')!;
  const brownSugar = getIngredientById('brown-sugar')!;
  const powderedSugar = getIngredientById('powdered-sugar')!;
  const honey = getIngredientById('honey')!;
  const rice = getIngredientById('rice')!;

  // Test 1: 120g All-Purpose Flour = 1 US Customary Cup
  const flour120 = convertGramsToCups(120, flour, CUP_STANDARDS.us_customary);
  assert(flour120.cups === 1, '120g flour = 1 US Customary Cup');
  assert(flour120.decimalCupsFormatted === '1', '120g flour decimal formatted is "1"');

  // Test 2: 100g Flour = 0.83 US Customary Cups & Practical measure
  const flour100 = convertGramsToCups(100, flour, CUP_STANDARDS.us_customary);
  assert(Math.abs(flour100.cups - 0.83333) < 0.001, '100g flour internal precision = 0.8333 cups');
  assert(flour100.decimalCupsFormatted === '0.83', '100g flour decimal formatted is "0.83"');
  assert(flour100.practicalMeasure.includes('¾ cup'), '100g flour practical measure includes "¾ cup"');

  // Test 3: Reverse Identity (100g -> cups -> grams)
  const cups100 = flour100.cups;
  const backToGrams = convertCupsToGrams(cups100, flour, CUP_STANDARDS.us_customary);
  assert(Math.abs(backToGrams - 100) < 0.1, 'Reverse identity 100g -> cups -> 100g');

  // Test 4: Cup standard scaling (120g flour in Metric Cup 250mL)
  const flourMetric = convertGramsToCups(120, flour, CUP_STANDARDS.metric);
  assert(Math.abs(flourMetric.cups - (236.588 / 250)) < 0.001, '120g flour in Metric Cup = 0.946 cups');

  // Test 5: Butter sticks calculation (227g = 1 cup / 2 sticks, 113.5g = 1 stick)
  const butter227 = convertGramsToCups(227, butter, CUP_STANDARDS.us_customary);
  assert(butter227.cups === 1, '227g butter = 1 cup');
  assert(Boolean(butter227.butterSticksFormatted?.includes('2 sticks')), '227g butter = 2 sticks');

  const butter113 = convertGramsToCups(113.5, butter, CUP_STANDARDS.us_customary);
  assert(butter113.cups === 0.5, '113.5g butter = 0.5 cups');
  assert(Boolean(butter113.butterSticksFormatted?.includes('1 stick')), '113.5g butter = 1 stick');

  // Test 6: Brown Sugar state metadata
  const bsResult = convertGramsToCups(100, brownSugar, CUP_STANDARDS.us_customary);
  assert(bsResult.sourceAttribution.state.toLowerCase().includes('packed'), 'Brown sugar state explicitly includes "packed"');

  // Test 7: Powdered Sugar state metadata
  const psResult = convertGramsToCups(100, powderedSugar, CUP_STANDARDS.us_customary);
  assert(psResult.sourceAttribution.state.toLowerCase().includes('unsifted'), 'Powdered sugar state explicitly includes "unsifted"');

  // Test 8: Zero input
  const zeroResult = convertGramsToCups(0, flour, CUP_STANDARDS.us_customary);
  assert(zeroResult.cups === 0 && zeroResult.practicalMeasure === '0 cups', 'Zero input returns 0 cups cleanly');

  // Test 9: Invalid negative input error handling
  try {
    convertGramsToCups(-50, flour);
    assert(false, 'Negative input should throw error');
  } catch {
    assert(true, 'Negative input throws error as expected');
  }

  // Test 10: 100g Brown Sugar practical measure matches ¼ cup + 3 tbsp + 1½ tsp (99.84g representation)
  assert(bsResult.practicalMeasure === '¼ cup + 3 tbsp + 1½ tsp', '100g brown sugar practical measure is "¼ cup + 3 tbsp + 1½ tsp"');

  // Test 11: 0.1g flour below measurable quantity explanation
  const tinyFlour = convertGramsToCups(0.1, flour, CUP_STANDARDS.us_customary);
  assert(tinyFlour.practicalMeasure === 'Less than ¼ teaspoon', '0.1g flour practical measure is "Less than ¼ teaspoon"');

  // Test 12: 1 metric cup flour converts to 126.8g formatted
  const metricFlourGrams = convertCupsToGrams(1, flour, CUP_STANDARDS.metric);
  assert(formatGramDecimal(metricFlourGrams) === '126.8', '1 metric cup flour formatted = 126.8g');

  // Test 13: Positive result below 0.01 cup displays "<0.01"
  const tinyGrams = convertGramsToCups(0.5, flour, CUP_STANDARDS.us_customary);
  assert(tinyGrams.decimalCupsFormatted === '<0.01', '0.5g flour (<0.01 cup) decimal formatted is "<0.01"');

  // Test 14: Trailing zero removal (e.g. 60g flour = 0.5 cups)
  const halfCupFlour = convertGramsToCups(60, flour, CUP_STANDARDS.us_customary);
  assert(halfCupFlour.decimalCupsFormatted === '0.5', '60g flour decimal formatted removes trailing zero to "0.5"');

  // Test 15: Finding 3 - 39.375g flour on quarter-teaspoon grid (exactly 15.75 tsp = ¼ cup + 1 tbsp + ¾ tsp)
  const flour39 = convertGramsToCups(39.375, flour, CUP_STANDARDS.us_customary);
  assert(flour39.decimalCupsFormatted === '0.33', '39.375g flour decimal formatted is "0.33"');
  assert(flour39.practicalMeasure === '¼ cup + 1 tbsp + ¾ tsp', '39.375g flour practical measure decomposes to "¼ cup + 1 tbsp + ¾ tsp"');

  // Test 16: Finding 3 - 0.5g flour (< ¼ tsp threshold) produces "Less than ¼ teaspoon"
  assert(tinyGrams.practicalMeasure === 'Less than ¼ teaspoon', '0.5g flour practical measure is "Less than ¼ teaspoon"');

  // Test 17: Finding 6 - 0.00001 cup honey raw unrounded preserved to display "<0.1"
  const honeyTinyCups = convertCupsToGrams(0.00001, honey, CUP_STANDARDS.us_customary);
  assert(formatGramDecimal(honeyTinyCups) === '<0.1', '0.00001 cup honey formats to "<0.1" grams');

  // Test 18: Finding 2 - Honey has no unverified commercial chart alternative
  assert(!honey.alternativeSources || honey.alternativeSources.length === 0, 'Honey has no unsupported alternative sources');

  // Test 19: Audit Finding 1 - Brown sugar has no unsupported unpacked 170g alternative source
  assert(!brownSugar.alternativeSources || brownSugar.alternativeSources.length === 0, 'Brown sugar has no unsupported alternative sources');

  // Test 20: Audit Finding 1 - Powdered sugar has no unsupported sifted 100g alternative source
  assert(!powderedSugar.alternativeSources || powderedSugar.alternativeSources.length === 0, 'Powdered sugar has no unsupported alternative sources');

  // Test 21: Audit Finding 1 - Flour has no unsupported USDA 125g alternative source
  assert(!flour.alternativeSources || flour.alternativeSources.length === 0, 'Flour has no unsupported alternative sources');

  // Test 22: Audit Finding 1 - Rolled oats retains verified King Arthur Branded Rolled Oats with URL
  const oats = getIngredientById('oats')!;
  assert(
    Boolean(oats.alternativeSources && oats.alternativeSources.length > 0 && oats.alternativeSources[0].url),
    'Rolled oats has verified King Arthur alternative source with direct URL'
  );

  // Test 23: Audit Finding 6 - Exact 1/3 cup flour under US Customary gives exactly 40g
  const oneThirdFlour = convertCupsToGrams(1 / 3, flour, CUP_STANDARDS.us_customary);
  assert(Math.round(oneThirdFlour * 10) / 10 === 40, '1/3 cup flour gives exactly 40g');
  assert(formatGramDecimal(oneThirdFlour) === '40', '1/3 cup flour formats to "40" grams');

  // Test 24: Audit Finding 6 - Exact 2/3 cup flour under US Customary gives exactly 80g
  const twoThirdsFlour = convertCupsToGrams(2 / 3, flour, CUP_STANDARDS.us_customary);
  assert(Math.round(twoThirdsFlour * 10) / 10 === 80, '2/3 cup flour gives exactly 80g');
  assert(formatGramDecimal(twoThirdsFlour) === '80', '2/3 cup flour formats to "80" grams');

  // --- Step 5 Expansion Tests ---
  // Test 25: Expanded dataset count & uniqueness
  const uniqueIds = new Set(INGREDIENTS.map((i) => i.id));
  assert(INGREDIENTS.length >= 60, `Dataset contains >= 60 ingredients (actual: ${INGREDIENTS.length})`);
  assert(uniqueIds.size === INGREDIENTS.length, 'All ingredient IDs are unique');

  // Test 26: Dataset structural integrity across all items
  const allValid = INGREDIENTS.every(
    (i) =>
      Number.isFinite(i.gramsPerReferenceCup) &&
      i.gramsPerReferenceCup > 0 &&
      Number.isFinite(i.referenceCupMl) &&
      i.referenceCupMl > 0 &&
      i.primarySource.name.trim().length > 0 &&
      i.state.trim().length > 0 &&
      i.measurementMethod.trim().length > 0
  );
  assert(allValid, 'Every ingredient has valid positive weight, cup mL, source, state, and method');

  // Test 27: Rice Cooker Cup (180 mL) standard
  const riceCooker = CUP_STANDARDS.rice_cooker;
  assert(Boolean(riceCooker) && riceCooker.volumeMl === 180, 'CUP_STANDARDS.rice_cooker exists with volumeMl === 180');
  const riceCookerGrams = convertCupsToGrams(1, rice, riceCooker);
  assert(formatGramDecimal(riceCookerGrams) === '140.8', '1 rice cooker cup (180 mL) of raw white rice = 140.8g');
  const riceFromCookerGrams = convertGramsToCups(riceCookerGrams, rice, riceCooker);
  assert(formatCupDecimal(riceFromCookerGrams.cups) === '1', '140.8g raw white rice in rice cooker cup = 1 cup');
  assert(riceFromCookerGrams.practicalMeasure === '1 cup', '1 rice cooker cup practical measure is "1 cup"');

  // Test 28: Alias & name search matching
  assert(searchIngredients('cornflour').some((i) => i.id === 'cornstarch'), 'searchIngredients("cornflour") finds cornstarch');
  assert(searchIngredients('caster').some((i) => i.id === 'caster-sugar'), 'searchIngredients("caster") finds caster-sugar');
  const yogurtHits = searchIngredients('yogurt');
  assert(
    yogurtHits.some((i) => i.id === 'plain-yogurt') && yogurtHits.some((i) => i.id === 'greek-yogurt'),
    'searchIngredients("yogurt") finds both plain-yogurt and greek-yogurt'
  );

  // Test 29: GSC-priority ingredient baselines
  assert(getIngredientById('caster-sugar')?.gramsPerReferenceCup === 190, 'caster-sugar baseline is 190g/cup');
  assert(getIngredientById('vegetable-oil')?.gramsPerReferenceCup === 218, 'vegetable-oil baseline is 218g/cup');
  assert(getIngredientById('plain-yogurt')?.gramsPerReferenceCup === 245, 'plain-yogurt baseline is 245g/cup');
  assert(getIngredientById('water')?.gramsPerReferenceCup === 236.6, 'water baseline is 236.6g/cup');
  assert(getIngredientById('cooked-white-rice')?.gramsPerReferenceCup === 158, 'cooked-white-rice baseline is 158g/cup');
  assert(getIngredientById('cocoa-powder')?.gramsPerReferenceCup === 84, 'cocoa-powder baseline is 84g/cup');

  // --- Step 6 Comparator & Recipe Batch Scaler Tests ---
  const sugar = getIngredientById('sugar')!;

  // Test 30: compareAcrossCupStandards (100g flour across all 4 cup standards)
  const gtcCmp = compareAcrossCupStandards(100, 'gramsToCups', flour);
  assert(gtcCmp.length === 4, 'compareAcrossCupStandards returns all 4 cup standards');
  assert(gtcCmp[0].standard.id === 'us_customary' && gtcCmp[0].formattedValue === '0.83', '100g flour US Customary = 0.83');
  assert(gtcCmp[1].standard.id === 'us_legal' && gtcCmp[1].formattedValue === '0.82', '100g flour US Legal = 0.82');
  assert(gtcCmp[2].standard.id === 'metric' && gtcCmp[2].formattedValue === '0.79', '100g flour Metric = 0.79');
  assert(gtcCmp[3].standard.id === 'rice_cooker' && gtcCmp[3].formattedValue === '1.1', '100g flour Rice Cooker = 1.1');

  // Test 31: compareAcrossCupStandards (1 cup flour across all 4 cup standards)
  const ctgCmp = compareAcrossCupStandards(1, 'cupsToGrams', flour);
  assert(ctgCmp[0].formattedValue === '120' && ctgCmp[0].unitLabel === 'g', '1 US Customary cup flour = 120g');
  assert(ctgCmp[1].formattedValue === '121.7', '1 US Legal cup flour = 121.7g');
  assert(ctgCmp[2].formattedValue === '126.8', '1 Metric cup flour = 126.8g');
  assert(ctgCmp[3].formattedValue === '91.3', '1 Rice Cooker cup flour = 91.3g');

  // Test 32: scaleRecipeItem (100g flour scaled 2x under US Customary)
  const scaledFlour2x = scaleRecipeItem(
    { uid: 't1', ingredientId: 'flour', direction: 'gramsToCups', baseValue: 100 },
    flour,
    2,
    CUP_STANDARDS.us_customary
  );
  assert(scaledFlour2x.gramsFormatted === '200g', 'scaleRecipeItem 100g flour x2 = 200g');
  assert(scaledFlour2x.cupsFormatted === '1.67 cups', 'scaleRecipeItem 100g flour x2 = 1.67 cups');

  // Test 33: scaleRecipeItem (1 cup sugar scaled 0.5x under US Customary)
  const scaledSugarHalf = scaleRecipeItem(
    { uid: 't2', ingredientId: 'sugar', direction: 'cupsToGrams', baseValue: 1 },
    sugar,
    0.5,
    CUP_STANDARDS.us_customary
  );
  assert(scaledSugarHalf.gramsFormatted === '99g', 'scaleRecipeItem 1 cup sugar x0.5 = 99g');
  assert(scaledSugarHalf.cupsFormatted === '0.5 cups' && scaledSugarHalf.practicalMeasure === '½ cup', 'scaleRecipeItem 1 cup sugar x0.5 = 0.5 cups (½ cup)');

  // Test 34: scaleRecipeItem (1 rice cooker cup raw rice scaled 3x)
  const scaledRice3x = scaleRecipeItem(
    { uid: 't3', ingredientId: 'rice', direction: 'cupsToGrams', baseValue: 1 },
    rice,
    3,
    CUP_STANDARDS.rice_cooker
  );
  assert(scaledRice3x.gramsFormatted === '422.3g', 'scaleRecipeItem 1 rice cooker cup rice x3 = 422.3g');
  assert(scaledRice3x.cupsFormatted === '3 cups', 'scaleRecipeItem 1 rice cooker cup rice x3 = 3 cups');

  console.log(`\n--- TESTS COMPLETED: ${passed}/${total} PASSED ---`);
  if (passed !== total) {
    throw new Error(`${total - passed} unit test(s) failed.`);
  }
}

runTests();
