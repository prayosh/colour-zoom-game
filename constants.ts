import {MusicTrack} from './utils/helper';

/** Visual & typography theme tokens for Color Zoom. */
export const THEME = {
  fontDisplay: "'Fredoka', 'Nunito', system-ui, sans-serif",
  fontBody: "'Nunito', system-ui, sans-serif",
  skyBackdrop: '#bce6ff',
  panelSurface: '#ffffff',
  panelBorder: '#bae6fd',
  accentPrimary: '#f59e0b',
  accentSecondary: '#0ea5e9',
  successColor: '#16a34a',
  dangerColor: '#e11d48',
  textInk: '#1e293b',
  cardRadius: '1.5rem',
  buttonRadius: '1.25rem',
} as const;

/** Game configuration schema. */
export const CONFIG = {
  // --- Game ---
  title: {
    value: 'Color Zoom',
    type: 'string',
    label: 'Game Title',
    group: 'Game',
  },
  baseCanvasWidth: {
    value: 420,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'Game',
  },
  baseCanvasHeight: {
    value: 740,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'Game',
  },

  // --- Rules ---
  roundsPerGame: {
    value: 8,
    type: 'number',
    label: 'Rounds Per Game',
    group: 'Rules',
    min: 4,
    max: 15,
    step: 1,
  },
  startingLives: {
    value: 3,
    type: 'number',
    label: 'Starting Lives',
    group: 'Rules',
    min: 1,
    max: 5,
    step: 1,
  },
  minPassSeconds: {
    value: 3.4,
    type: 'number',
    label: 'Min Drive Time (s)',
    group: 'Rules',
    min: 2.5,
    max: 4.5,
    step: 0.1,
  },
  maxPassSeconds: {
    value: 4.6,
    type: 'number',
    label: 'Max Drive Time (s)',
    group: 'Rules',
    min: 3.5,
    max: 6.0,
    step: 0.1,
  },
  pointsPerCorrect: {
    value: 100,
    type: 'number',
    label: 'Points Per Correct',
    group: 'Rules',
    min: 50,
    max: 250,
    step: 25,
  },
  streakBonusPoints: {
    value: 25,
    type: 'number',
    label: 'Streak Bonus Points',
    group: 'Rules',
    min: 0,
    max: 100,
    step: 5,
  },
  assistTimeMultiplier: {
    value: 1.3,
    type: 'number',
    label: 'Assist Time Multiplier',
    group: 'CONTROLS',
    min: 1.1,
    max: 1.8,
    step: 0.1,
  },

  // --- Camera ---
  fov: {
    value: 44,
    type: 'number',
    label: 'Field of View',
    group: 'Camera',
    min: 30,
    max: 80,
    step: 2,
  },
  cameraX: {
    value: 0,
    type: 'number',
    label: 'Camera X',
    group: 'Camera',
  },
  cameraY: {
    value: 4.6,
    type: 'number',
    label: 'Camera Y',
    group: 'Camera',
  },
  cameraZ: {
    value: 10.6,
    type: 'number',
    label: 'Camera Z',
    group: 'Camera',
  },

  // --- Visuals ---
  backgroundColor: {
    value: '#bce6ff',
    type: 'color',
    label: 'Background Color',
    group: 'Visuals',
  },
  primaryColor: {
    value: '#0ea5e9',
    type: 'color',
    label: 'Primary Color',
    group: 'Visuals',
  },
  fontFamily: {
    value: "'Fredoka', 'Nunito', system-ui, sans-serif",
    type: 'string',
    label: 'Font Family',
    group: 'Visuals',
  },
  ambientColor: {
    value: '#f0f7ff',
    type: 'color',
    label: 'Ambient Light Color',
    group: 'Visuals',
  },
  ambientIntensity: {
    value: 1.6,
    type: 'number',
    label: 'Ambient Intensity',
    group: 'Visuals',
    min: 1.0,
    max: 3.5,
    step: 0.1,
  },
  sunColor: {
    value: '#fff9e6',
    type: 'color',
    label: 'Sun Color',
    group: 'Visuals',
  },
  sunIntensity: {
    value: 3.4,
    type: 'number',
    label: 'Sun Intensity',
    group: 'Visuals',
    min: 2.0,
    max: 6.0,
    step: 0.1,
  },
  hemiSkyColor: {
    value: '#7dd3fc',
    type: 'color',
    label: 'Hemisphere Sky Color',
    group: 'Visuals',
  },
  hemiGroundColor: {
    value: '#6ea858',
    type: 'color',
    label: 'Hemisphere Ground Color',
    group: 'Visuals',
  },
  hemiIntensity: {
    value: 1.1,
    type: 'number',
    label: 'Hemisphere Intensity',
    group: 'Visuals',
    min: 0.4,
    max: 2.5,
    step: 0.1,
  },

  // --- Physics ---
  gravity: {
    value: -9.81,
    type: 'number',
    label: 'Gravity',
    group: 'Physics',
    min: -30,
    max: 0,
    step: 0.5,
  },

  // --- System ---
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'System',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'System',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'System',
  },

  // --- Audio ---
  defaultMusicVolume: {
    value: 0.2,
    type: 'number',
    label: 'Default Music Volume',
    group: 'Audio',
    min: 0,
    max: 1,
    step: 0.05,
  },
  defaultSfxVolume: {
    value: 0.65,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'Audio',
    min: 0,
    max: 1,
    step: 0.05,
  },
  backgroundMusicUrl: {
    value:
      'https://storage.googleapis.com/assets-gen-playground/musiclibrary/candy_pop.mp3',
    type: 'string',
    label: 'Background Music URL',
    group: 'Audio',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/** Type helper for reading values in game code. */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 * @param key The configuration key.
 * @return The configuration value.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

/** Optional presets for the game. */
export const PRESETS = {};

/** Background music tracks available for the game to use. */
export const AVAILABLE_MUSIC_TRACKS: readonly MusicTrack[] = [
  {
    name: 'candy_pop',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/candy_pop.mp3',
    description:
      'Bubbly, cute toy-piano pop. Use this for kids, pets, cute or casual match games.',
  },
  {
    name: 'meadow_morning',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/meadow_morning.mp3',
    description:
      'Cozy acoustic folk with guitar, ukulele and glockenspiel. Use this for farming, life sim or crafting games.',
  },
  {
    name: 'island_breeze',
    url: 'https://storage.googleapis.com/assets-gen-playground/musiclibrary/island_breeze.mp3',
    description:
      'Carefree steel drums and ukulele. Use this for beach, island or summer games.',
  },
];
