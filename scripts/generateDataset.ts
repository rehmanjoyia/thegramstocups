import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { INGREDIENTS } from '../src/data/ingredients.ts';
import { CUP_STANDARDS } from '../src/data/cupStandards.ts';

export interface DatasetRow {
  ingredient: string;
  prep_state: string;
  grams_per_us_cup: number;
  grams_per_metric_cup: number;
  grams_per_us_tbsp: number;
  grams_per_us_tsp: number;
  source_name: string;
  source_url: string;
  notes: string;
}

const COLUMNS: (keyof DatasetRow)[] = [
  'ingredient',
  'prep_state',
  'grams_per_us_cup',
  'grams_per_metric_cup',
  'grams_per_us_tbsp',
  'grams_per_us_tsp',
  'source_name',
  'source_url',
  'notes'
];

function roundHalfUp(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * factor) / factor;
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildDatasetRows(): DatasetRow[] {
  const metricCupMl = CUP_STANDARDS.metric.volumeMl;
  return INGREDIENTS.map((item) => ({
    ingredient: item.name,
    prep_state: item.state,
    grams_per_us_cup: item.gramsPerReferenceCup,
    grams_per_metric_cup: roundHalfUp((item.gramsPerReferenceCup * metricCupMl) / item.referenceCupMl, 1),
    grams_per_us_tbsp: roundHalfUp(item.gramsPerReferenceCup / 16, 1),
    grams_per_us_tsp: roundHalfUp(item.gramsPerReferenceCup / 48, 2),
    source_name: item.primarySource.name,
    source_url: item.primarySource.url ?? '',
    notes: item.notes
  }));
}

export function serializeCsv(rows: DatasetRow[]): string {
  const header = COLUMNS.join(',');
  const lines = rows.map((row) => COLUMNS.map((col) => escapeCsvCell(row[col])).join(','));
  return [header, ...lines].join('\n') + '\n';
}

export function serializeJson(rows: DatasetRow[]): string {
  const payload = {
    dataset: 'TheGramstoCups Ingredient Weight Dataset',
    updated: '2026-12-11',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'Data: TheGramstoCups (thegramstocups.com)',
    source_page: 'https://thegramstocups.com/data/',
    methodology_url: 'https://thegramstocups.com/methodology/',
    cup_standards: {
      us_customary_ml: CUP_STANDARDS.us_customary.volumeMl,
      metric_ml: CUP_STANDARDS.metric.volumeMl,
      us_tbsp_per_cup: 16,
      us_tsp_per_cup: 48
    },
    count: rows.length,
    fields: COLUMNS,
    data: rows
  };
  return JSON.stringify(payload, null, 2) + '\n';
}

function main() {
  const isCheck = process.argv.includes('--check');
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const rootDir = path.resolve(scriptDir, '..');
  const dataDir = path.join(rootDir, 'public', 'data');
  const csvPath = path.join(dataDir, 'grams-per-cup.csv');
  const jsonPath = path.join(dataDir, 'grams-per-cup.json');

  const rows = buildDatasetRows();
  const expectedCsv = serializeCsv(rows);
  const expectedJson = serializeJson(rows);

  if (isCheck) {
    if (!fs.existsSync(csvPath) || !fs.existsSync(jsonPath)) {
      console.error('FAIL: public/data/grams-per-cup.csv or .json is missing. Run node scripts/generateDataset.ts');
      process.exit(1);
    }

    const actualCsv = fs.readFileSync(csvPath, 'utf8');
    const actualJson = fs.readFileSync(jsonPath, 'utf8');

    if (actualCsv !== expectedCsv) {
      console.error('FAIL: public/data/grams-per-cup.csv is out of sync with src/data/ingredients.ts');
      process.exit(1);
    }
    if (actualJson !== expectedJson) {
      console.error('FAIL: public/data/grams-per-cup.json is out of sync with src/data/ingredients.ts');
      process.exit(1);
    }

    const parsed = JSON.parse(actualJson) as { count: number; data: DatasetRow[] };
    const csvLines = actualCsv.trimEnd().split('\n');
    if (csvLines.length !== 65 || parsed.count !== 64 || parsed.data.length !== 64) {
      console.error(`FAIL: Expected 64 rows (65 CSV lines), got CSV=${csvLines.length}, JSON=${parsed.data.length}`);
      process.exit(1);
    }

    const byName = new Map(parsed.data.map((r) => [r.ingredient, r]));
    const flour = byName.get('All-Purpose Flour');
    const sugar = byName.get('Granulated White Sugar');
    const butter = byName.get('Butter');
    const honey = byName.get('Honey');
    const molasses = byName.get('Molasses');

    if (
      !flour ||
      flour.grams_per_us_cup !== 120 ||
      flour.grams_per_metric_cup !== 126.8 ||
      flour.grams_per_us_tbsp !== 7.5 ||
      flour.grams_per_us_tsp !== 2.5 ||
      sugar?.grams_per_us_cup !== 198 ||
      butter?.grams_per_us_cup !== 227 ||
      honey?.grams_per_us_cup !== 339 ||
      molasses?.grams_per_us_cup !== 340
    ) {
      console.error('FAIL: Spot-check mismatch on Flour/Sugar/Butter/Honey/Molasses.');
      process.exit(1);
    }

    console.log(
      `PASS: Dataset parity verified (${parsed.count} rows, CSV ${csvLines.length} lines; Flour 120g/126.8g/7.5g/2.5g, Sugar 198g, Butter 227g, Honey 339g, Molasses 340g).`
    );
    return;
  }

  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(csvPath, expectedCsv, 'utf8');
  fs.writeFileSync(jsonPath, expectedJson, 'utf8');
  console.log(`Generated ${rows.length} rows -> ${csvPath} & ${jsonPath}`);
}

main();
