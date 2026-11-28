/** Resolve a page, fragment, or public asset beneath the Pages deployment root. */
export function sitePath(path = ''): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  return base + '/' + path.replace(/^\/+/, '');
}
