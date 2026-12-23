// Color themes; their colors are in app.css under the same ids.
export const THEMES = [
  { id: 'cool-warm', name: 'Cool-warm' },
  { id: 'ember', name: 'Ember' },
  { id: 'glacier', name: 'Glacier' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

export const DEFAULT_THEME: ThemeId = 'cool-warm';
