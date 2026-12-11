import type { Ingredient } from '../data/ingredients.ts';
import type { CupStandard } from '../data/cupStandards.ts';
import { CUP_STANDARDS, DEFAULT_CUP_STANDARD } from '../data/cupStandards.ts';

export const GRAMS_PER_OUNCE = 28.349523125;

export interface CupStandardComparison {
  standard: CupStandard;
  formattedValue: string;
  unitLabel: string;
  practicalMeasure?: string;
  effectiveGramsPerCup: number;
}

export interface RecipeBatchItem {
  uid: string;
  ingredientId: string;
  direction: 'gramsToCups' | 'cupsToGrams';
  baseValue: number;
}

export interface ScaledRecipeRow {
  uid: string;
  ingredient: Ingredient;
  gramsFormatted: string;
  cupsFormatted: string;
  practicalMeasure: string;
}

export interface ConversionResult {
  grams: number;
  cups: number;
  decimalCupsFormatted: string;
  fractionFormatted: string;
  practicalMeasure: string;
  ouncesFormatted: string;
  millilitersFormatted: string;
  butterSticksFormatted?: string;
  tablespoonFormatted?: string;
  teaspoonFormatted?: string;
  ingredient: Ingredient;
  cupStandard: CupStandard;
  sourceAttribution: {
    sourceName: string;
    gramsPerCupReference: number;
    effectiveGramsPerCup?: number;
    state: string;
    method: string;
  };
  alternateComparison?: {
    sourceName: string;
    grams: number;
    cups: number;
    note: string;
    url?: string;
  };
}

export interface KitchenFraction {
  decimal: number;
  label: string;
  unicode: string;
}

export const KITCHEN_FRACTIONS: KitchenFraction[] = [
  { decimal: 0.125, label: '1/8', unicode: '⅛' },
  { decimal: 0.25, label: '1/4', unicode: '¼' },
  { decimal: 0.33333, label: '1/3', unicode: '⅓' },
  { decimal: 0.375, label: '3/8', unicode: '⅜' },
  { decimal: 0.5, label: '1/2', unicode: '½' },
  { decimal: 0.625, label: '5/8', unicode: '⅝' },
  { decimal: 0.66667, label: '2/3', unicode: '⅔' },
  { decimal: 0.75, label: '3/4', unicode: '¾' },
  { decimal: 0.875, label: '7/8', unicode: '⅞' }
];

/**
 * Converts grams to cups for a specific ingredient and cup standard.
 */
export function convertGramsToCups(
  grams: number,
  ingredient: Ingredient,
  cupStandard: CupStandard = DEFAULT_CUP_STANDARD
): ConversionResult {
  if (grams < 0 || isNaN(grams) || !isFinite(grams)) {
    throw new Error('Invalid grams input');
  }

  if (grams === 0) {
    return createZeroResult(ingredient, cupStandard);
  }

  // Adjusted grams per cup based on target cup volume vs reference cup volume
  const effectiveGramsPerCup = ingredient.gramsPerReferenceCup * (cupStandard.volumeMl / ingredient.referenceCupMl);
  const rawCups = grams / effectiveGramsPerCup;

  const decimalCupsFormatted = formatCupDecimal(rawCups);
  const fractionFormatted = formatFraction(rawCups);
  const practicalMeasure = formatPracticalMeasure(rawCups, cupStandard);
  const ouncesFormatted = formatOunces(grams);
  const millilitersFormatted = formatMilliliters(rawCups, cupStandard);

  let butterSticksFormatted: string | undefined;
  if (ingredient.id === 'butter') {
    const sticks = grams / 113.5;
    butterSticksFormatted = formatSticks(sticks);
  }

  let tablespoonFormatted: string | undefined;
  let teaspoonFormatted: string | undefined;
  const tbspPerCup =
    cupStandard.id === 'metric'
      ? 250 / 15
      : cupStandard.id === 'rice_cooker'
      ? 12
      : 16;
  const totalTbsp = rawCups * tbspPerCup;
  tablespoonFormatted = `${formatDecimal(totalTbsp)} tbsp`;
  teaspoonFormatted = `${formatDecimal(totalTbsp * 3)} tsp`;

  let alternateComparison: ConversionResult['alternateComparison'];
  if (ingredient.alternativeSources && ingredient.alternativeSources.length > 0) {
    const primaryAlt = ingredient.alternativeSources[0];
    const altEffectiveGrams = primaryAlt.gramsPerCup * (cupStandard.volumeMl / ingredient.referenceCupMl);
    const altCups = grams / altEffectiveGrams;
    alternateComparison = {
      sourceName: primaryAlt.name,
      grams,
      cups: altCups,
      note: primaryAlt.note,
      url: primaryAlt.url
    };
  }


  return {
    grams,
    cups: rawCups,
    decimalCupsFormatted,
    fractionFormatted,
    practicalMeasure,
    ouncesFormatted,
    millilitersFormatted,
    butterSticksFormatted,
    tablespoonFormatted,
    teaspoonFormatted,
    ingredient,
    cupStandard,
    sourceAttribution: {
      sourceName: ingredient.primarySource.name,
      gramsPerCupReference: ingredient.gramsPerReferenceCup,
      effectiveGramsPerCup: Math.round(effectiveGramsPerCup * 10) / 10,
      state: ingredient.state,
      method: ingredient.measurementMethod
    },
    alternateComparison
  };
}

/**
 * Converts cups to grams for a specific ingredient and cup standard.
 * Returns raw unrounded grams to preserve full calculation precision until display.
 */
export function convertCupsToGrams(
  cups: number,
  ingredient: Ingredient,
  cupStandard: CupStandard = DEFAULT_CUP_STANDARD
): number {
  if (cups < 0 || isNaN(cups) || !isFinite(cups)) {
    throw new Error('Invalid cups input');
  }
  if (cups === 0) return 0;

  const scaleFactor = cupStandard.volumeMl / ingredient.referenceCupMl;
  return cups * ingredient.gramsPerReferenceCup * scaleFactor;
}

/**
 * Formats gram weight in US avoirdupois ounces to 1 decimal place.
 */
export function formatOunces(grams: number): string {
  if (!isFinite(grams) || isNaN(grams) || grams <= 0) return '0 oz';
  const oz = grams / GRAMS_PER_OUNCE;
  if (oz < 0.05) return '<0.1 oz';
  return `${Math.round(oz * 10) / 10} oz`;
}

/**
 * Formats cup volume in milliliters based on the active cup standard.
 */
export function formatMilliliters(cups: number, cupStandard: CupStandard = DEFAULT_CUP_STANDARD): string {
  if (!isFinite(cups) || isNaN(cups) || cups <= 0) return '0 mL';
  const ml = cups * cupStandard.volumeMl;
  if (ml < 0.5) return '<1 mL';
  if (ml < 10) return `${Math.round(ml * 10) / 10} mL`;
  return `${Math.round(ml)} mL`;
}

/**
 * Formats decimal cups according to the site rounding policy:
 * - Up to two decimal places across calculators and conversion tables.
 * - Conventional rounding with halfway values rounded up.
 * - Removes unnecessary trailing zeros (e.g. 1, 0.5, 0.83).
 * - For any positive result below 0.01 cup, displays "<0.01".
 * - Exact zero displays "0".
 */
export function formatCupDecimal(cups: number): string {
  if (!isFinite(cups) || isNaN(cups)) return '0'; // guard Infinity / NaN
  if (cups <= 0) return '0';
  if (cups < 0.01) return '<0.01';

  // Explicit exponential rounding — avoids the fragile `Number(x + 'e2')` trick
  // which breaks for numbers expressed in scientific notation (e.g. 1e-10).
  const rounded = Math.round(cups * 100) / 100;
  return rounded.toString();
}

/**
 * Formats gram results according to the site rounding policy:
 * - Up to one decimal place across calculators and tables.
 * - Conventional rounding with halfway values rounded up.
 * - Removes unnecessary trailing zeros (e.g. 100, 53.3, 169.5).
 * - For positive raw results below 0.05g, displays "<0.1".
 * - Exact zero displays "0".
 */
export function formatGramDecimal(grams: number): string {
  if (!isFinite(grams) || isNaN(grams)) return '0'; // guard Infinity / NaN
  if (grams <= 0) return '0';
  if (grams < 0.05) return '<0.1';

  const rounded = Math.round(grams * 10) / 10;
  return rounded.toString();
}

/**
 * Formats general decimal numbers cleanly (up to 1 decimal place for grams/spoons).
 */
export function formatDecimal(val: number): string {
  if (!isFinite(val) || isNaN(val)) return '0';
  if (val === 0) return '0';
  // Collapsed dead-code duplicate branches — both did identical arithmetic.
  return (Math.round(val * 10) / 10).toString();
}

/**
 * Converts decimal cups to the nearest familiar kitchen fraction string.
 */
export function formatFraction(cups: number): string {
  const whole = Math.floor(cups);
  const remainder = cups - whole;

  if (remainder < 0.05) {
    return whole > 0 ? `${whole}` : '0';
  }
  if (remainder > 0.95) {
    return `${whole + 1}`;
  }

  let closest: KitchenFraction | null = null;
  let minDiff = 1;

  for (const frac of KITCHEN_FRACTIONS) {
    const diff = Math.abs(remainder - frac.decimal);
    if (diff < minDiff) {
      minDiff = diff;
      closest = frac;
    }
  }

  if (closest && minDiff < 0.06) {
    return whole > 0 ? `${whole} ${closest.unicode}` : closest.unicode;
  }

  return formatDecimal(cups);
}

/**
 * Decomposes cups into practical kitchen measures: whole cups + ¾, ½, ⅓, ¼ cup + tbsp + tsp.
 * Operates on the quarter-teaspoon grid without arbitrary tolerance expansions.
 */
export function formatPracticalMeasure(
  cups: number,
  cupStandard: CupStandard = DEFAULT_CUP_STANDARD
): string {
  if (cups <= 0) return '0 cups';

  // Number of quarter-teaspoons per cup:
  // US Customary / US Legal: 16 tbsp * 3 tsp * 4 = 192 quarter-tsp.
  // Metric (250 mL): 250 mL / 1.25 mL = 200 quarter-tsp.
  // Rice Cooker (180 mL): 180 mL / 1.25 mL = 144 quarter-tsp (12 metric tbsp).
  const unitsPerCup =
    cupStandard.id === 'metric'
      ? 200
      : cupStandard.id === 'rice_cooker'
      ? 144
      : 192;
  const totalQuarterTsp = cups * unitsPerCup;

  // Below-measurable-quantity rule: positive volume less than ¼ teaspoon (< 1 quarter-teaspoon)
  if (totalQuarterTsp < 1.0) {
    return 'Less than ¼ teaspoon';
  }

  let units = Math.round(totalQuarterTsp);
  const wholeCups = Math.floor(units / unitsPerCup);
  units = units % unitsPerCup;

  let cupPart = '';
  if (wholeCups > 0) {
    cupPart = wholeCups === 1 ? '1 cup' : `${wholeCups} cups`;
  }

  let fractionPart = '';
  // Fractional cup thresholds (in quarter-teaspoons)
  const threeQuarter = Math.round(unitsPerCup * 0.75); // 144 US, 150 Metric
  const twoThirds = Math.round(unitsPerCup * (2 / 3)); // 128 US, 133 Metric
  const half = Math.round(unitsPerCup * 0.5);          // 96 US, 100 Metric
  const oneThird = Math.round(unitsPerCup * (1 / 3));  // 64 US, 67 Metric
  const oneQuarter = Math.round(unitsPerCup * 0.25);   // 48 US, 50 Metric

  // Match exact thirds on the quarter-teaspoon grid, or standard quarter-based cup steps
  if (units === twoThirds) {
    fractionPart = '⅔ cup';
    units -= twoThirds;
  } else if (units === oneThird) {
    fractionPart = '⅓ cup';
    units -= oneThird;
  } else if (units >= threeQuarter) {
    fractionPart = '¾ cup';
    units -= threeQuarter;
  } else if (units >= half) {
    fractionPart = '½ cup';
    units -= half;
  } else if (units >= oneQuarter) {
    fractionPart = '¼ cup';
    units -= oneQuarter;
  }

  // 1 tablespoon = 3 teaspoons = 12 quarter-teaspoons (in both US and 15mL metric tbsp)
  const tbspUnits = 12;
  let tbsp = Math.floor(units / tbspUnits);
  units = units % tbspUnits;

  // 1 teaspoon = 4 quarter-teaspoons
  const tspWhole = Math.floor(units / 4);
  const remQuarter = units % 4;

  let tspStr = '';
  const quarterUnicode = remQuarter === 1 ? '¼' : remQuarter === 2 ? '½' : remQuarter === 3 ? '¾' : '';
  if (tspWhole > 0 && remQuarter > 0) {
    tspStr = `${tspWhole}${quarterUnicode} tsp`;
  } else if (tspWhole > 0) {
    tspStr = `${tspWhole} tsp`;
  } else if (remQuarter > 0) {
    tspStr = `${quarterUnicode} tsp`;
  }

  const parts: string[] = [];
  const combinedCups = [cupPart, fractionPart].filter(Boolean).join(' + ');
  if (combinedCups) parts.push(combinedCups);
  if (tbsp > 0) parts.push(`${tbsp} tbsp`);
  if (tspStr) parts.push(tspStr);

  if (parts.length === 0) {
    return 'Less than ¼ teaspoon';
  }

  return parts.join(' + ');
}

/**
 * Formats stick count for butter.
 */
export function formatSticks(sticks: number): string {
  if (!isFinite(sticks) || isNaN(sticks) || sticks <= 0) return '0 sticks';
  // Use tolerance-based comparisons (± 0.005) instead of exact float equality
  // to handle computed stick values (e.g. grams / 113.5) that carry FP residue.
  if (Math.abs(sticks - 1) < 0.005)   return '1 stick';
  if (Math.abs(sticks - 0.5) < 0.005) return '½ stick (4 tbsp)';
  if (Math.abs(sticks - 0.25) < 0.005) return '¼ stick (2 tbsp)';

  const formatted = Math.round(sticks * 100) / 100;
  return `${formatted} sticks`;
}

function createZeroResult(ingredient: Ingredient, cupStandard: CupStandard): ConversionResult {
  return {
    grams: 0,
    cups: 0,
    decimalCupsFormatted: '0',
    fractionFormatted: '0',
    practicalMeasure: '0 cups',
    ouncesFormatted: '0 oz',
    millilitersFormatted: '0 mL',
    butterSticksFormatted: ingredient.id === 'butter' ? '0 sticks' : undefined,
    tablespoonFormatted: '0 tbsp',
    teaspoonFormatted: '0 tsp',
    ingredient,
    cupStandard,
    sourceAttribution: {
      sourceName: ingredient.primarySource.name,
      gramsPerCupReference: ingredient.gramsPerReferenceCup,
      effectiveGramsPerCup: Math.round(ingredient.gramsPerReferenceCup * (cupStandard.volumeMl / ingredient.referenceCupMl) * 10) / 10,
      state: ingredient.state,
      method: ingredient.measurementMethod
    }
  };
}

/**
 * Compares a conversion across all supported cup standards (US Customary, US Legal, Metric, Rice Cooker).
 */
export function compareAcrossCupStandards(
  value: number,
  direction: 'gramsToCups' | 'cupsToGrams',
  ingredient: Ingredient
): CupStandardComparison[] {
  const safeVal = !isFinite(value) || isNaN(value) || value < 0 ? 0 : value;
  return Object.values(CUP_STANDARDS).map((cs) => {
    const effectiveGramsPerCup =
      Math.round(ingredient.gramsPerReferenceCup * (cs.volumeMl / ingredient.referenceCupMl) * 10) / 10;

    if (direction === 'gramsToCups') {
      const res = convertGramsToCups(safeVal, ingredient, cs);
      const unitLabel =
        res.decimalCupsFormatted === '1' || res.decimalCupsFormatted === '<0.01' ? 'cup' : 'cups';
      return {
        standard: cs,
        formattedValue: res.decimalCupsFormatted,
        unitLabel,
        practicalMeasure: res.practicalMeasure,
        effectiveGramsPerCup
      };
    }

    const rawGrams = convertCupsToGrams(safeVal, ingredient, cs);
    return {
      standard: cs,
      formattedValue: formatGramDecimal(rawGrams),
      unitLabel: 'g',
      effectiveGramsPerCup
    };
  });
}

/**
 * Scales a saved recipe batch item by a multiplier and formats both grams and cups for a target cup standard.
 */
export function scaleRecipeItem(
  item: RecipeBatchItem,
  ingredient: Ingredient,
  multiplier: number,
  cupStandard: CupStandard = DEFAULT_CUP_STANDARD
): ScaledRecipeRow {
  const safeMult = !isFinite(multiplier) || isNaN(multiplier) || multiplier <= 0 ? 1 : multiplier;

  if (item.direction === 'gramsToCups') {
    const scaledGrams = item.baseValue * safeMult;
    const res = convertGramsToCups(scaledGrams, ingredient, cupStandard);
    const cupUnit =
      res.decimalCupsFormatted === '1' || res.decimalCupsFormatted === '<0.01' ? 'cup' : 'cups';
    return {
      uid: item.uid,
      ingredient,
      gramsFormatted: `${formatGramDecimal(scaledGrams)}g`,
      cupsFormatted: `${res.decimalCupsFormatted} ${cupUnit}`,
      practicalMeasure: res.practicalMeasure
    };
  }

  const scaledCups = item.baseValue * safeMult;
  const rawGrams = convertCupsToGrams(scaledCups, ingredient, cupStandard);
  const cupsStr = formatCupDecimal(scaledCups);
  const cupUnit = cupsStr === '1' || cupsStr === '<0.01' ? 'cup' : 'cups';
  return {
    uid: item.uid,
    ingredient,
    gramsFormatted: `${formatGramDecimal(rawGrams)}g`,
    cupsFormatted: `${cupsStr} ${cupUnit}`,
    practicalMeasure: formatPracticalMeasure(scaledCups, cupStandard)
  };
}

