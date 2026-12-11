/**
 * Global Navigation & Mobile Menu Handler
 */
export function initNavigation() {
  const menuBtn = document.getElementById('mobile-menu-toggle');
  const overlay = document.getElementById('mobile-nav-overlay');
  const closeBtn = document.getElementById('mobile-menu-close');

  // Mobile Drawer Toggle
  if (menuBtn && overlay) {
    function openMenu() {
      overlay?.classList.add('open');
      overlay?.setAttribute('aria-hidden', 'false');
      menuBtn?.setAttribute('aria-expanded', 'true');
      document.body.classList.add('menu-open');
      closeBtn?.focus();
    }

    function closeMenu() {
      overlay?.classList.remove('open');
      overlay?.setAttribute('aria-hidden', 'true');
      menuBtn?.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
      menuBtn?.focus();
    }

    menuBtn.addEventListener('click', () => {
      const isOpen = overlay.classList.contains('open');
      if (isOpen) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', closeMenu);
    }

    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && overlay.classList.contains('open')) {
        closeMenu();
      }
    });
  }

  // Desktop Dropdowns (Keyboard, Touch, Hover & Scroll Accessibility)
  const dropdownItems = document.querySelectorAll<HTMLElement>('.nav-item.has-dropdown');
  let openedScrollY = window.scrollY;
  let clearSuppressArmed = false;

  function clearSuppressedOnMove() {
    if (clearSuppressArmed) return;
    clearSuppressArmed = true;
    window.addEventListener(
      'pointermove',
      () => {
        clearSuppressArmed = false;
        dropdownItems.forEach((item) => item.classList.remove('dropdown-suppressed'));
      },
      { once: true, passive: true }
    );
  }

  function closeAllDropdowns(opts?: { blurFocused?: boolean; suppressHover?: boolean }) {
    dropdownItems.forEach((item) => {
      item.classList.remove('active');
      item.querySelector('.dropdown-toggle')?.setAttribute('aria-expanded', 'false');
      if (opts?.suppressHover) {
        item.classList.add('dropdown-suppressed');
      }
      if (opts?.blurFocused && document.activeElement && item.contains(document.activeElement)) {
        (document.activeElement as HTMLElement).blur();
      }
    });
    if (opts?.suppressHover) {
      clearSuppressedOnMove();
    }
  }

  dropdownItems.forEach((item) => {
    const toggle = item.querySelector<HTMLButtonElement>('.dropdown-toggle');
    if (!toggle) return;

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isActive = item.classList.contains('active');
      if (isActive) {
        closeAllDropdowns({ blurFocused: true, suppressHover: true });
        return;
      }

      closeAllDropdowns();
      item.classList.remove('dropdown-suppressed');
      item.classList.add('active');
      toggle.setAttribute('aria-expanded', 'true');
      openedScrollY = window.scrollY;
    });
  });

  // Close dropdowns on scroll so menus never float over scrolled content
  window.addEventListener(
    'scroll',
    () => {
      const hasOpenOrHovered = Array.from(dropdownItems).some(
        (item) =>
          item.classList.contains('active') ||
          item.matches(':hover') ||
          (document.activeElement !== null && item.contains(document.activeElement))
      );
      if (hasOpenOrHovered || Math.abs(window.scrollY - openedScrollY) > 12) {
        closeAllDropdowns({ blurFocused: true, suppressHover: true });
        openedScrollY = window.scrollY;
      }
    },
    { passive: true }
  );

  // Close dropdowns on click outside
  document.addEventListener('click', (e) => {
    if (!(e.target as HTMLElement)?.closest('.nav-item.has-dropdown')) {
      closeAllDropdowns();
    }
  });

  // Close dropdowns on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns({ blurFocused: true, suppressHover: true });
    }
  });
}

