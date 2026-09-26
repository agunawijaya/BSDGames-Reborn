// Zone identity — one colour per catalog category, carried by the cabinets'
// side art and trim, the zone's neon sign, and the Directory. Keyed by the
// category id the manifest derives from docs/catalog.md; a new category
// falls back to a neutral white until someone gives it a colour.

export const ZONES = {
  'adventure-and-rpg': { color: '#ffb000' },
  'board-games': { color: '#ff5a3c' },
  'card-games': { color: '#6f86ff' },
  'puzzle-and-word-games': { color: '#c8ff4a' },
  'arcade-and-action': { color: '#ff4fb4' },
  'simulation-and-strategy': { color: '#7cd3ff' },
  'cryptography-text-toys': { color: '#39ff14' },
  'math-number-utilities': { color: '#2df2df' },
  'display-toys': { color: '#ff7a1a' },
  'fun-fortune-info': { color: '#b58cff' },
  'administration': { color: '#dfe8ff' },
};

const FALLBACK = { color: '#e8e8e8' };

export function zoneOf(categoryId) {
  return { id: categoryId, ...(ZONES[categoryId] ?? FALLBACK) };
}

/** '#rrggbb' → [r,g,b] in 0..1 */
export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
