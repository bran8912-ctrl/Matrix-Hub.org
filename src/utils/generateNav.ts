/**
 * generateNav.ts - Build-time navigation generator for Matrix-Hub
 * 
 * This utility scans the src/pages directory and builds a navigation structure
 * based on the folder hierarchy. It extracts page titles from frontmatter when available.
 * 
 * DEPENDENCIES:
 * Install with: npm install fast-glob gray-matter
 * 
 * USAGE:
 * import { generateNavigation } from '../utils/generateNav.js';
 * const navData = await generateNavigation();
 * 
 * NAVIGATION STRUCTURE:
 * - Pages in subdirectories (e.g., src/pages/docs/) are grouped into dropdown tabs
 * - Top-level pages (e.g., src/pages/wallet.astro) get their own individual tabs
 * - Single-page tabs render as direct links; multi-page tabs render as dropdowns
 * - The root index.astro is always placed in the "Home" category
 * 
 * CUSTOMIZATION TIPS:
 * - To exclude additional folders, add them to EXCLUDED_PATHS
 * - To customize tab order, modify the sortTabs() function
 * - To change how titles are extracted, update extractPageMetadata()
 * - Use 'navCategory' in frontmatter to override a page's category
 * - To group multiple top-level pages: add 'navCategory: "tools"' to their frontmatter
 *   or move them into a subdirectory (e.g., src/pages/tools/)
 */

import fg from 'fast-glob';
import fs from 'fs';
import path from 'path';
import { link } from './site';
// Note: fileURLToPath is not needed in current implementation
// import { fileURLToPath } from 'url';

// Note: __filename and __dirname are defined but not used in current implementation
// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// Paths and files to exclude from navigation
// These exclusions hide at-risk content, private portals, and internal infrastructure
const EXCLUDED_PATHS = [
  // API Routes & Backend Infrastructure
  '**/api/**',                    // API endpoints (handled separately from navigation)
  '**/api.{astro,ts,js,tsx,jsx}', // API files in pages root
  
  // Moved-notice stubs - direct URL access only, never in nav (both titled "MTX Casino")
  '**/casino.astro',              // Moved stub for the casino hub
  '**/mtx-casino.astro',          // Moved stub for the old MTX Casino URL
  '**/games/casino/mtx-casino.astro', // Moved stub for the old in-casino URL

  // Private & Admin Portals
  '**/owners.astro',              // Owners portal - direct URL access only
  '**/owners/**',                 // Owner tools (e.g. deploy console) - direct URL access only, never in nav
  '**/admin/**',                  // Admin section
  '**/admin.{astro,ts,tsx}',      // Admin pages
  '**/internal/**',               // Internal use only
  '**/private/**',                // Private content
  
  // Development & Debug Files
  '**/_*.{astro,md,mdx,ts,tsx}',  // Files starting with underscore (draft/internal)
  '**/_.{astro,md,mdx,tsx}/**',   // Directories starting with underscore
  '**/debug*',                    // Debug pages
  '**/test*',                     // Test pages
  
  // System & Configuration
  '**/sitemap*',                  // Sitemap (auto-generated, not for nav)
  '**/robots*',                   // Robots.txt (auto-generated)
  '**/config/**',                 // Configuration pages
  '**/settings/**',               // Settings (if user-restricted)
];

interface PageMetadata {
  title: string;
  navCategory: string | null;
  navExclude: boolean;
}

interface NavigationPage {
  title: string;
  path: string;
  isIndex: boolean;
  order: number;
}

interface NavOverride {
  category: string;
  title?: string;
  order: number;
}

// Professionalization IA (2026-12-09): one deliberate map for the public
// navigation. Page files keep their routes; this only decides tab, label,
// and order so services are not buried by legacy folder/category names.
const TAB_LABELS: Record<string, string> = {
  home: 'Home',
  services: 'Services',
  academy: 'Academy',
  clubhouse: 'Clubhouse',
  games: 'Games',
  casino: 'Casino',
  mtx: 'MTX',
  tools: 'Tools',
  resources: 'Resources',
  search: 'Search',
};

const TAB_ORDER = ['home', 'services', 'academy', 'clubhouse', 'games', 'casino', 'mtx', 'tools', 'resources', 'search'];

const NAV_OVERRIDES: Record<string, NavOverride> = {
  'index.astro': { category: 'home', title: 'Start Here', order: 10 },
  'home.astro': { category: 'home', title: 'Hub Dashboard', order: 20 },
  'video-studio.astro': { category: 'services', title: 'Video Studio', order: 10 },
  'projects/n8n.astro': { category: 'services', title: 'Business Automation', order: 20 },
  'video.astro': { category: 'services', title: 'Storyboard Builder', order: 30 },
  'academy/index.astro': { category: 'academy', title: 'Academy Overview', order: 10 },
  'academy/shipyard-fitup.astro': { category: 'academy', title: 'Shipyard Fit-Up', order: 20 },
  'industrial-simulation.astro': { category: 'academy', title: 'Industrial Simulation', order: 30 },
  'clubhouse/index.astro': { category: 'clubhouse', title: 'Clubhouse Overview', order: 10 },
  'clubhouse/atlas.astro': { category: 'clubhouse', title: 'Quest Atlas', order: 20 },
  'clubhouse/classroom.astro': { category: 'clubhouse', title: 'MTX 101 Classroom', order: 30 },
  'clubhouse/glass-wall.astro': { category: 'clubhouse', title: 'The Glass Wall', order: 40 },
  'proving-ground/index.astro': { category: 'clubhouse', title: 'The Proving Ground', order: 50 },
  'clubhouse/studio.astro': { category: 'clubhouse', title: 'The Reel Foundry', order: 60 },
  'games/index.astro': { category: 'games', title: 'Games Overview', order: 10 },
  'games/oracle.astro': { category: 'games', title: 'The Oracle', order: 20 },
  'games/wake-up.astro': { category: 'games', title: 'Wake Up', order: 30 },
  'games/casino/index.astro': { category: 'casino', title: 'Casino Overview', order: 10 },
  'games/casino/dice.astro': { category: 'casino', title: 'Dice — Live', order: 20 },
  'games/casino/free-play.astro': { category: 'casino', title: 'Free-Play Floor', order: 30 },
  'games/casino/slots.astro': { category: 'casino', title: 'Slots — Testnet', order: 40 },
  'games/casino/blackjack.astro': { category: 'casino', title: 'Blackjack — Coming Soon', order: 50 },
  'games/casino/roulette.astro': { category: 'casino', title: 'Roulette — Coming Soon', order: 60 },
  'games/casino/plinko.astro': { category: 'casino', title: 'Plinko — Coming Soon', order: 70 },
  'games/casino/mines.astro': { category: 'casino', title: 'Mines — Coming Soon', order: 80 },
  'buy-mtx.astro': { category: 'mtx', title: 'Buy MTX', order: 10 },
  'sell-mtx.astro': { category: 'mtx', title: 'Sell MTX', order: 20 },
  'wallet.astro': { category: 'mtx', title: 'Wallet', order: 30 },
  'enhanced-wallet.astro': { category: 'mtx', title: 'Enhanced Wallet', order: 40 },
  'mtx-contract.astro': { category: 'mtx', title: 'MTX Contract', order: 50 },
  'security.astro': { category: 'mtx', title: 'Security & Proof', order: 60 },
  'money-printer.astro': { category: 'mtx', title: 'Hypothetical Calculator', order: 70 },
  'tools.astro': { category: 'tools', title: 'Tools & Calculators', order: 10 },
  'tools/per-diem-comparator.astro': { category: 'tools', title: 'Per-Diem Offer Comparator', order: 20 },
  'useful-tools/index.astro': { category: 'tools', title: 'Market Charts & Quant Resources', order: 30 },
  'docs/index.astro': { category: 'resources', title: 'Documentation', order: 5 },
  'docs/disclaimer.astro': { category: 'resources', title: 'Disclaimer', order: 10 },
  'docs/responsible-play.astro': { category: 'resources', title: 'Responsible Play', order: 20 },
  'docs/mtx-whitepaper.astro': { category: 'resources', title: 'MTX Whitepaper', order: 30 },
  'docs/mtx-tokenomics.astro': { category: 'resources', title: 'MTX Tokenomics', order: 40 },
  'docs/casino-games.astro': { category: 'resources', title: 'Casino Games Guide', order: 50 },
  'docs/casino-game-math.astro': { category: 'resources', title: 'Casino Game Math', order: 60 },
  'docs/casino-architecture.astro': { category: 'resources', title: 'Casino Architecture', order: 70 },
  'docs/provably-fair-system.astro': { category: 'resources', title: 'On-Chain Fairness System', order: 80 },
  'docs/dao-governance.astro': { category: 'resources', title: 'DAO Governance', order: 90 },
  'content-feed.astro': { category: 'resources', title: 'Site Index', order: 100 },
  'affiliates.astro': { category: 'resources', title: 'Affiliates', order: 110 },
  'search.astro': { category: 'search', title: 'Search', order: 10 },
};

const LEGACY_CATEGORY_MAP: Record<string, string> = {
  home: 'home',
  casino: 'casino',
  'mtx-token': 'mtx',
  resources: 'resources',
  dao: 'resources',
  affiliates: 'resources',
  academy: 'academy',
  clubhouse: 'clubhouse',
  'proving-ground': 'clubhouse',
  games: 'games',
  tools: 'tools',
  'useful-tools': 'tools',
};

interface NavigationTab {
  id: string;
  label: string;
  pages: NavigationPage[];
}

/**
 * Extract title and navCategory from frontmatter or generate from filename
 * This combines reading operations to avoid duplicate file I/O
 * @param filePath - Path to the file
 * @returns Page metadata including title and custom category
 */
function extractPageMetadata(filePath: string): PageMetadata {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    
    // Extract title and navCategory from Astro frontmatter
    // Look for patterns like: export const title = "..."
    let title: string | null = null;
    let navCategory: string | null = null;
    let navExclude = false;
    
    // Try to extract from frontmatter block (between --- markers)
    const frontmatterMatch = content.match(/^---\s*\n([\s\S]*?)\n---/);
    if (frontmatterMatch) {
      const frontmatter = frontmatterMatch[1];
      
      // Match: export const title = "..."
      const titleMatch = frontmatter.match(/export\s+const\s+title\s*=\s*["']([^"']+)["']/);
      if (titleMatch) {
        title = titleMatch[1];
      }
      
      // Match: export const navCategory = "..."
      const categoryMatch = frontmatter.match(/export\s+const\s+navCategory\s*=\s*["']([^"']+)["']/);
      if (categoryMatch) {
        navCategory = categoryMatch[1];
      }

      // Match: export const navExclude = true
      navExclude = /export\s+const\s+navExclude\s*=\s*true/.test(frontmatter);
    }
    
    // Fallback: generate title from filename if not found
    if (!title) {
      const fileName = path.basename(filePath, path.extname(filePath));
      
      // Special case for index files
      if (fileName === 'index') {
        title = 'Overview';
      } else {
        // Convert kebab-case or snake_case to Title Case
        title = fileName
          .replace(/[-_]/g, ' ')
          .split(' ')
          .map(word => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ');
      }
    }
    
    return { title, navCategory, navExclude };
  } catch (error) {
    console.warn(`Warning: Could not extract metadata from ${filePath}:`, (error as Error).message);
    // Fallback to filename
    const fileName = path.basename(filePath, path.extname(filePath));
    return {
      title: fileName.charAt(0).toUpperCase() + fileName.slice(1),
      navCategory: null,
      navExclude: false,
    };
  }
}

/**
 * Convert file path to URL path
 * @param filePath - File path relative to src/pages
 * @returns URL path
 */
function filePathToUrlPath(filePath: string): string {
  // Remove file extension
  let urlPath = filePath.replace(/\.(astro|md|mdx)$/, '');
  
  // Remove 'index' from end of path (handles nested index files like games/casino/index.astro)
  urlPath = urlPath.replace(/\/index$/, '') || '/';
  
  // Ensure leading slash
  if (!urlPath.startsWith('/')) {
    urlPath = '/' + urlPath;
  }

  if (!urlPath.endsWith('/')) urlPath += '/';

  // Prefix with the deploy base (/Matrix-Hub.org on GitHub Pages) so nav
  // links resolve on the subpath address instead of the github.io root.
  // Trailing slashes match Astro.url.pathname, so active-tab state renders.
  return link(urlPath);
}

/**
 * Sort tabs in a specific order
 * @param tabs - Array of tab objects
 * @returns Sorted tabs
 */
function sortTabs(tabs: NavigationTab[]): NavigationTab[] {
  // Define preferred order for navigation tabs
  const order = TAB_ORDER;
  
  return tabs.sort((a, b) => {
    const aIndex = order.indexOf(a.id.toLowerCase());
    const bIndex = order.indexOf(b.id.toLowerCase());
    
    // If both are in order list, sort by order
    if (aIndex !== -1 && bIndex !== -1) {
      return aIndex - bIndex;
    }
    
    // If only a is in order list, it comes first
    if (aIndex !== -1) return -1;
    
    // If only b is in order list, it comes first
    if (bIndex !== -1) return 1;
    
    // Otherwise, sort alphabetically
    return a.label.localeCompare(b.label);
  });
}

/**
 * Generate navigation structure from pages directory
 * @returns Navigation structure
 */
export async function generateNavigation(): Promise<NavigationTab[]> {
  const pagesDir = path.join(process.cwd(), 'src/pages');
  
  // Find all page files, excluding specified paths
  const pattern = '**/*.{astro,md,mdx}';
  const files = await fg(pattern, {
    cwd: pagesDir,
    ignore: EXCLUDED_PATHS,
  });
  
  // Build navigation structure
  const navMap = new Map<string, NavigationTab>();
  
  for (const file of files) {
    const fullPath = path.join(pagesDir, file);
    const { title, navCategory, navExclude } = extractPageMetadata(fullPath);
    const urlPath = filePathToUrlPath(file);

    const override = NAV_OVERRIDES[file];

    // Lessons and Proving Ground modules are reached from their hub pages,
    // not as a 13-item nav dropdown. Routes themselves are unchanged.
    if (/^clubhouse\/classroom\/lesson-\d+\.astro$/.test(file)) continue;
    if (file.startsWith('proving-ground/') && file !== 'proving-ground/index.astro') continue;

    // Skip pages that have opted out of navigation, unless the IA map
    // deliberately includes them (root Start Here page).
    if (navExclude && !override) continue;

    // Skip dynamic route files (e.g. games/play/[slug].astro) — they are
    // templates, not pages; their literal "[slug]" path would be a dead link.
    if (file.includes('[')) continue;
    
    // Determine category
    let category: string;

    if (override) {
      category = override.category;
    } else if (navCategory) {
      // Use custom category from frontmatter
      category = LEGACY_CATEGORY_MAP[navCategory] ?? navCategory;
    } else if (file === 'index.astro') {
      // Root index is home
      category = 'home';
    } else if (file.includes('/')) {
      // Get top-level directory as category
      category = file.split('/')[0];
    } else {
      // Top-level pages (not in a folder) go to their own category
      // e.g., wallet.astro -> 'wallet' category, buy-mtx.astro -> 'buy-mtx' category
      // 
      // DESIGN NOTE: Each top-level page gets its own tab/category. While this creates
      // single-page tabs (which render as direct links rather than dropdowns), it provides
      // clear, prominent navigation for important standalone pages like Wallet, Buy MTX, etc.
      // 
      // CUSTOMIZATION: To group multiple top-level pages together, you can either:
      // 1. Move pages into a subdirectory (e.g., create src/pages/tools/ folder)
      // 2. Add 'navCategory: "tools"' to the frontmatter of pages you want grouped
      // 
      // Example frontmatter to group pages:
      // ---
      // title: "My Page"
      // navCategory: "tools"  # This page will appear in a "Tools" dropdown
      // ---
      const fileName = path.basename(file, path.extname(file));
      category = fileName;
    }
    
    // Initialize category if not exists
    if (!navMap.has(category)) {
      const label = TAB_LABELS[category] ?? category.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
      
      navMap.set(category, {
        id: category,
        label: label,
        pages: []
      });
    }
    
    // Add page to category
    // Check for index files with all supported extensions
    const isIndexFile = file.endsWith('index.astro') || 
                       file.endsWith('index.md') || 
                       file.endsWith('index.mdx') || 
                       file === 'index.astro';
    
    navMap.get(category)!.pages.push({
      title: override?.title ?? title,
      path: urlPath,
      isIndex: isIndexFile,
      order: override?.order ?? 999,
    });
  }
  
  // Convert map to array and sort
  const tabs = Array.from(navMap.values());
  
  // Sort pages within each tab (index first, then alphabetically)
  tabs.forEach(tab => {
    tab.pages.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      if (a.isIndex && !b.isIndex) return -1;
      if (!a.isIndex && b.isIndex) return 1;
      return a.title.localeCompare(b.title, undefined, { numeric: true });
    });
  });
  
  // Sort tabs
  return sortTabs(tabs);
}

/**
 * Get navigation data (for use in Astro components)
 * This function directly delegates to generateNavigation without caching.
 * During static site generation, Astro handles caching appropriately.
 */
export async function getNavigation(): Promise<NavigationTab[]> {
  return generateNavigation();
}
