import { CalculatorComponent } from './components/calculator.ts';
import { RecipeParserComponent } from './components/recipeParser.ts';
import { CakeTinConverterComponent } from './components/cakeTinConverter.ts';
import { initNavigation } from './components/navigation.ts';
import { initContactForm } from './components/contactForm.ts';
import { INGREDIENTS } from './data/ingredients.ts';
import { CUP_STANDARDS } from './data/cupStandards.ts';

const VALID_INGREDIENT_IDS = new Set(INGREDIENTS.map(i => i.id));
const VALID_CUP_STANDARD_IDS = new Set(Object.keys(CUP_STANDARDS));

function syncStickyHeaderHeight() {
  const header = document.querySelector<HTMLElement>('.site-header');
  if (header) {
    document.documentElement.style.setProperty('--site-header-h', `${header.offsetHeight}px`);
  }
}

function initResponsiveTables() {
  const wrappers = document.querySelectorAll<HTMLElement>('.table-wrapper');
  wrappers.forEach((wrapper) => {
    if (wrapper.closest('#calculator-app') || wrapper.parentElement?.classList.contains('table-scroll-shell')) {
      return;
    }

    const shell = document.createElement('div');
    shell.className = 'table-scroll-shell';
    const inlineMaxW = wrapper.style.maxWidth;
    const inlineMargin = wrapper.style.margin;
    if (inlineMaxW) {
      shell.style.maxWidth = inlineMaxW;
    }
    if (inlineMargin) {
      shell.style.margin = inlineMargin;
    }
    wrapper.parentNode?.insertBefore(shell, wrapper);
    shell.appendChild(wrapper);

    const updateFade = () => {
      const canScrollRight = wrapper.scrollWidth - wrapper.clientWidth - wrapper.scrollLeft > 4;
      shell.classList.toggle('has-scroll-right', canScrollRight);
    };

    wrapper.addEventListener('scroll', updateFade, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(updateFade).observe(wrapper);
    } else {
      window.addEventListener('resize', updateFade, { passive: true });
    }
    updateFade();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  syncStickyHeaderHeight();
  window.addEventListener('resize', syncStickyHeaderHeight, { passive: true });
  initResponsiveTables();

  // Initialize mobile navigation drawer & menu toggle
  initNavigation();

  // Initialize contact form if present on current page
  initContactForm();

  // Initialize print chart button if present
  const printBtn = document.getElementById('btn-print-chart');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    });
  }

  // Initialize embed code format switch & one-click copy (/conversion-chart/)
  const embedTextarea = document.getElementById('embed-chart-code') as HTMLTextAreaElement | null;
  if (embedTextarea) {
    const EMBED_SNIPPETS: Record<'svg' | 'png', string> = {
      svg: '<a href="https://thegramstocups.com/conversion-chart/"><img src="https://thegramstocups.com/images/diagrams/grams-to-cups-embed-chart.svg" alt="Grams to cups conversion chart for 14 baking staples" width="760" height="466" loading="lazy" style="max-width:100%;height:auto;"></a><br>Chart by <a href="https://thegramstocups.com/">TheGramstoCups</a> - free grams-to-cups converter for 64 ingredients',
      png: '<a href="https://thegramstocups.com/conversion-chart/"><img src="https://thegramstocups.com/images/grams-to-cups-chart-pinterest.png" alt="Grams to cups conversion chart for 14 baking staples" width="500" height="750" loading="lazy" style="max-width:100%;height:auto;"></a><br>Chart by <a href="https://thegramstocups.com/">TheGramstoCups</a> - free grams-to-cups converter for 64 ingredients'
    };

    const formatButtons = document.querySelectorAll<HTMLButtonElement>('.embed-format-btn');
    formatButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const format = btn.getAttribute('data-embed-format') === 'png' ? 'png' : 'svg';
        embedTextarea.value = EMBED_SNIPPETS[format];
        formatButtons.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      });
    });

    const copyBtn = document.getElementById('btn-copy-embed') as HTMLButtonElement | null;
    const copyBtnText = document.getElementById('btn-copy-embed-text');
    let resetCopyTimer: number | undefined;

    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(embedTextarea.value);
          } else {
            embedTextarea.select();
            document.execCommand('copy');
          }
          if (copyBtnText) copyBtnText.textContent = 'Copied!';
          copyBtn.classList.add('is-copied');
          window.clearTimeout(resetCopyTimer);
          resetCopyTimer = window.setTimeout(() => {
            if (copyBtnText) copyBtnText.textContent = 'Copy code';
            copyBtn.classList.remove('is-copied');
          }, 2000);
        } catch {
          embedTextarea.select();
        }
      });
    }
  }

  // If calculator container exists on current page, initialize calculator
  const calcContainer = document.getElementById('calculator-app');
  if (calcContainer) {
    const urlParams = new URLSearchParams(window.location.search);
    const gramsParam = urlParams.get('grams');
    const ingredientParam = urlParams.get('ingredient');
    const cupParam = urlParams.get('cup');
    const dirParam = urlParams.get('dir');

    const initialState: Record<string, any> = {};

    const dataIng = calcContainer.getAttribute('data-ingredient');
    const dataVal = calcContainer.getAttribute('data-value');
    const dataDir = calcContainer.getAttribute('data-direction');

    if (dataIng && VALID_INGREDIENT_IDS.has(dataIng)) initialState.ingredientId = dataIng;
    if (dataVal && !isNaN(parseFloat(dataVal))) initialState.value = parseFloat(dataVal);
    if (dataDir === 'ctg' || dataDir === 'cupsToGrams') initialState.direction = 'cupsToGrams';

    if (gramsParam) {
      const parsed = parseFloat(gramsParam);
      // Clamp to [0, 100000] — same upper bound enforced by parseInputValue()
      if (!isNaN(parsed) && isFinite(parsed)) {
        initialState.value = Math.min(Math.max(0, parsed), 100_000);
      }
    }
    if (ingredientParam && VALID_INGREDIENT_IDS.has(ingredientParam)) {
      initialState.ingredientId = ingredientParam;
    }
    if (cupParam && VALID_CUP_STANDARD_IDS.has(cupParam)) {
      initialState.cupStandardId = cupParam;
    }
    if (dirParam === 'ctg' || dirParam === 'cupsToGrams') {
      initialState.direction = 'cupsToGrams';
      if (!gramsParam && !dataVal) initialState.value = 1;
    }

    new CalculatorComponent('calculator-app', initialState);
  }

  // Initialize Recipe Parser tool if present on current page
  const parserContainer = document.getElementById('recipe-parser-app');
  if (parserContainer) {
    new RecipeParserComponent('recipe-parser-app');
  }

  // Initialize Cake Tin Converter tool if present on current page
  const cakeTinContainer = document.getElementById('cake-tin-app');
  if (cakeTinContainer) {
    new CakeTinConverterComponent('cake-tin-app');
  }
});
