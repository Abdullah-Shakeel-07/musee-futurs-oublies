/*
 * The story's rules, as pure functions (no React, no store): shared by the website,
 * ÉCHO's offline mode and the server (api/echo.ts).
 * The Final Archive opens with the vault fragment plus ANY 2 of the 3 hall fragments.
 */
export const REQUIRED_FRAGMENT = 'frag-vault'
export const HALL_FRAGMENTS = ['frag-gallery', 'frag-wall', 'frag-salon']
export const HALL_NEEDED = 2

export const hallCount = (found: string[]) => HALL_FRAGMENTS.filter((id) => found.includes(id)).length
export const archiveOpenFor = (found: string[]) =>
  found.includes(REQUIRED_FRAGMENT) && hallCount(found) >= HALL_NEEDED
