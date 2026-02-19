/**
 * ============================================================
 * api.js — TheMealDB API Abstraction Layer
 * ============================================================
 * 
 * This module wraps all interactions with TheMealDB public API.
 * Every function returns a Promise, includes error handling,
 * and normalises the response data for use across the app.
 * 
 * API Docs: https://www.themealdb.com/api.php
 * ============================================================
 */

const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

/* ----------------------------------------------------------
   Helper: Fetch with error handling
   ---------------------------------------------------------- */

/**
 * Performs a GET request and returns parsed JSON.
 * Throws a user-friendly error on failure.
 * @param {string} url — Full API URL
 * @returns {Promise<Object>} Parsed JSON response
 */
async function apiFetch(url) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Server responded with status ${response.status}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`[API] Fetch failed for: ${url}`, error);
    throw error;
  }
}

/* ----------------------------------------------------------
   Search & Lookup
   ---------------------------------------------------------- */

/**
 * Search meals by name.
 * @param {string} query — Search term (e.g. "chicken")
 * @returns {Promise<Array>} Array of meal objects (or empty array)
 */
async function searchMealsByName(query) {
  const data = await apiFetch(`${API_BASE}/search.php?s=${encodeURIComponent(query)}`);
  return data.meals || [];
}

/**
 * Get full meal details by ID.
 * @param {string|number} id — Meal ID
 * @returns {Promise<Object|null>} Single meal object or null
 */
async function getMealById(id) {
  const data = await apiFetch(`${API_BASE}/lookup.php?i=${id}`);
  return data.meals ? data.meals[0] : null;
}

/**
 * Get a single random meal.
 * @returns {Promise<Object|null>} Random meal object
 */
async function getRandomMeal() {
  const data = await apiFetch(`${API_BASE}/random.php`);
  return data.meals ? data.meals[0] : null;
}

/**
 * Get multiple random meals (calls the API N times).
 * @param {number} count — Number of random meals to fetch
 * @returns {Promise<Array>} Array of unique meal objects
 */
async function getRandomMeals(count = 6) {
  const seen = new Set();
  const meals = [];
  let attempts = 0;
  const maxAttempts = count * 3; // prevent infinite loops

  while (meals.length < count && attempts < maxAttempts) {
    attempts++;
    try {
      const meal = await getRandomMeal();
      if (meal && !seen.has(meal.idMeal)) {
        seen.add(meal.idMeal);
        meals.push(meal);
      }
    } catch {
      // continue trying
    }
  }
  return meals;
}

/* ----------------------------------------------------------
   Filters
   ---------------------------------------------------------- */

/**
 * Filter meals by category.
 * @param {string} category — Category name (e.g. "Seafood")
 * @returns {Promise<Array>} Array of meal summary objects
 */
async function filterByCategory(category) {
  const data = await apiFetch(`${API_BASE}/filter.php?c=${encodeURIComponent(category)}`);
  return data.meals || [];
}

/**
 * Filter meals by area (country).
 * @param {string} area — Area name (e.g. "Italian")
 * @returns {Promise<Array>} Array of meal summary objects
 */
async function filterByArea(area) {
  const data = await apiFetch(`${API_BASE}/filter.php?a=${encodeURIComponent(area)}`);
  return data.meals || [];
}

/* ----------------------------------------------------------
   Lists (for dropdown population)
   ---------------------------------------------------------- */

/**
 * Get all meal categories.
 * @returns {Promise<Array>} Array of category objects with strCategory
 */
async function listCategories() {
  const data = await apiFetch(`${API_BASE}/list.php?c=list`);
  return data.meals || [];
}

/**
 * Get all meal areas (countries).
 * @returns {Promise<Array>} Array of area objects with strArea
 */
async function listAreas() {
  const data = await apiFetch(`${API_BASE}/list.php?a=list`);
  return data.meals || [];
}

/**
 * Get detailed categories (with descriptions & thumbnails).
 * @returns {Promise<Array>} Array of detailed category objects
 */
async function getCategories() {
  const data = await apiFetch(`${API_BASE}/categories.php`);
  return data.categories || [];
}

/* ----------------------------------------------------------
   Data Helpers
   ---------------------------------------------------------- */

/**
 * Extract ingredients and measures from a meal object.
 * TheMealDB stores them as strIngredient1..20 and strMeasure1..20.
 * @param {Object} meal — Full meal object
 * @returns {Array<{ingredient: string, measure: string}>}
 */
function extractIngredients(meal) {
  const ingredients = [];
  for (let i = 1; i <= 20; i++) {
    const ingredient = meal[`strIngredient${i}`];
    const measure = meal[`strMeasure${i}`];
    if (ingredient && ingredient.trim() !== '') {
      ingredients.push({
        ingredient: ingredient.trim(),
        measure: measure ? measure.trim() : ''
      });
    }
  }
  return ingredients;
}

/**
 * Extract YouTube video embed URL from a meal object.
 * Converts watch URLs to embed URLs.
 * @param {Object} meal — Full meal object
 * @returns {string|null} Embeddable YouTube URL or null
 */
function getYouTubeEmbedUrl(meal) {
  const url = meal.strYoutube;
  if (!url) return null;

  // Handle youtu.be short links
  const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]+)/);
  if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;

  // Handle standard watch links
  const match = url.match(/[?&]v=([a-zA-Z0-9_-]+)/);
  if (match) return `https://www.youtube.com/embed/${match[1]}`;

  return null;
}

/**
 * Get ingredient thumbnail URL from TheMealDB.
 * @param {string} ingredient — Ingredient name
 * @returns {string} Thumbnail URL
 */
function getIngredientThumb(ingredient) {
  return `https://www.themealdb.com/images/ingredients/${encodeURIComponent(ingredient)}-Small.png`;
}
