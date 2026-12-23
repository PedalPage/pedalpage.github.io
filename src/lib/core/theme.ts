// Color themes; their colors are in app.css under the same ids.
export const THEMES = [
  { id: 'light', name: 'Daylight', group: 'Light' },
  { id: 'cool-warm', name: 'Cool-warm', group: 'Dark' },
  { id: 'ember', name: 'Ember', group: 'Dark' },
  { id: 'glacier', name: 'Glacier', group: 'Dark' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

export const THEME_GROUPS = ['Light', 'Dark'] as const;

export const DEFAULT_THEME: ThemeId = 'light';
