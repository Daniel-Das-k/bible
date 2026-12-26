import type { ImageSource } from 'expo-image';

/**
 * Illumination from medieval Bibles, Psalters and Books of Hours in The Metropolitan Museum of Art, released as public
 * domain (CC0) through its Open Access programme. Cropped for the app; credited in You → About.
 */
export type Art = { source: ImageSource; title: string; place: string; url: string };

export const ART = {
  nativity: {
    source: require('../assets/art/nativity.jpg'),
    title: 'The Nativity, Lorenzo Monaco',
    place: 'Florence, about 1406–10',
    url: 'https://www.metmuseum.org/art/collection/search/459007',
  },
  annunciation: {
    source: require('../assets/art/annunciation.jpg'),
    title: 'The Annunciation, from a Book of Hours',
    place: 'France, about 1485–90',
    url: 'https://www.metmuseum.org/art/collection/search/476562',
  },
  supper: {
    source: require('../assets/art/supper.jpg'),
    title: 'The Last Supper, from a Royal Psalter',
    place: 'France, about 1250–70',
    url: 'https://www.metmuseum.org/art/collection/search/466370',
  },
  psalter: {
    source: require('../assets/art/psalter.jpg'),
    title: 'The Annunciation in an Initial M',
    place: 'Italy, about 1310–15',
    url: 'https://www.metmuseum.org/art/collection/search/461448',
  },
  hours: {
    source: require('../assets/art/hours.jpg'),
    title: 'The Belles Heures of Jean de France, duc de Berry',
    place: 'France, 1405–1409',
    url: 'https://www.metmuseum.org/art/collection/search/470306',
  },
} satisfies Record<string, Art>;

export type ArtKey = keyof typeof ART;

/**
 * Soft backgrounds for the Glow card style: details from eleven Met manuscripts (Bibles, Psalters, Books of Hours and
 * choir books, France and Italy, 13th–16th century), blurred so they read as light and colour behind the verse.
 */
export const GLOW: readonly ImageSource[] = [
  require('../assets/glow/glow-1.jpg'),
  require('../assets/glow/glow-2.jpg'),
  require('../assets/glow/glow-3.jpg'),
  require('../assets/glow/glow-4.jpg'),
  require('../assets/glow/glow-5.jpg'),
  require('../assets/glow/glow-6.jpg'),
  require('../assets/glow/glow-7.jpg'),
  require('../assets/glow/glow-8.jpg'),
  require('../assets/glow/glow-9.jpg'),
  require('../assets/glow/glow-10.jpg'),
  require('../assets/glow/glow-11.jpg'),
];

/** Where the Glow pages come from, for the credits. */
export const GLOW_SOURCES = [470306, 466086, 463604, 461448, 467522, 466685, 466370, 32837, 460342, 476562, 466371].map(
  (id) => `https://www.metmuseum.org/art/collection/search/${id}`,
);
