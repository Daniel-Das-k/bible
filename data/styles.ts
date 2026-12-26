import type { World } from './scenes';

export type CardStyleId = 'glow' | 'plain' | 'gold' | 'night' | 'radiance' | 'violet' | 'ember';

/**
 * A look for the cards. Glow and Plain follow the app's theme; the others each set the card in a world of its own:
 * a scene of light in darkness behind the verse, with colours to match. Every style is free.
 */
export type CardStyle = { id: CardStyleId; name: string; world: World | null };

export const CARD_STYLES: readonly CardStyle[] = [
  // Glow: a different softened manuscript painting behind each card (GLOW in data/art.ts). Plain: candlelight on the bare page.
  { id: 'glow', name: 'Glow', world: null },
  { id: 'plain', name: 'Plain', world: null },
  { id: 'gold', name: 'Gold', world: 'gold' },
  { id: 'night', name: 'Night', world: 'night' },
  { id: 'radiance', name: 'Radiance', world: 'radiance' },
  { id: 'violet', name: 'Violet', world: 'violet' },
  { id: 'ember', name: 'Ember', world: 'ember' },
];

export const cardStyle = (id: string) => CARD_STYLES.find((s) => s.id === id) ?? CARD_STYLES[0];
