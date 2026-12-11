import {
  PAN_PRESETS,
  PAN_SHAPE_LABELS,
  type PanShape,
  calculatePanConversion,
  formatAreaSqIn,
  getPanPresetById
} from '../utils/cakeTin.ts';

const SHAPE_ORDER: PanShape[] = ['round', 'square', 'rect', 'loaf'];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPanOptionsHtml(selectedId: string): string {
  return SHAPE_ORDER.map((shape) => {
    const items = PAN_PRESETS.filter((p) => p.shape === shape);
    const options = items
      .map(
        (pan) =>
          `<option value="${pan.id}" ${pan.id === selectedId ? 'selected' : ''}>${escapeHtml(pan.label)} (${escapeHtml(pan.metricLabel)})</option>`
      )
      .join('');
    return `<optgroup label="${escapeHtml(PAN_SHAPE_LABELS[shape])}">${options}</optgroup>`;
  }).join('');
}

export class CakeTinConverterComponent {
  private container: HTMLElement;
  private recipePanId: string = 'round-8';
  private yourPanId: string = 'round-9';
  private recipeDepthIn: number = 2;
  private yourDepthIn: number = 2;
  private sampleGrams: number = 250;

  constructor(containerId: string) {
    const el = document.getElementById(containerId);
    if (!el) throw new Error(`Container #${containerId} not found`);
    this.container = el;
    this.renderShell();
    this.updateResults();
    this.bindEvents();
  }

  private renderShell(): void {
    this.container.innerHTML = `
      <div class="calculator-card tin-card">
        <div class="tin-selectors-grid">
          <div class="form-group">
            <label class="form-label" for="tin-recipe-select">Recipe pan</label>
            <select id="tin-recipe-select" class="form-select tin-select">
              ${buildPanOptionsHtml(this.recipePanId)}
            </select>
          </div>

          <div class="tin-swap-col">
            <button type="button" class="swap-btn tin-swap-btn" id="tin-swap-btn" title="Swap recipe and your pan" aria-label="Swap recipe pan and your pan">
              &#8644;
            </button>
          </div>

          <div class="form-group">
            <label class="form-label" for="tin-your-select">Your pan</label>
            <select id="tin-your-select" class="form-select tin-select">
              ${buildPanOptionsHtml(this.yourPanId)}
            </select>
          </div>
        </div>

        <div class="tin-depth-row">
          <div class="tin-depth-field">
            <label class="tin-mini-label" for="tin-recipe-depth">Recipe pan depth (in)</label>
            <input type="number" id="tin-recipe-depth" class="form-input tin-depth-input" value="${this.recipeDepthIn}" min="0.5" max="8" step="0.25" />
          </div>
          <div class="tin-depth-field">
            <label class="tin-mini-label" for="tin-your-depth">Your pan depth (in)</label>
            <input type="number" id="tin-your-depth" class="form-input tin-depth-input" value="${this.yourDepthIn}" min="0.5" max="8" step="0.25" />
          </div>
          <div class="tin-depth-field">
            <label class="tin-mini-label" for="tin-sample-grams">Sample ingredient weight (g)</label>
            <input type="number" id="tin-sample-grams" class="form-input tin-depth-input" value="${this.sampleGrams}" min="0" max="10000" step="10" />
          </div>
        </div>

        <div class="results-box tin-result-box" aria-live="polite">
          <div class="tin-result-top">
            <div class="tin-multiplier-row">
              <span class="result-number" id="tin-multiplier-val">1.27&times;</span>
              <span class="result-unit" id="tin-multiplier-unit">batter multiplier</span>
            </div>
            <span class="tin-mode-badge" id="tin-mode-badge">Area ratio</span>
          </div>

          <p class="tin-area-summary" id="tin-area-summary"></p>

          <div class="tin-worked-card">
            <span class="tin-worked-label">Worked flour example</span>
            <div class="tin-worked-main" id="tin-worked-text"></div>
            <div class="tin-worked-links">
              <a href="/?grams=318&amp;ingredient=flour" id="tin-cup-link" class="tin-action-link">Convert 318g flour to cups &rarr;</a>
              <a href="/recipe-parser/" class="tin-action-link">Scale a whole recipe in Recipe Parser &rarr;</a>
            </div>
          </div>

          <div class="provenance-card tin-bake-note-card">
            <div class="provenance-line">
              <span class="provenance-label">Oven &amp; bake time:</span>
              <span id="tin-bake-note"></span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private updateResults(): void {
    const recipePan = getPanPresetById(this.recipePanId);
    const yourPan = getPanPresetById(this.yourPanId);
    const res = calculatePanConversion(recipePan, yourPan, {
      recipeDepthIn: this.recipeDepthIn,
      yourDepthIn: this.yourDepthIn,
      sampleGrams: this.sampleGrams
    });

    const multEl = document.getElementById('tin-multiplier-val');
    if (multEl) multEl.textContent = `${res.multiplierFormatted}\u00D7`;

    const modeEl = document.getElementById('tin-mode-badge');
    if (modeEl) {
      modeEl.textContent =
        res.mode === 'volume'
          ? `Volume ratio (${res.recipeDepthIn}" vs ${res.yourDepthIn}" deep)`
          : 'Area ratio (equal depth)';
    }

    const areaSummary = document.getElementById('tin-area-summary');
    if (areaSummary) {
      areaSummary.textContent = `${res.recipePan.label} (${formatAreaSqIn(res.recipeAreaSqIn)} sq in / ${res.recipeAreaCm2} cm\u00B2) \u2192 ${res.yourPan.label} (${formatAreaSqIn(res.yourAreaSqIn)} sq in / ${res.yourAreaCm2} cm\u00B2)`;
    }

    const workedEl = document.getElementById('tin-worked-text');
    if (workedEl) {
      workedEl.textContent = `${res.sampleGrams}g flour \u00D7 ${res.multiplierFormatted} = ${res.workedGrams}g`;
    }

    const cupLink = document.getElementById('tin-cup-link') as HTMLAnchorElement | null;
    if (cupLink) {
      cupLink.href = `/?grams=${res.workedGrams}&ingredient=flour`;
      cupLink.textContent = `Convert ${res.workedGrams}g flour to cups \u2192`;
    }

    const noteEl = document.getElementById('tin-bake-note');
    if (noteEl) {
      noteEl.textContent = res.bakeTimeNote;
    }
  }

  private bindEvents(): void {
    const recipeSelect = document.getElementById('tin-recipe-select') as HTMLSelectElement | null;
    const yourSelect = document.getElementById('tin-your-select') as HTMLSelectElement | null;
    const swapBtn = document.getElementById('tin-swap-btn');
    const recipeDepthEl = document.getElementById('tin-recipe-depth') as HTMLInputElement | null;
    const yourDepthEl = document.getElementById('tin-your-depth') as HTMLInputElement | null;
    const sampleGramsEl = document.getElementById('tin-sample-grams') as HTMLInputElement | null;

    recipeSelect?.addEventListener('change', () => {
      this.recipePanId = recipeSelect.value;
      const preset = getPanPresetById(this.recipePanId);
      this.recipeDepthIn = preset.defaultDepthIn;
      if (recipeDepthEl) recipeDepthEl.value = String(this.recipeDepthIn);
      this.updateResults();
    });

    yourSelect?.addEventListener('change', () => {
      this.yourPanId = yourSelect.value;
      const preset = getPanPresetById(this.yourPanId);
      this.yourDepthIn = preset.defaultDepthIn;
      if (yourDepthEl) yourDepthEl.value = String(this.yourDepthIn);
      this.updateResults();
    });

    swapBtn?.addEventListener('click', () => {
      const prevRecipe = this.recipePanId;
      const prevRecipeDepth = this.recipeDepthIn;
      this.recipePanId = this.yourPanId;
      this.yourPanId = prevRecipe;
      this.recipeDepthIn = this.yourDepthIn;
      this.yourDepthIn = prevRecipeDepth;
      if (recipeSelect) recipeSelect.value = this.recipePanId;
      if (yourSelect) yourSelect.value = this.yourPanId;
      if (recipeDepthEl) recipeDepthEl.value = String(this.recipeDepthIn);
      if (yourDepthEl) yourDepthEl.value = String(this.yourDepthIn);
      this.updateResults();
    });

    recipeDepthEl?.addEventListener('input', () => {
      const val = parseFloat(recipeDepthEl.value);
      if (isFinite(val) && val > 0) {
        this.recipeDepthIn = Math.min(val, 12);
        this.updateResults();
      }
    });

    yourDepthEl?.addEventListener('input', () => {
      const val = parseFloat(yourDepthEl.value);
      if (isFinite(val) && val > 0) {
        this.yourDepthIn = Math.min(val, 12);
        this.updateResults();
      }
    });

    sampleGramsEl?.addEventListener('input', () => {
      const val = parseFloat(sampleGramsEl.value);
      if (isFinite(val) && val >= 0) {
        this.sampleGrams = Math.min(val, 25000);
        this.updateResults();
      } else if (sampleGramsEl.value.trim() === '') {
        this.sampleGrams = 0;
        this.updateResults();
      }
    });
  }
}
