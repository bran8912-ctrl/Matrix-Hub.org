// Base-aware URL helper. The site serves under /Matrix-Hub.org/ on GitHub Pages.
// import.meta.env.BASE_URL is '/Matrix-Hub.org/' when built with --base (CI)
// or from astro.config `base` (local builds). Never hardcode the subpath in pages.
export const BASE_URL = import.meta.env.BASE_URL;

/** Prefix a root-relative site path with the deploy base. link('/casino') -> '/Matrix-Hub.org/casino'. */
export function link(path: string): string {
  const base = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
  return base + (path.startsWith('/') ? path : `/${path}`);
}

/** Strip the deploy base from a live pathname before matching routes. */
export function stripBase(pathname: string): string {
  const base = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
  return pathname.startsWith(base) ? pathname.slice(base.length) || '/' : pathname;
}
