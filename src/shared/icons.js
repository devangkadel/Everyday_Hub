/**
 * Shared icon set (inline SVG, no network requests, inherits `currentColor`).
 * `icon(nameOrSvg)` accepts a built-in name OR a raw "<svg ...>" string, so a
 * feature can ship its own icon without touching this file.
 */
const wrap = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

const ICONS = {
  heart: wrap('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>'),
  calculator: wrap('<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8.5 7h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>'),
  cards: wrap('<rect x="3" y="5" width="11" height="15" rx="2"/><path d="M17 8.5l3.5 1.2-3.9 10.3-1.1-.4M7 10.5h.01M10 14.5h.01"/>'),
  scale: wrap('<path d="M12 3v18M6 21h12M5 7h14M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/>'),
  grid: wrap('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  dice: wrap('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>'),
  coins: wrap('<circle cx="9" cy="9" r="6"/><path d="M15.5 9.5a6 6 0 1 1-6 6M7 9h4M9 7v4"/>'),
  info: wrap('<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.5h.01"/>'),
  clock: wrap('<circle cx="12" cy="12" r="9.5"/><path d="M12 7v5l3 2"/>'),
  arrowRight: wrap('<path d="M5 12h14M13 6l6 6-6 6"/>'),
};

export function icon(nameOrSvg) {
  if (!nameOrSvg) return ICONS.grid;
  if (nameOrSvg.trimStart().startsWith('<svg')) return nameOrSvg;
  return ICONS[nameOrSvg] ?? ICONS.grid;
}
