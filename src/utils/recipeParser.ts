import { INGREDIENTS, getIngredientById, type Ingredient } from '../data/ingredients.ts';
import { CUP_STANDARDS, DEFAULT_CUP_STANDARD, type CupStandard } from '../data/cupStandards.ts';
import {
  convertCupsToGrams,
  convertGramsToCups,
  formatCupDecimal,
  formatGramDecimal
} from './converter.ts';

export type ParsedUnit = 'g' | 'kg' | 'cup' | 'tbsp' | 'tsp' | 'stick';
export type ParsedLineStatus = 'matched' | 'unmatched' | 'passthrough';

export interface ParsedRecipeLine {
  lineIndex: number;
  rawLine: string;
  status: ParsedLineStatus;
  quantityMin?: number;
  quantityMax?: number;
  unit?: ParsedUnit;
  unitRaw?: string;
  ingredientQuery?: string;
  ingredient?: Ingredient;
  manualOverrideId?: string;
  direction?: 'gramsToCups' | 'cupsToGrams';
  originalDisplay?: string;
  convertedInline?: string;
  convertedDisplay?: string;
  sourceName?: string;
}

export interface ParsedRecipeResult {
  cupStandard: CupStandard;
  lines: ParsedRecipeLine[];
  convertedText: string;
  matchedCount: number;
  unmatchedCount: number;
}

export const SAMPLE_RECIPE = [
  '250g flour',
  '200g sugar',
  '1/2 cup butter',
  '2 tbsp olive oil',
  '1 tsp baking powder',
  '100g chocolate chips'
].join('\n');

const UNICODE_FRACTIONS: Record<string, number> = {
  '⅛': 1 / 8,
  '¼': 0.25,
  '⅓': 1 / 3,
  '⅜': 0.375,
  '½': 0.5,
  '⅝': 0.625,
  '⅔': 2 / 3,
  '¾': 0.75,
  '⅞': 0.875
};

const SUPPLEMENTAL_ALIASES: Array<[string, string]> = [
  ['flour', 'flour'],
  ['all-purpose flour', 'flour'],
  ['ap flour', 'flour'],
  ['white flour', 'flour'],
  ['plain flour', 'flour'],
  ['sugar', 'sugar'],
  ['granulated white sugar', 'sugar'],
  ['granulated sugar', 'sugar'],
  ['white sugar', 'sugar'],
  ['caster sugar', 'caster-sugar'],
  ['castor sugar', 'caster-sugar'],
  ['superfine sugar', 'caster-sugar'],
  ['brown sugar', 'brown-sugar'],
  ['light brown sugar', 'brown-sugar'],
  ['dark brown sugar', 'brown-sugar'],
  ['powdered sugar', 'powdered-sugar'],
  ['confectioners sugar', 'powdered-sugar'],
  ['icing sugar', 'powdered-sugar'],
  ['butter', 'butter'],
  ['salted butter', 'butter'],
  ['unsalted butter', 'butter'],
  ['olive oil', 'oil'],
  ['extra virgin olive oil', 'oil'],
  ['vegetable oil', 'vegetable-oil'],
  ['canola oil', 'vegetable-oil'],
  ['cooking oil', 'vegetable-oil'],
  ['oil', 'vegetable-oil'],
  ['coconut oil', 'coconut-oil'],
  ['oats', 'oats'],
  ['rolled oats', 'oats'],
  ['old fashioned oats', 'oats'],
  ['quick oats', 'oats'],
  ['steel cut oats', 'steel-cut-oats'],
  ['rice', 'rice'],
  ['uncooked white rice', 'rice'],
  ['white rice', 'rice'],
  ['cooked white rice', 'cooked-white-rice'],
  ['cooked rice', 'cooked-white-rice'],
  ['cooked brown rice', 'cooked-brown-rice'],
  ['milk', 'milk'],
  ['whole milk', 'milk'],
  ['water', 'water'],
  ['honey', 'honey'],
  ['molasses', 'molasses'],
  ['maple syrup', 'maple-syrup'],
  ['corn syrup', 'corn-syrup'],
  ['golden syrup', 'corn-syrup'],
  ['cocoa powder', 'cocoa-powder'],
  ['unsweetened cocoa powder', 'cocoa-powder'],
  ['dutch process cocoa powder', 'cocoa-powder'],
  ['chocolate chips', 'chocolate-chips'],
  ['semisweet chocolate chips', 'chocolate-chips'],
  ['semi sweet chocolate chips', 'chocolate-chips'],
  ['baking powder', 'baking-powder'],
  ['baking soda', 'baking-soda'],
  ['bicarbonate of soda', 'baking-soda'],
  ['salt', 'table-salt'],
  ['table salt', 'table-salt'],
  ['fine sea salt', 'table-salt'],
  ['kosher salt', 'kosher-salt-morton'],
  ['yeast', 'instant-yeast'],
  ['instant yeast', 'instant-yeast'],
  ['active dry yeast', 'instant-yeast'],
  ['peanut butter', 'peanut-butter'],
  ['yogurt', 'plain-yogurt'],
  ['plain yogurt', 'plain-yogurt'],
  ['greek yogurt', 'greek-yogurt'],
  ['heavy cream', 'heavy-cream'],
  ['heavy whipping cream', 'heavy-cream'],
  ['whipping cream', 'heavy-cream'],
  ['buttermilk', 'buttermilk'],
  ['sour cream', 'sour-cream'],
  ['cream cheese', 'cream-cheese'],
  ['sweetened condensed milk', 'condensed-milk'],
  ['condensed milk', 'condensed-milk'],
  ['ricotta', 'ricotta-cheese'],
  ['ricotta cheese', 'ricotta-cheese'],
  ['parmesan', 'parmesan-cheese'],
  ['parmesan cheese', 'parmesan-cheese'],
  ['shredded cheese', 'shredded-cheese'],
  ['cheddar cheese', 'shredded-cheese'],
  ['mozzarella cheese', 'shredded-cheese'],
  ['mayo', 'mayonnaise'],
  ['mayonnaise', 'mayonnaise'],
  ['cornstarch', 'cornstarch'],
  ['cornflour', 'cornstarch'],
  ['corn starch', 'cornstarch'],
  ['bread flour', 'bread-flour'],
  ['cake flour', 'cake-flour'],
  ['whole wheat flour', 'whole-wheat-flour'],
  ['wholemeal flour', 'whole-wheat-flour'],
  ['self rising flour', 'self-rising-flour'],
  ['self raising flour', 'self-rising-flour'],
  ['almond flour', 'almond-flour'],
  ['almond meal', 'almond-flour'],
  ['coconut flour', 'coconut-flour'],
  ['oat flour', 'oat-flour'],
  ['rice flour', 'rice-flour'],
  ['rye flour', 'rye-flour'],
  ['semolina', 'semolina-flour'],
  ['semolina flour', 'semolina-flour'],
  ['coconut sugar', 'coconut-sugar'],
  ['quinoa', 'quinoa-raw'],
  ['cornmeal', 'cornmeal'],
  ['polenta', 'cornmeal'],
  ['panko', 'panko-breadcrumbs'],
  ['panko breadcrumbs', 'panko-breadcrumbs'],
  ['breadcrumbs', 'panko-breadcrumbs'],
  ['almonds', 'almonds-whole'],
  ['whole almonds', 'almonds-whole'],
  ['walnuts', 'walnuts-chopped'],
  ['chopped walnuts', 'walnuts-chopped'],
  ['raisins', 'raisins'],
  ['shredded coconut', 'shredded-coconut'],
  ['desiccated coconut', 'shredded-coconut'],
  ['chia seeds', 'chia-seeds'],
  ['flaxseed meal', 'flax-meal'],
  ['ground flaxseed', 'flax-meal'],
  ['flax meal', 'flax-meal'],
  ['pumpkin puree', 'pumpkin-puree'],
  ['mashed banana', 'mashed-banana'],
  ['applesauce', 'applesauce']
];

interface AliasEntry {
  phrase: string;
  regex: RegExp;
  ingredientId: string;
}

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[-/]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const ALIAS_INDEX: AliasEntry[] = (() => {
  const bestByPhrase = new Map<string, string>();

  for (const ing of INGREDIENTS) {
    const cleanName = ing.name.replace(/\([^)]*\)/g, '');
    const candidates = [ing.name, cleanName, ...ing.aliases];
    for (const c of candidates) {
      const norm = normalizePhrase(c);
      if (norm && !bestByPhrase.has(norm)) {
        bestByPhrase.set(norm, ing.id);
      }
    }
  }

  for (const [phrase, id] of SUPPLEMENTAL_ALIASES) {
    const norm = normalizePhrase(phrase);
    if (norm) {
      bestByPhrase.set(norm, id);
    }
  }

  const entries: AliasEntry[] = [];
  for (const [phrase, ingredientId] of bestByPhrase.entries()) {
    entries.push({
      phrase,
      regex: new RegExp(`(?:^|\\s)${escapeRegExp(phrase)}(?:$|\\s)`),
      ingredientId
    });
  }

  // Sort longest phrase first so specific ingredients (e.g. "brown sugar", "peanut butter", "olive oil") always win
  entries.sort((a, b) => b.phrase.length - a.phrase.length || a.phrase.localeCompare(b.phrase));
  return entries;
})();

const SINGLE_QTY_PATTERN =
  '(?:\\d+\\s+\\d+\\/\\d+|\\d+-\\d+\\/\\d+|\\d+\\s*[⅛¼⅓⅜½⅝⅔¾⅞]|[⅛¼⅓⅜½⅝⅔¾⅞]|\\d+\\/\\d+|\\d{1,3}(?:,\\d{3})*(?:\\.\\d+)?|\\d+(?:\\.\\d+)?|\\.\\d+)';

const UNIT_PATTERN =
  '(?:kilograms?|kg|grams?|gr|g|cups?|c\\.?|tablespoons?|tbsps?\\.?|tbs\\.?|teaspoons?|tsps?\\.?|sticks?)';

const LINE_RANGE_RE = new RegExp(
  `^(${SINGLE_QTY_PATTERN})\\s*(?:-|–|—|\\bto\\b)\\s*(${SINGLE_QTY_PATTERN})\\s*(${UNIT_PATTERN})(?=$|\\s|[,;.)])(.*)$`,
  'i'
);

const LINE_SINGLE_RE = new RegExp(
  `^(${SINGLE_QTY_PATTERN})\\s*(${UNIT_PATTERN})(?=$|\\s|[,;.)])(.*)$`,
  'i'
);

export function parseAmountValue(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;

  // Mixed Unicode fraction e.g. "1½" or "1 ½"
  const unicodeMatch = cleaned.match(/^(\d+)?\s*([⅛¼⅓⅜½⅝⅔¾⅞])$/);
  if (unicodeMatch) {
    const whole = unicodeMatch[1] ? Number(unicodeMatch[1]) : 0;
    const frac = UNICODE_FRACTIONS[unicodeMatch[2]];
    return Number.isFinite(whole + frac) ? whole + frac : null;
  }

  // Mixed ASCII fraction e.g. "1 1/2" or "1-1/2"
  const mixedMatch = cleaned.match(/^(\d+)[\s-]+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const whole = Number(mixedMatch[1]);
    const num = Number(mixedMatch[2]);
    const den = Number(mixedMatch[3]);
    if (den === 0) return null;
    return whole + num / den;
  }

  // Simple fraction e.g. "1/2"
  const fracMatch = cleaned.match(/^(\d+)\/(\d+)$/);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (den === 0) return null;
    return num / den;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function normalizeUnit(rawUnit: string): ParsedUnit | null {
  const u = rawUnit.toLowerCase().replace(/\./g, '').trim();
  if (u === 'g' || u === 'gr' || u === 'gram' || u === 'grams') return 'g';
  if (u === 'kg' || u === 'kilogram' || u === 'kilograms') return 'kg';
  if (u === 'cup' || u === 'cups' || u === 'c') return 'cup';
  if (u === 'tbsp' || u === 'tbs' || u === 'tablespoon' || u === 'tablespoons') return 'tbsp';
  if (u === 'tsp' || u === 'teaspoon' || u === 'teaspoons') return 'tsp';
  if (u === 'stick' || u === 'sticks') return 'stick';
  return null;
}

function cleanIngredientQuery(remainder: string): string {
  let text = remainder.trim();
  text = text.replace(/^[.,;:)\]]+\s*/, '');
  text = text.replace(/^\([^)]*\)\s*/, '');
  text = text.replace(/^of\b\s+/i, '');
  text = text.replace(/\([^)]*\)/g, ' ');
  text = text.split(',')[0] ?? text;
  return text.replace(/\s+/g, ' ').trim();
}

export function matchRecipeIngredient(query: string): Ingredient | null {
  const cleaned = normalizePhrase(cleanIngredientQuery(query));
  if (!cleaned) return null;

  for (const entry of ALIAS_INDEX) {
    if (entry.regex.test(cleaned)) {
      return getIngredientById(entry.ingredientId) ?? null;
    }
  }
  return null;
}

function cupUnitLabelFor(cupStandard: CupStandard, plural: boolean): string {
  switch (cupStandard.id) {
    case 'us_legal':
      return plural ? 'US Legal cups' : 'US Legal cup';
    case 'metric':
      return plural ? 'Metric cups' : 'Metric cup';
    case 'rice_cooker':
      return plural ? 'Rice Cooker cups' : 'Rice Cooker cup';
    default:
      return plural ? 'US cups' : 'US cup';
  }
}

function tbspPerCupFor(cupStandard: CupStandard): number {
  if (cupStandard.id === 'metric') return 250 / 15;
  if (cupStandard.id === 'rice_cooker') return 12;
  return 16;
}

function convertMatchedLine(
  qtyMin: number,
  qtyMax: number | undefined,
  unit: ParsedUnit,
  ingredient: Ingredient,
  cupStandard: CupStandard
): {
  direction: 'gramsToCups' | 'cupsToGrams';
  inlineBracket: string;
  convertedDisplay: string;
} {
  const isRange = typeof qtyMax === 'number' && qtyMax !== qtyMin;

  if (unit === 'g' || unit === 'kg') {
    const scale = unit === 'kg' ? 1000 : 1;
    const minG = qtyMin * scale;
    const minRes = convertGramsToCups(minG, ingredient, cupStandard);

    if (isRange) {
      const maxG = (qtyMax as number) * scale;
      const maxRes = convertGramsToCups(maxG, ingredient, cupStandard);
      const label = cupUnitLabelFor(cupStandard, true);
      const text = `${minRes.decimalCupsFormatted}–${maxRes.decimalCupsFormatted} ${label}`;
      return {
        direction: 'gramsToCups',
        inlineBracket: `[${text}]`,
        convertedDisplay: text
      };
    }

    const cupWord = cupUnitLabelFor(cupStandard, minRes.decimalCupsFormatted !== '1');
    const parts = [`${minRes.decimalCupsFormatted} ${cupWord}`];
    if (minRes.practicalMeasure && !minRes.practicalMeasure.startsWith('0 ')) {
      parts.push(minRes.practicalMeasure);
    }
    if (minRes.butterSticksFormatted) {
      parts.push(minRes.butterSticksFormatted);
    }
    const text = parts.join(' · ');
    return {
      direction: 'gramsToCups',
      inlineBracket: `[${text}]`,
      convertedDisplay: text
    };
  }

  // Volume or butter sticks -> grams
  const toGrams = (amount: number): number => {
    if (unit === 'stick') {
      return amount * (ingredient.stickEquivalentGrams ?? 113.5);
    }
    const tbspPerCup = tbspPerCupFor(cupStandard);
    const cups =
      unit === 'cup'
        ? amount
        : unit === 'tbsp'
        ? amount / tbspPerCup
        : amount / (tbspPerCup * 3);
    return convertCupsToGrams(cups, ingredient, cupStandard);
  };

  const minGrams = toGrams(qtyMin);
  if (isRange) {
    const maxGrams = toGrams(qtyMax as number);
    const text = `${formatGramDecimal(minGrams)}–${formatGramDecimal(maxGrams)}g`;
    return {
      direction: 'cupsToGrams',
      inlineBracket: `[${text}]`,
      convertedDisplay: text
    };
  }

  const gramsStr = `${formatGramDecimal(minGrams)}g`;
  const cupRes = convertGramsToCups(minGrams, ingredient, cupStandard);
  const parts = [gramsStr];
  if (ingredient.id === 'butter' && unit !== 'stick' && cupRes.butterSticksFormatted) {
    parts.push(cupRes.butterSticksFormatted);
  }
  const text = parts.join(' · ');
  return {
    direction: 'cupsToGrams',
    inlineBracket: `[${text}]`,
    convertedDisplay: text
  };
}

export function parseRecipeText(
  rawText: string,
  cupStandard: CupStandard = DEFAULT_CUP_STANDARD,
  overrides: Record<number, string> = {}
): ParsedRecipeResult {
  const rawLines = rawText.split(/\r?\n/);
  const lines: ParsedRecipeLine[] = [];
  const outputLines: string[] = [];
  let matchedCount = 0;
  let unmatchedCount = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const trimmed = rawLine.trim();

    if (!trimmed) {
      lines.push({ lineIndex: i, rawLine, status: 'passthrough' });
      outputLines.push(rawLine);
      continue;
    }

    // Strip common markdown/recipe bullets just for parsing
    const body = trimmed.replace(/^[-•*]\s+/, '').replace(/^\d+\.\s+(?=\d|[⅛¼⅓⅜½⅝⅔¾⅞])/, '');
    const rangeMatch = body.match(LINE_RANGE_RE);
    const singleMatch = rangeMatch ? null : body.match(LINE_SINGLE_RE);

    if (!rangeMatch && !singleMatch) {
      lines.push({ lineIndex: i, rawLine, status: 'passthrough' });
      outputLines.push(rawLine);
      continue;
    }

    let qtyMin: number | null = null;
    let qtyMax: number | undefined;
    let unitRaw = '';
    let remainder = '';
    let originalToken = '';

    if (rangeMatch) {
      qtyMin = parseAmountValue(rangeMatch[1]);
      const parsedMax = parseAmountValue(rangeMatch[2]);
      qtyMax = parsedMax !== null ? parsedMax : undefined;
      unitRaw = rangeMatch[3];
      remainder = rangeMatch[4];
      originalToken = `${rangeMatch[1]}–${rangeMatch[2]} ${unitRaw}`.trim();
    } else if (singleMatch) {
      qtyMin = parseAmountValue(singleMatch[1]);
      unitRaw = singleMatch[2];
      remainder = singleMatch[3];
      originalToken = `${singleMatch[1]}${/^[a-z]/i.test(unitRaw) && !/\s/.test(singleMatch[1]) && unitRaw.length <= 2 ? '' : ' '}${unitRaw}`.trim();
    }

    const unit = normalizeUnit(unitRaw);
    if (qtyMin === null || !unit || (qtyMin === 0 && !qtyMax)) {
      lines.push({ lineIndex: i, rawLine, status: 'passthrough' });
      outputLines.push(rawLine);
      continue;
    }

    // Require non-empty ingredient text if there's an amount + unit
    const ingredientQuery = cleanIngredientQuery(remainder);
    if (!ingredientQuery) {
      lines.push({ lineIndex: i, rawLine, status: 'passthrough' });
      outputLines.push(rawLine);
      continue;
    }

    const overrideId = overrides[i];
    const ingredient = overrideId
      ? getIngredientById(overrideId) ?? null
      : matchRecipeIngredient(remainder);

    if (!ingredient) {
      unmatchedCount++;
      lines.push({
        lineIndex: i,
        rawLine,
        status: 'unmatched',
        quantityMin: qtyMin,
        quantityMax: qtyMax,
        unit,
        unitRaw,
        ingredientQuery,
        originalDisplay: originalToken
      });
      outputLines.push(rawLine);
      continue;
    }

    const converted = convertMatchedLine(qtyMin, qtyMax, unit, ingredient, cupStandard);
    matchedCount++;
    lines.push({
      lineIndex: i,
      rawLine,
      status: 'matched',
      quantityMin: qtyMin,
      quantityMax: qtyMax,
      unit,
      unitRaw,
      ingredientQuery,
      ingredient,
      manualOverrideId: overrideId,
      direction: converted.direction,
      originalDisplay: originalToken,
      convertedInline: converted.inlineBracket,
      convertedDisplay: converted.convertedDisplay,
      sourceName: ingredient.primarySource.name
    });
    outputLines.push(`${rawLine.trimEnd()} ${converted.inlineBracket}`);
  }

  return {
    cupStandard,
    lines,
    convertedText: outputLines.join('\n'),
    matchedCount,
    unmatchedCount
  };
}

export function getCupStandardById(id: string): CupStandard {
  return CUP_STANDARDS[id] ?? DEFAULT_CUP_STANDARD;
}

export function formatRecipeResultCountLabel(matched: number, unmatched: number): string {
  const parts: string[] = [];
  parts.push(`${matched} ${matched === 1 ? 'ingredient' : 'ingredients'} converted`);
  if (unmatched > 0) {
    parts.push(`${unmatched} waiting for manual match`);
  }
  return parts.join(' · ');
}

// Re-export formatCupDecimal cleanly in case UI/tests need consistent rounding formatting
export { formatCupDecimal };
