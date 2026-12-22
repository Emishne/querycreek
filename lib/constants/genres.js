/**
 * Genre Constants
 * 
 * Centralized genre definitions for the QueryCreek application.
 * This file contains all genre categories, subgenres, and associated color schemes.
 * 
 * @module lib/constants/genres
 */

/**
 * Main genre categories available in the application
 * @type {string[]}
 */
export const GENRES = [
  "Action/Adventure",
  "Book Club",
  "Chick Lit",
  "Children's",
  "Commercial",
  "Contemporary",
  "Crime/Police", 
  "Erotica",
  "Family Saga",
  "Fantasy",
  "General Fiction",
  "Gothic",
  "Graphic Novel",
  "Historical Fiction",
  "Horror",
  "Humor/Satire",
  "Inspirational",
  "LGBTQ+",
  "Literary Fiction",
  "Military/Espionage",
  "Middle Grade",
  "Multicultural",
  "Mystery",
  "New Adult",
  "Non-Fiction",
  "Offbeat/Quirky",
  "Picture Book",
  "Poetry",
  "Religious",
  "Romance",
  "Sci-Fi",
  "Short Story Collections",
  "Speculative",
  "Thriller",
  "Upmarket",
  "Western",
  "Women's Fiction",
  "Young Adult"
];

/**
 * Subgenres organized by main genre category
 * @type {Object.<string, string[]>}
 */
export const SUBGENRES = {
  "Fantasy": [
    "Urban", "Dark", "High", "Historical", "Magical realism", "Paranormal", "Steampunk"
  ],
  "Middle Grade": [
    "Adventure", "Christian", "Contemporary", "Fantasy", "Graphic Novel", "Historical",
    "Horror", "Humor", "Literary", "Mystery", "Sci-Fi"
  ],
  "Young Adult": [
    "Christian", "Contemporary", "Fantasy", "Graphic Novel", "Historical", "Horror",
    "Humor", "LGBTQ+", "Literary", "Mystery", "Paranormal", "Paranormal Romance",
    "Romance", "Sci-Fi", "Speculative", "Thriller/Suspense"
  ],
  "Romance": [
    "Amish", "Comedy", "Contemporary", "Fantasy", "Gothic", "Historical", "Inspirational",
    "LGBTQ+", "Multicultural", "Paranormal", "Regency", "Romantic Suspense", "Sci-Fi",
    "Southern", "Thriller/Suspense", "Western"
  ],
  "Mystery": ["Cozy", "Historical"],
  "New Adult": [
    "Fantasy", "Historical", "Horror", "LGBTQ+", "Mystery", "Romance", "Sci-Fi", "Thriller/Suspense"
  ],
  "Picture Book": ["Author", "Author/Illustrator", "Illustrator"],
  "Non-Fiction": [
    "Art/Photography", "Biography", "Business/Finance", "Cookbook", "Cultural/Social issues",
    "Current Affairs/Politics", "Decorating/Design", "Food/Lifestyle", "Gardening", "General",
    "Health/Fitness", "History", "How To", "Humor/Gift Book", "Journalism", "Juvenile/Graphic",
    "LGBTQ+", "Memoir", "Military", "Multicultural", "Narrative", "Nature/Ecology", "Parenting",
    "Pets", "Pop Culture", "Psychology", "Reference", "Relationship/Dating", "Religion/Spirituality",
    "Self-Help", "Sports", "Travel", "True Adventure/Crime", "Women's Issues"
  ]
};

/**
 * Color schemes for different genre categories
 * Used for UI styling and visual differentiation
 * @type {Object.<string, {border: string, text: string, bg: string, hover: string}>}
 */
export const SUBGENRE_COLORS = {
  "Fantasy": { 
    border: "border-purple-200", 
    text: "text-purple-700", 
    bg: "bg-purple-600", 
    hover: "hover:bg-purple-600" 
  },
  "Middle Grade": { 
    border: "border-green-200", 
    text: "text-green-700", 
    bg: "bg-green-600", 
    hover: "hover:bg-green-600" 
  },
  "Young Adult": { 
    border: "border-orange-200", 
    text: "text-orange-700", 
    bg: "bg-orange-600", 
    hover: "hover:bg-orange-600" 
  },
  "Romance": { 
    border: "border-pink-200", 
    text: "text-pink-700", 
    bg: "bg-pink-600", 
    hover: "hover:bg-pink-600" 
  },
  "Mystery": { 
    border: "border-indigo-200", 
    text: "text-indigo-700", 
    bg: "bg-indigo-600", 
    hover: "hover:bg-indigo-600" 
  },
  "New Adult": { 
    border: "border-teal-200", 
    text: "text-teal-700", 
    bg: "bg-teal-600", 
    hover: "hover:bg-teal-600" 
  },
  "Picture Book": { 
    border: "border-amber-200", 
    text: "text-amber-700", 
    bg: "bg-amber-600", 
    hover: "hover:bg-amber-600" 
  },
  "Non-Fiction": { 
    border: "border-slate-200", 
    text: "text-slate-700", 
    bg: "bg-slate-600", 
    hover: "hover:bg-slate-600" 
  }
};

/**
 * Extended genre list including "All Genres" option for search/filter dropdowns
 * @type {string[]}
 */
export const GENRES_WITH_ALL = [
  "All Genres",
  ...GENRES
];

/**
 * Get color scheme for a specific genre
 * @param {string} genre - The genre to get colors for
 * @returns {{border: string, text: string, bg: string, hover: string}} Color scheme object
 */
export function getGenreColors(genre) {
  return SUBGENRE_COLORS[genre] || {
    border: "border-gray-200",
    text: "text-gray-700",
    bg: "bg-gray-600",
    hover: "hover:bg-gray-600"
  };
}

/**
 * Check if a genre has subgenres
 * @param {string} genre - The genre to check
 * @returns {boolean} True if genre has subgenres
 */
export function hasSubgenres(genre) {
  return genre in SUBGENRES && SUBGENRES[genre].length > 0;
}

/**
 * Get subgenres for a specific genre
 * @param {string} genre - The genre to get subgenres for
 * @returns {string[]} Array of subgenres
 */
export function getSubgenres(genre) {
  return SUBGENRES[genre] || [];
}
