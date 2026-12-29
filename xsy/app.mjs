import { favorites } from './passengers.mjs';
import { start } from './ride.mjs';
export { favorites };

export function restore(raw) {
  try {
    const saved = JSON.parse(raw);
    if (Array.isArray(saved)) return saved.slice(0, favorites.length).map(x => x === 0 || x === 1 ? x : null);
  } catch { /* Ignore damaged saves. */ }
  return [];
}

const checked = votes => votes.filter(x => x === 0 || x === 1).length;

export function route(votes) {
  const count = checked(votes);
  if (count < 5) return 'locked';
  if (count === favorites.length) return 'loop';
  return votes.filter(x => x === 1).length > count / 2 ? 'away' : 'home';
}

if (typeof document !== 'undefined') {
  start(favorites, { restore, checked, route });
}
