/**
 * ============================================================
 * main.js — Core Application Logic
 * ============================================================
 */

/* ----------------------------------------------------------
   Global Initialization
   ---------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
    // ── CRITICAL: Run Page Logic FIRST ──
    try {
        const page = document.body.dataset.page;
        console.log('[ResepKu] Page detected (v2):', page);

        // Immediate Execution Switch
        if (page === 'detail') {
            initDetailPage();
        } else if (page === 'recipes') {
            initRecipesPage();
        } else if (page === 'home') {
            initHomePage();
        } else if (page === 'favorites') {
            initFavoritesPage();
        }
    } catch (e) {
        console.error('[ResepKu] CRITICAL INIT ERROR:', e);
    }

    // ── Secondary: Run UI Enhancements ──
    try {
        setActiveNav();
        const darkBtn = document.getElementById('darkModeToggle');
        if (darkBtn) darkBtn.addEventListener('click', toggleDarkMode);

        // Try helpers individually so one failure doesn't block others
        safeRun(initDarkMode, 'Dark Mode');
        safeRun(initMobileMenu, 'Mobile Menu');
        safeRun(initBackToTop, 'Back To Top');
        safeRun(initScrollAnimations, 'Scroll Anims');
        safeRun(initLazyLoading, 'Lazy Load');
        safeRun(initHeaderScroll, 'Header Scroll');
    } catch (e) {
        console.warn('[ResepKu] UI init error (non-fatal):', e);
    }
});

/**
 * Safe execution helper
 */
function safeRun(fn, name) {
    try { fn(); } catch (e) { console.warn(`[Init] ${name} error:`, e); }
}

/* ... (Shared UI functions: setActiveNav, initHeaderScroll, etc.) ... */

function setActiveNav() {
    const page = document.body.dataset.page;
    if (!page) return; // Guard clause
    const links = document.querySelectorAll('.nav-link');
    links.forEach(link => {
        const href = link.getAttribute('href');
        if (
            (page === 'home' && (href === 'index.html' || href === './')) ||
            (page === 'recipes' && href === 'recipes.html') ||
            (page === 'favorites' && href === 'favorites.html') ||
            (page === 'about' && href === 'about.html')
        ) {
            link.classList.add('active');
        }
    });
}

function initHeaderScroll() {
    const header = document.getElementById('siteHeader');
    if (!header) return;
    let ticking = false;
    function updateHeader() {
        if (window.scrollY > 10) header.classList.add('scrolled');
        else header.classList.remove('scrolled');
        ticking = false;
    }
    window.addEventListener('scroll', () => {
        if (!ticking) { requestAnimationFrame(updateHeader); ticking = true; }
    }, { passive: true });
    updateHeader();
}

/* ===========================================================
   HOME PAGE
   =========================================================== */

async function initHomePage() {
    console.log('[Home] Init');
    loadFeaturedRecipes();
    loadCategorySlider();
    loadCuisineList();
}

async function loadFeaturedRecipes() {
    const container = document.getElementById('featuredRecipes');
    if (!container) return;
    container.innerHTML = generateSkeletons(6);
    try {
        const meals = await getRandomMeals(6);
        container.innerHTML = meals.map(meal => createRecipeCard(meal)).join('');
        observeNewLazyImages(container);
        attachFavButtons(container);
    } catch (error) {
        container.innerHTML = '<p>Could not load recipes.</p>';
    }
}

async function loadCategorySlider() {
    const container = document.getElementById('categorySlider');
    if (!container) return;
    try {
        const categories = await getCategories();
        container.innerHTML = categories.map(cat => `
      <a href="recipes.html?category=${encodeURIComponent(cat.strCategory)}" class="category-slide">
        <img class="lazy category-img" data-src="${cat.strCategoryThumb}" alt="${cat.strCategory}" 
             src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Crect fill='%23f0e6d3' width='120' height='120'/%3E%3C/svg%3E"/>
        <span class="category-name">${cat.strCategory}</span>
      </a>`).join('');
        observeNewLazyImages(container);
    } catch (error) { container.innerHTML = ''; }
}

async function loadCuisineList() {
    const container = document.getElementById('cuisineList');
    if (!container) return;
    try {
        const areas = await listAreas();
        const sortedAreas = areas.filter(a => a.strArea !== 'Unknown').sort((a, b) => a.strArea.localeCompare(b.strArea));
        container.innerHTML = sortedAreas.map(area => `
      <a href="recipes.html?area=${encodeURIComponent(area.strArea)}" class="cuisine-pill">${area.strArea}</a>`).join('');
    } catch (error) { container.innerHTML = ''; }
}

/* ===========================================================
   RECIPES PAGE (FIXED)
   =========================================================== */

let recipesState = { category: '', area: '', search: '', isLoading: false };

async function initRecipesPage() {
    console.group('[Recipes] Initializing...');

    // ── Step 1: Read URL Parameters (STRICT) ──
    const params = new URLSearchParams(window.location.search);
    const urlCategory = params.get('category');
    const urlArea = params.get('area');
    const urlSearch = params.get('q');

    console.log('[Recipes] URL Params detected:', { category: urlCategory, area: urlArea, search: urlSearch });

    // ── Step 2: Set Initial State ──
    if (urlCategory) recipesState.category = urlCategory;
    if (urlArea) recipesState.area = urlArea;
    if (urlSearch) recipesState.search = urlSearch;

    // ── Step 3: Fetch Recipes Immediately ──
    await loadRecipes();

    // ── Step 4: Populate Dropdowns (Background) ──
    populateFilters().then(() => {
        const catSelect = document.getElementById('categoryFilter');
        const areaSelect = document.getElementById('areaFilter');
        if (urlCategory && catSelect) catSelect.value = urlCategory;
        if (urlArea && areaSelect) areaSelect.value = urlArea;
    });

    // ── Step 5: Setup Listeners ──
    setupRecipeEventListeners();

    console.groupEnd();
}

function setupRecipeEventListeners() {
    const catSelect = document.getElementById('categoryFilter');
    const areaSelect = document.getElementById('areaFilter');
    const searchInput = document.getElementById('recipeSearch');

    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            recipesState.search = e.target.value.trim();
            recipesState.category = '';
            recipesState.area = '';
            if (recipesState.search) {
                if (catSelect) catSelect.value = '';
                if (areaSelect) areaSelect.value = '';
            }
            loadRecipes();
        }, 500));
    }

    if (catSelect) {
        catSelect.addEventListener('change', (e) => {
            recipesState.category = e.target.value;
            recipesState.area = '';
            recipesState.search = '';
            if (areaSelect) areaSelect.value = '';
            if (searchInput) searchInput.value = '';
            loadRecipes();
        });
    }

    if (areaSelect) {
        areaSelect.addEventListener('change', (e) => {
            recipesState.area = e.target.value;
            recipesState.category = '';
            recipesState.search = '';
            if (catSelect) catSelect.value = '';
            if (searchInput) searchInput.value = '';
            loadRecipes();
        });
    }
}

async function populateFilters() {
    try {
        const [cats, areas] = await Promise.all([listCategories(), listAreas()]);
        const catSelect = document.getElementById('categoryFilter');
        const areaSelect = document.getElementById('areaFilter');

        if (catSelect) {
            cats.sort((a, b) => a.strCategory.localeCompare(b.strCategory)).forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.strCategory;
                opt.textContent = c.strCategory;
                catSelect.appendChild(opt);
            });
        }
        if (areaSelect) {
            areas.filter(a => a.strArea !== 'Unknown').sort((a, b) => a.strArea.localeCompare(b.strArea)).forEach(a => {
                const opt = document.createElement('option');
                opt.value = a.strArea;
                opt.textContent = a.strArea;
                areaSelect.appendChild(opt);
            });
        }
    } catch (e) {
        console.error('[Helper] Filter population failed', e);
    }
}

async function loadRecipes() {
    const container = document.getElementById('recipesGrid');
    const info = document.getElementById('resultsInfo');
    if (!container) return;

    if (recipesState.isLoading) return;
    recipesState.isLoading = true;

    container.innerHTML = generateSkeletons(8);
    if (info) info.textContent = 'Finding recipes...';

    try {
        let meals = [];
        if (recipesState.search) {
            meals = await searchMealsByName(recipesState.search);
        } else if (recipesState.category) {
            meals = await filterByCategory(recipesState.category);
        } else if (recipesState.area) {
            meals = await filterByArea(recipesState.area);
        } else {
            meals = await searchMealsByName('');
        }

        if (!meals || meals.length === 0) {
            container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🔍</div>
          <h3>No recipes found</h3>
          <p>Try different keywords or filters.</p>
        </div>`;
            if (info) info.textContent = 'No results found';
        } else {
            const validMeals = meals.filter(m => m.idMeal);
            container.innerHTML = validMeals.slice(0, 24).map(m => createRecipeCard(m)).join('');
            observeNewLazyImages(container);
            attachFavButtons(container);
            if (info) info.textContent = `${validMeals.length} recipes found`;
        }
    } catch (error) {
        container.innerHTML = '<div class="error-state"><p>Error loading recipes. Please retry.</p></div>';
    } finally {
        recipesState.isLoading = false;
    }
}


/* ===========================================================
   RECIPE DETAIL PAGE (Critical Fix)
   =========================================================== */

async function initDetailPage() {
    console.log('[Detail] Init Function START');

    // ── Step 1: Get Container (Fail Fast) ──
    const container = document.getElementById('recipeDetail');
    if (!container) {
        console.error('[Detail] #recipeDetail not found!');
        return;
    }

    // ── Step 2: Read ID (Fail Fast) ──
    const urlParams = new URLSearchParams(window.location.search);

    // CRITICAL FIX: Check BOTH 'id' and 'idMeal'
    // Matches prompt requirement: const mealId = params.get("id") || params.get("idMeal");
    const mealId = urlParams.get('id') || urlParams.get('idMeal');

    console.log(`[Detail] URL Search: "${window.location.search}"`);
    console.log(`[Detail] Resolved ID: "${mealId}"`);

    if (!mealId) {
        console.warn('[Detail] No ID parameter found (checked "id" and "idMeal").');
        showEmptyState(container, 'No recipe selected', 'Please return to recipes list.');
        return;
    }

    // ── Step 3: Show Loading ──
    container.innerHTML = '<div class="detail-loading"><div class="spinner"></div><p>Fetching recipe...</p></div>';

    // ── Step 4: Fetch Data ──
    try {
        console.log(`[Detail] Fetching: ${mealId}`);
        const meal = await getMealById(mealId);

        if (!meal) {
            console.error('[Detail] Fetch successful but meal is null.');
            showEmptyState(container, 'Recipe not found', 'Invalid ID reference.');
        } else {
            console.log('[Detail] Rendering:', meal.strMeal);
            renderRecipeDetail(meal, container);
        }
    } catch (e) {
        console.error('[Detail] Fetch Error:', e);
        showEmptyState(container, 'Connection Error', 'Could not load recipe details.');
    }
}

function showEmptyState(container, title, msg) {
    container.innerHTML = `
    <div class="empty-state">
      <div class="empty-icon">📋</div>
      <h3>${title}</h3>
      <p>${msg}</p>
      <a href="recipes.html" class="btn btn-primary">Browse Recipes</a>
    </div>`;
}

function renderRecipeDetail(meal, container) {
    const ingredients = extractIngredients(meal);
    const youtubeUrl = getYouTubeEmbedUrl(meal);
    const isFav = isFavorite(meal.idMeal);

    document.title = `${meal.strMeal} — ResepKu`;

    const instructions = meal.strInstructions
        ? meal.strInstructions.split(/\r?\n/).filter(line => line.trim() !== '').map(step => `<li>${step.trim()}</li>`).join('')
        : '<li>No instructions.</li>';

    container.innerHTML = `
    <article class="recipe-detail detail-fade-in">
      <div class="detail-hero">
        <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="detail-img" />
        <div class="detail-hero-overlay">
          <h1 class="detail-title">${meal.strMeal}</h1>
          <div class="detail-meta">
            ${meal.strCategory ? `<span class="detail-tag">${meal.strCategory}</span>` : ''}
            ${meal.strArea ? `<span class="detail-tag">${meal.strArea}</span>` : ''}
          </div>
        </div>
      </div>
      <div class="detail-actions">
        <button class="btn btn-fav-large ${isFav ? 'is-fav' : ''}" id="detailFavBtn">
          <span>${isFav ? 'Saved' : 'Save Recipe'}</span>
        </button>
      </div>
      <section class="detail-section">
        <h2>Ingredients</h2>
        <div class="ingredients-grid">
          ${ingredients.map(ing => `
            <div class="ingredient-item">
              <img src="${getIngredientThumb(ing.ingredient)}" width="40" />
              <span>${ing.ingredient} (${ing.measure})</span>
            </div>`).join('')}
        </div>
      </section>
      <section class="detail-section">
        <h2>Instructions</h2>
        <ol>${instructions}</ol>
      </section>
      ${youtubeUrl ? `<section class="detail-section"><div class="video-wrapper"><iframe src="${youtubeUrl}" class="video-frame"></iframe></div></section>` : ''}
    </article>`;

    // Fav button logic
    const favBtn = document.getElementById('detailFavBtn');
    if (favBtn) {
        favBtn.addEventListener('click', () => {
            const nowFav = toggleFavorite(meal);
            favBtn.classList.toggle('is-fav', nowFav);
            favBtn.querySelector('span').textContent = nowFav ? 'Saved' : 'Save Recipe';
            showToast(nowFav ? 'Saved!' : 'Removed');
        });
    }
}

/* ===========================================================
   FAVORITES PAGE
   =========================================================== */

function initFavoritesPage() {
    const container = document.getElementById('favoritesGrid');
    if (!container) return;
    const favorites = getFavorites().filter(f => f.idMeal);

    if (favorites.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No favorites yet.</p><a href="recipes.html" class="btn">Browse</a></div>';
        return;
    }

    container.innerHTML = favorites.map(meal => createRecipeCard(meal)).join('');

    // Remove handlers (Fix: target .btn-fav, not .btn-remove)
    // Note: createRecipeCard generates .btn-fav
    container.querySelectorAll('.btn-fav').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const id = btn.dataset.id;
            if (id) {
                removeFavorite(id);
                initFavoritesPage(); // Re-render immediately
                showToast('Removed from favorites');
            }
        });
    });
}

// Shared: Attach Fav Buttons
function attachFavButtons(container) {
    container.querySelectorAll('.btn-fav').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const id = btn.dataset.id;
            if (!id) return;
            const card = btn.closest('.card');
            const meal = {
                idMeal: id,
                strMeal: card.querySelector('.card-title a')?.textContent,
                strMealThumb: card.querySelector('.card-img')?.dataset.src || card.querySelector('.card-img')?.src,
                strCategory: card.querySelector('.card-tag')?.textContent || '',
                strArea: card.querySelector('.area-tag')?.textContent || ''
            };
            const nowFav = toggleFavorite(meal);
            btn.classList.toggle('is-fav', nowFav);
            showToast(nowFav ? 'Saved' : 'Removed');
        });
    });
}
