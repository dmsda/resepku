/**
 * ============================================================
 * utils.js — Utility & Helper Functions
 * ============================================================
 * 
 * Reusable utilities used across all pages:
 *   - Favorites management (localStorage)
 *   - Dark mode toggle & persistence
 *   - Lazy loading images (IntersectionObserver)
 *   - Skeleton loader generation
 *   - Debounce function
 *   - URL parameter helpers
 *   - Back-to-top button
 *   - Scroll animations
 * ============================================================
 */

/* ----------------------------------------------------------
   Constants
   ---------------------------------------------------------- */

const FAVORITES_KEY = 'resepku_favorites';
const THEME_KEY = 'resepku_theme';

/* ----------------------------------------------------------
   Favorites (localStorage)
   ---------------------------------------------------------- */

/**
 * Get all favorite meals from localStorage.
 * @returns {Array<Object>} Array of saved meal objects
 */
function getFavorites() {
    try {
        const data = localStorage.getItem(FAVORITES_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

/**
 * Save a meal to favorites.
 * Stores: idMeal, strMeal, strMealThumb, strCategory, strArea
 * @param {Object} meal — Meal object (full or summary)
 */
function addFavorite(meal) {
    const favorites = getFavorites();
    // Don't add duplicates
    if (favorites.some(fav => fav.idMeal === meal.idMeal)) return;

    favorites.push({
        idMeal: meal.idMeal,
        strMeal: meal.strMeal,
        strMealThumb: meal.strMealThumb,
        strCategory: meal.strCategory || '',
        strArea: meal.strArea || ''
    });
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

/**
 * Remove a meal from favorites by ID.
 * @param {string} id — Meal ID to remove
 */
function removeFavorite(id) {
    const favorites = getFavorites().filter(fav => fav.idMeal !== id);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
}

/**
 * Check if a meal is in favorites.
 * @param {string} id — Meal ID
 * @returns {boolean}
 */
function isFavorite(id) {
    return getFavorites().some(fav => fav.idMeal === id);
}

/**
 * Toggle a meal's favorite status.
 * @param {Object} meal — Full meal object
 * @returns {boolean} New favorite status (true = added, false = removed)
 */
function toggleFavorite(meal) {
    if (isFavorite(meal.idMeal)) {
        removeFavorite(meal.idMeal);
        return false;
    } else {
        addFavorite(meal);
        return true;
    }
}

/* ----------------------------------------------------------
   Dark Mode
   ---------------------------------------------------------- */

/**
 * Initialise dark mode from localStorage preference.
 * Applies the saved theme immediately on page load.
 */
function initDarkMode() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme) {
        document.documentElement.setAttribute('data-theme', savedTheme);
    }
    // Update toggle button icon if it exists
    updateDarkModeIcon();
}

/**
 * Toggle dark mode and persist preference.
 */
function toggleDarkMode() {
    const current = document.documentElement.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem(THEME_KEY, next);
    updateDarkModeIcon();
}

/**
 * Update the dark mode toggle button icon.
 */
function updateDarkModeIcon() {
    const btn = document.getElementById('darkModeToggle');
    if (!btn) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.innerHTML = isDark
        ? '<i class="icon-sun" aria-hidden="true"></i>'
        : '<i class="icon-moon" aria-hidden="true"></i>';
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
}

/* ----------------------------------------------------------
   Lazy Loading Images
   ---------------------------------------------------------- */

/**
 * Set up lazy loading for images with the class "lazy".
 * Uses IntersectionObserver for performance.
 */
function initLazyLoading() {
    if (!('IntersectionObserver' in window)) {
        // Fallback: load all images immediately
        document.querySelectorAll('img.lazy').forEach(img => {
            img.src = img.dataset.src;
            img.classList.remove('lazy');
        });
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                img.classList.add('loaded');
                obs.unobserve(img);
            }
        });
    }, { rootMargin: '100px' });

    document.querySelectorAll('img.lazy').forEach(img => observer.observe(img));
}

/**
 * Observe new lazy images that were added dynamically.
 * Call this after injecting new HTML with lazy images.
 */
function observeNewLazyImages(container) {
    if (!('IntersectionObserver' in window)) {
        container.querySelectorAll('img.lazy').forEach(img => {
            img.src = img.dataset.src;
            img.classList.remove('lazy');
        });
        return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.remove('lazy');
                img.classList.add('loaded');
                obs.unobserve(img);
            }
        });
    }, { rootMargin: '100px' });

    container.querySelectorAll('img.lazy').forEach(img => observer.observe(img));
}

/* ----------------------------------------------------------
   Skeleton Loaders
   ---------------------------------------------------------- */

/**
 * Generate skeleton card HTML for loading states.
 * @param {number} count — Number of skeleton cards to generate
 * @returns {string} HTML string of skeleton cards
 */
function generateSkeletons(count = 6) {
    let html = '';
    for (let i = 0; i < count; i++) {
        html += `
      <div class="card skeleton-card" aria-hidden="true">
        <div class="skeleton skeleton-img"></div>
        <div class="card-body">
          <div class="skeleton skeleton-title"></div>
          <div class="skeleton skeleton-text"></div>
          <div class="skeleton skeleton-text short"></div>
        </div>
      </div>`;
    }
    return html;
}

/* ----------------------------------------------------------
   Recipe Cards
   ---------------------------------------------------------- */

/**
 * Generate a recipe card HTML string.
 * @param {Object} meal — Meal object (can be summary or full)
 * @returns {string} HTML string for the card
 */
function createRecipeCard(meal) {
    if (!meal.idMeal) {
        console.error('[Card] Meal ID missing for:', meal);
        return '';
    }
    // Debug log
    // console.log(`[Card] Generating link for ${meal.strMeal}: recipe-detail.html?id=${meal.idMeal}`);

    const favClass = isFavorite(meal.idMeal) ? 'is-fav' : '';
    const category = meal.strCategory ? `<span class="card-tag">${meal.strCategory}</span>` : '';
    const area = meal.strArea ? `<span class="card-tag area-tag">${meal.strArea}</span>` : '';

    return `
    <article class="card" data-id="${meal.idMeal}">
      <a href="recipe-detail.html?id=${meal.idMeal}" class="card-img-link">
        <img 
          class="lazy card-img" 
          data-src="${meal.strMealThumb}" 
          alt="${meal.strMeal}" 
          width="400" 
          height="400"
          src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 400'%3E%3Crect fill='%23f0e6d3' width='400' height='400'/%3E%3C/svg%3E"
        />
      </a>
      <div class="card-body">
        <div class="card-tags">${category}${area}</div>
        <h3 class="card-title">
          <a href="recipe-detail.html?id=${meal.idMeal}">${meal.strMeal}</a>
        </h3>
        <button class="btn-fav ${favClass}" data-id="${meal.idMeal}" 
                aria-label="${isFavorite(meal.idMeal) ? 'Remove from favorites' : 'Add to favorites'}"
                title="${isFavorite(meal.idMeal) ? 'Remove from favorites' : 'Add to favorites'}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="${isFavorite(meal.idMeal) ? 'currentColor' : 'none'}" 
               stroke="currentColor" stroke-width="2">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
        </button>
      </div>
    </article>`;
}

/* ----------------------------------------------------------
   Debounce
   ---------------------------------------------------------- */

/**
 * Debounce a function — delays execution until the user stops
 * calling it for the specified wait time.
 * @param {Function} fn — Function to debounce
 * @param {number} wait — Delay in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(fn, wait = 300) {
    let timer;
    return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), wait);
    };
}

/* ----------------------------------------------------------
   URL Helpers
   ---------------------------------------------------------- */

/**
 * Get a query parameter value from the current URL.
 * @param {string} name — Parameter name
 * @returns {string|null} Parameter value
 */
function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}

/* ----------------------------------------------------------
   Back-to-Top Button
   ---------------------------------------------------------- */

/**
 * Initialize the back-to-top button.
 * Shows after scrolling 400px and smoothly scrolls to top on click.
 */
function initBackToTop() {
    const btn = document.getElementById('backToTop');
    if (!btn) return;

    window.addEventListener('scroll', () => {
        if (window.scrollY > 400) {
            btn.classList.add('visible');
        } else {
            btn.classList.remove('visible');
        }
    }, { passive: true });

    btn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    });
}

/* ----------------------------------------------------------
   Scroll Animations
   ---------------------------------------------------------- */

/**
 * Initialize scroll-triggered fade-in animations.
 * Elements with the class "animate-on-scroll" will fade in
 * when they enter the viewport.
 */
function initScrollAnimations() {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animated');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });

    document.querySelectorAll('.animate-on-scroll').forEach(el => {
        observer.observe(el);
    });
}

/* ----------------------------------------------------------
   Mobile Menu
   ---------------------------------------------------------- */

/**
 * Initialize the mobile hamburger menu toggle.
 */
function initMobileMenu() {
    const toggle = document.getElementById('menuToggle');
    const nav = document.getElementById('mainNav');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', () => {
        const expanded = toggle.getAttribute('aria-expanded') === 'true';
        toggle.setAttribute('aria-expanded', !expanded);
        nav.classList.toggle('open');
        document.body.classList.toggle('menu-open');
    });

    // Close menu when a link is clicked
    nav.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => {
            nav.classList.remove('open');
            toggle.setAttribute('aria-expanded', 'false');
            document.body.classList.remove('menu-open');
        });
    });
}

/* ----------------------------------------------------------
   Toast / Notification
   ---------------------------------------------------------- */

/**
 * Show a brief toast notification.
 * @param {string} message — Text to display
 * @param {string} type — 'success' or 'error'
 */
function showToast(message, type = 'success') {
    // Remove existing toast if present
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}
