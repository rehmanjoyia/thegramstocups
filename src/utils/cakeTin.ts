export type PanShape = 'round' | 'square' | 'rect' | 'loaf';

export interface PanPreset {
  id: string;
  label: string;
  metricLabel: string;
  shape: PanShape;
  dimAIn: number;
  dimBIn: number;
  defaultDepthIn: number;
  isReference?: boolean;
}

export interface PanConversionResult {
  recipePan: PanPreset;
  yourPan: PanPreset;
  recipeDepthIn: number;
  yourDepthIn: number;
  recipeAreaSqIn: number;
  recipeAreaCm2: number;
  yourAreaSqIn: number;
  yourAreaCm2: number;
  rawMultiplier: number;
  roundedMultiplier: number;
  multiplierFormatted: string;
  mode: 'area' | 'volume';
  sampleGrams: number;
  workedGrams: number;
  bakeTimeNote: string;
}

export const SQ_IN_TO_CM2 = 6.4516;
export const ROUND_TO_SQUARE_RATIO = 4 / Math.PI;

export const PAN_SHAPE_LABELS: Record<PanShape, string> = {
  round: 'Round Cake Tins',
  square: 'Square Baking Tins',
  rect: 'Rectangle Pans',
  loaf: 'Loaf Tins'
};

export const PAN_PRESETS: PanPreset[] = [
  { id: 'round-6', label: '6" Round', metricLabel: '15 cm', shape: 'round', dimAIn: 6, dimBIn: 6, defaultDepthIn: 2 },
  { id: 'round-7', label: '7" Round', metricLabel: '18 cm', shape: 'round', dimAIn: 7, dimBIn: 7, defaultDepthIn: 2 },
  {
    id: 'round-8',
    label: '8" Round',
    metricLabel: '20 cm',
    shape: 'round',
    dimAIn: 8,
    dimBIn: 8,
    defaultDepthIn: 2,
    isReference: true
  },
  { id: 'round-9', label: '9" Round', metricLabel: '23 cm', shape: 'round', dimAIn: 9, dimBIn: 9, defaultDepthIn: 2 },
  { id: 'round-10', label: '10" Round', metricLabel: '25 cm', shape: 'round', dimAIn: 10, dimBIn: 10, defaultDepthIn: 2 },
  { id: 'round-12', label: '12" Round', metricLabel: '30 cm', shape: 'round', dimAIn: 12, dimBIn: 12, defaultDepthIn: 2 },
  { id: 'square-6', label: '6" Square', metricLabel: '15×15 cm', shape: 'square', dimAIn: 6, dimBIn: 6, defaultDepthIn: 2 },
  { id: 'square-8', label: '8" Square', metricLabel: '20×20 cm', shape: 'square', dimAIn: 8, dimBIn: 8, defaultDepthIn: 2 },
  { id: 'square-9', label: '9" Square', metricLabel: '23×23 cm', shape: 'square', dimAIn: 9, dimBIn: 9, defaultDepthIn: 2 },
  { id: 'square-10', label: '10" Square', metricLabel: '25×25 cm', shape: 'square', dimAIn: 10, dimBIn: 10, defaultDepthIn: 2 },
  { id: 'rect-11x7', label: '11×7" Rectangle', metricLabel: '28×18 cm', shape: 'rect', dimAIn: 11, dimBIn: 7, defaultDepthIn: 2 },
  { id: 'rect-9x13', label: '9×13" Rectangle', metricLabel: '23×33 cm', shape: 'rect', dimAIn: 9, dimBIn: 13, defaultDepthIn: 2 },
  { id: 'loaf-8.5x4.5', label: '8.5×4.5" Loaf', metricLabel: '22×11 cm', shape: 'loaf', dimAIn: 8.5, dimBIn: 4.5, defaultDepthIn: 2.5 },
  { id: 'loaf-9x5', label: '9×5" Loaf', metricLabel: '23×13 cm', shape: 'loaf', dimAIn: 9, dimBIn: 5, defaultDepthIn: 2.5 }
];

export function getPanPresetById(id: string): PanPreset {
  return PAN_PRESETS.find((p) => p.id === id) ?? PAN_PRESETS.find((p) => p.id === 'round-8')!;
}

export function calculatePanAreaSqIn(shape: PanShape, dimAIn: number, dimBIn: number): number {
  if (shape === 'round') {
    const r = dimAIn / 2;
    return Math.PI * r * r;
  }
  if (shape === 'square') {
    return dimAIn * dimAIn;
  }
  return dimAIn * dimBIn;
}

export function formatAreaSqIn(sqIn: number): string {
  return sqIn.toFixed(1);
}

export function formatAreaCm2(sqIn: number): number {
  return Math.round(sqIn * SQ_IN_TO_CM2);
}

export function calculatePanConversion(
  recipePan: PanPreset,
  yourPan: PanPreset,
  options?: { recipeDepthIn?: number; yourDepthIn?: number; sampleGrams?: number }
): PanConversionResult {
  const recipeDepthIn =
    options?.recipeDepthIn && options.recipeDepthIn > 0
      ? options.recipeDepthIn
      : recipePan.defaultDepthIn;
  const yourDepthIn =
    options?.yourDepthIn && options.yourDepthIn > 0
      ? options.yourDepthIn
      : yourPan.defaultDepthIn;
  const sampleGrams =
    typeof options?.sampleGrams === 'number' && isFinite(options.sampleGrams) && options.sampleGrams >= 0
      ? options.sampleGrams
      : 250;

  const recipeAreaSqIn = calculatePanAreaSqIn(recipePan.shape, recipePan.dimAIn, recipePan.dimBIn);
  const yourAreaSqIn = calculatePanAreaSqIn(yourPan.shape, yourPan.dimAIn, yourPan.dimBIn);

  const depthDiffers = Math.abs(yourDepthIn - recipeDepthIn) > 0.01;
  const mode: 'area' | 'volume' = depthDiffers ? 'volume' : 'area';

  const rawMultiplier = depthDiffers
    ? (yourAreaSqIn * yourDepthIn) / (recipeAreaSqIn * recipeDepthIn)
    : yourAreaSqIn / recipeAreaSqIn;

  const roundedMultiplier = Math.round((rawMultiplier + Number.EPSILON) * 100) / 100;
  const multiplierFormatted = roundedMultiplier.toFixed(2);
  const workedGrams = Math.round(sampleGrams * roundedMultiplier);

  let bakeTimeNote: string;
  if (Math.abs(roundedMultiplier - 1) <= 0.03 && !depthDiffers) {
    bakeTimeNote = 'Nearly identical batter volume. Keep the recipe oven temperature and start checking around the listed bake time.';
  } else if (depthDiffers && yourDepthIn > recipeDepthIn + 0.1) {
    bakeTimeNote = 'Deeper batter takes longer to set at the center. Drop the oven by 15°C (25°F) and bake longer until a toothpick comes out clean.';
  } else if (depthDiffers && yourDepthIn < recipeDepthIn - 0.1) {
    bakeTimeNote = 'Shallower pan bakes faster. Start checking 5 to 10 minutes before the recipe’s minimum time so edges stay tender.';
  } else if (roundedMultiplier > 1.03) {
    bakeTimeNote = 'Larger pan surface holds batter at the same depth with more total mass. Check 5 minutes early or late depending on oven airflow, and never fill a tin over two-thirds full.';
  } else {
    bakeTimeNote = 'Smaller tin finishes faster at the edges. Check 5 to 10 minutes early and cover loosely with foil if the top browns fast.';
  }

  return {
    recipePan,
    yourPan,
    recipeDepthIn,
    yourDepthIn,
    recipeAreaSqIn,
    recipeAreaCm2: formatAreaCm2(recipeAreaSqIn),
    yourAreaSqIn,
    yourAreaCm2: formatAreaCm2(yourAreaSqIn),
    rawMultiplier,
    roundedMultiplier,
    multiplierFormatted,
    mode,
    sampleGrams,
    workedGrams,
    bakeTimeNote
  };
}
