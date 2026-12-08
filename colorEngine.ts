import type {
  ColorChallengeMode,
  ColorOption,
  DistractorItemSpec,
  TravelDirection,
} from './types';
import {shuffle} from './utils/helper';

/**
 * Curated kid-friendly palette of distinct, unmistakable toy colors.
 * Each color lists perceptually close neighbors in `avoidWith` so Standard
 * mode recall questions stay crisp, joyful, and fair for children.
 */
export const COLOR_PALETTE: readonly ColorOption[] = [
  {
    id: 'red',
    name: 'Red',
    hex: '#ef233c',
    accentHex: '#b91c1c',
    lightHex: '#fca5a5',
    darkText: false,
    avoidWith: ['orange', 'pink'],
  },
  {
    id: 'blue',
    name: 'Blue',
    hex: '#2563eb',
    accentHex: '#1d4ed8',
    lightHex: '#93c5fd',
    darkText: false,
    avoidWith: ['teal', 'purple'],
  },
  {
    id: 'yellow',
    name: 'Yellow',
    hex: '#facc15',
    accentHex: '#ca8a04',
    lightHex: '#fef08a',
    darkText: true,
    avoidWith: ['orange'],
  },
  {
    id: 'green',
    name: 'Green',
    hex: '#16a34a',
    accentHex: '#15803d',
    lightHex: '#86efac',
    darkText: false,
    avoidWith: ['teal'],
  },
  {
    id: 'orange',
    name: 'Orange',
    hex: '#f97316',
    accentHex: '#c2410c',
    lightHex: '#fdba74',
    darkText: false,
    avoidWith: ['red', 'yellow', 'brown'],
  },
  {
    id: 'purple',
    name: 'Purple',
    hex: '#9333ea',
    accentHex: '#6b21a8',
    lightHex: '#d8b4fe',
    darkText: false,
    avoidWith: ['pink', 'blue'],
  },
  {
    id: 'pink',
    name: 'Pink',
    hex: '#ec4899',
    accentHex: '#be185d',
    lightHex: '#f9a8d4',
    darkText: false,
    avoidWith: ['red', 'purple'],
  },
  {
    id: 'teal',
    name: 'Teal',
    hex: '#0d9488',
    accentHex: '#0f766e',
    lightHex: '#99f6e4',
    darkText: false,
    avoidWith: ['blue', 'green'],
  },
  {
    id: 'brown',
    name: 'Brown',
    hex: '#92400e',
    accentHex: '#78350f',
    lightHex: '#fcd34d',
    darkText: false,
    avoidWith: ['orange'],
  },
] as const;

/**
 * Curated closer-shade distractor library for "Sharp Eye" mode.
 * Each target color maps to visually closer sibling shades (e.g., teal vs. sky blue,
 * orange vs. coral) that remain clearly named and distinguishable for sharper visual training.
 */
const SHARP_EYE_SHADES: Record<string, readonly ColorOption[]> = {
  red: [
    {
      id: 'coral',
      name: 'Coral',
      hex: '#fb7185',
      accentHex: '#e11d48',
      lightHex: '#fecdd3',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'crimson',
      name: 'Maroon',
      hex: '#9f1239',
      accentHex: '#881337',
      lightHex: '#fda4af',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'tangerine',
      name: 'Orange',
      hex: '#f97316',
      accentHex: '#c2410c',
      lightHex: '#fdba74',
      darkText: false,
      avoidWith: [],
    },
  ],
  blue: [
    {
      id: 'teal',
      name: 'Teal',
      hex: '#0d9488',
      accentHex: '#0f766e',
      lightHex: '#99f6e4',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'sky-blue',
      name: 'Sky Blue',
      hex: '#38bdf8',
      accentHex: '#0284c7',
      lightHex: '#bae6fd',
      darkText: true,
      avoidWith: [],
    },
    {
      id: 'indigo',
      name: 'Indigo',
      hex: '#4f46e5',
      accentHex: '#3730a3',
      lightHex: '#c7d2fe',
      darkText: false,
      avoidWith: [],
    },
  ],
  yellow: [
    {
      id: 'amber',
      name: 'Amber',
      hex: '#f59e0b',
      accentHex: '#b45309',
      lightHex: '#fde68a',
      darkText: true,
      avoidWith: [],
    },
    {
      id: 'lime',
      name: 'Lime',
      hex: '#a3e635',
      accentHex: '#65a30d',
      lightHex: '#ecfccb',
      darkText: true,
      avoidWith: [],
    },
    {
      id: 'orange',
      name: 'Orange',
      hex: '#f97316',
      accentHex: '#c2410c',
      lightHex: '#fdba74',
      darkText: false,
      avoidWith: [],
    },
  ],
  green: [
    {
      id: 'lime',
      name: 'Lime',
      hex: '#84cc16',
      accentHex: '#4d7c0f',
      lightHex: '#d9f99d',
      darkText: true,
      avoidWith: [],
    },
    {
      id: 'teal',
      name: 'Teal',
      hex: '#0d9488',
      accentHex: '#0f766e',
      lightHex: '#99f6e4',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'mint',
      name: 'Mint',
      hex: '#34d399',
      accentHex: '#059669',
      lightHex: '#a7f3d0',
      darkText: true,
      avoidWith: [],
    },
  ],
  orange: [
    {
      id: 'coral',
      name: 'Coral',
      hex: '#ff6b6b',
      accentHex: '#e11d48',
      lightHex: '#fecaca',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'amber',
      name: 'Gold',
      hex: '#eab308',
      accentHex: '#a16207',
      lightHex: '#fef08a',
      darkText: true,
      avoidWith: [],
    },
    {
      id: 'peach',
      name: 'Peach',
      hex: '#fdba74',
      accentHex: '#ea580c',
      lightHex: '#ffedd5',
      darkText: true,
      avoidWith: [],
    },
  ],
  purple: [
    {
      id: 'magenta',
      name: 'Magenta',
      hex: '#d946ef',
      accentHex: '#a21caf',
      lightHex: '#f5d0fe',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'indigo',
      name: 'Indigo',
      hex: '#4f46e5',
      accentHex: '#3730a3',
      lightHex: '#c7d2fe',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'lavender',
      name: 'Lavender',
      hex: '#c084fc',
      accentHex: '#7e22ce',
      lightHex: '#f3e8ff',
      darkText: false,
      avoidWith: [],
    },
  ],
  pink: [
    {
      id: 'coral',
      name: 'Coral',
      hex: '#fb7185',
      accentHex: '#e11d48',
      lightHex: '#ffe4e6',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'magenta',
      name: 'Magenta',
      hex: '#d946ef',
      accentHex: '#a21caf',
      lightHex: '#f5d0fe',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'lavender',
      name: 'Lilac',
      hex: '#c084fc',
      accentHex: '#7e22ce',
      lightHex: '#f3e8ff',
      darkText: false,
      avoidWith: [],
    },
  ],
  teal: [
    {
      id: 'blue',
      name: 'Blue',
      hex: '#2563eb',
      accentHex: '#1d4ed8',
      lightHex: '#93c5fd',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'sky-blue',
      name: 'Cyan',
      hex: '#06b6d4',
      accentHex: '#0e7490',
      lightHex: '#a5f3fc',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'mint',
      name: 'Mint',
      hex: '#10b981',
      accentHex: '#047857',
      lightHex: '#a7f3d0',
      darkText: false,
      avoidWith: [],
    },
  ],
  brown: [
    {
      id: 'caramel',
      name: 'Caramel',
      hex: '#d97706',
      accentHex: '#b45309',
      lightHex: '#fde68a',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'rust',
      name: 'Rust',
      hex: '#c2410c',
      accentHex: '#9a3412',
      lightHex: '#fdba74',
      darkText: false,
      avoidWith: [],
    },
    {
      id: 'crimson',
      name: 'Maroon',
      hex: '#881337',
      accentHex: '#4c0519',
      lightHex: '#fda4af',
      darkText: false,
      avoidWith: [],
    },
  ],
};

export interface GeneratedColorQuestion {
  targetColor: ColorOption;
  options: readonly ColorOption[];
}

/**
 * Returns the subset of palette colors that clearly contrast against a scene's backdrop.
 */
export function getSafePaletteForScene(
  excludedTargetColorIds?: readonly string[],
): readonly ColorOption[] {
  if (!excludedTargetColorIds || excludedTargetColorIds.length === 0) {
    return COLOR_PALETTE;
  }
  const safe = COLOR_PALETTE.filter(
    (c) => !excludedTargetColorIds.includes(c.id),
  );
  return safe.length > 0 ? safe : COLOR_PALETTE;
}

/**
 * Dynamically selects a fresh target color (avoiding immediate repeats AND
 * colors that would blend into the active scene's backdrop) and pairs it with
 * 2 distractor colors:
 * - `'standard'`: 2 clearly distinct hue families.
 * - `'sharp-eye'`: 2 closer sibling shades (e.g. teal vs. blue, orange vs. coral)
 *   to train finer color memory.
 */
export function generateDynamicColorQuestion(
  previousColorId?: string,
  excludedTargetColorIds?: readonly string[],
  colorChallenge: ColorChallengeMode = 'standard',
): GeneratedColorQuestion {
  const safePool = getSafePaletteForScene(excludedTargetColorIds);
  const nonRepeatPool = safePool.filter((c) => c.id !== previousColorId);
  const candidates = nonRepeatPool.length > 0 ? nonRepeatPool : safePool;
  const targetColor =
    candidates[Math.floor(Math.random() * candidates.length)];

  let chosenDistractors: ColorOption[] = [];

  if (colorChallenge === 'sharp-eye') {
    const siblings = shuffle([...(SHARP_EYE_SHADES[targetColor.id] ?? [])]);
    chosenDistractors = siblings
      .filter((c) => c.id !== targetColor.id && c.name !== targetColor.name)
      .slice(0, 2);
  }

  if (chosenDistractors.length < 2) {
    // Standard distinct-color selection (also acts as fallback if sharp-eye pool had < 2)
    const cleanDistractors = shuffle(
      COLOR_PALETTE.filter(
        (c) =>
          c.id !== targetColor.id &&
          !chosenDistractors.some((d) => d.id === c.id || d.name === c.name) &&
          !targetColor.avoidWith.includes(c.id) &&
          !c.avoidWith.includes(targetColor.id),
      ),
    );

    for (const candidate of cleanDistractors) {
      if (chosenDistractors.length === 0) {
        chosenDistractors.push(candidate);
      } else if (
        chosenDistractors.length === 1 &&
        !chosenDistractors[0].avoidWith.includes(candidate.id) &&
        !candidate.avoidWith.includes(chosenDistractors[0].id)
      ) {
        chosenDistractors.push(candidate);
        break;
      }
    }
  }

  // Final safety fallback if strict pairwise exclusion ran short
  if (chosenDistractors.length < 2) {
    const fallbackPool = shuffle(
      COLOR_PALETTE.filter(
        (c) =>
          c.id !== targetColor.id &&
          !chosenDistractors.some((d) => d.id === c.id || d.name === c.name),
      ),
    );
    for (const c of fallbackPool) {
      if (chosenDistractors.length < 2) {
        chosenDistractors.push(c);
      }
    }
  }

  const options = shuffle([targetColor, ...chosenDistractors.slice(0, 2)]);
  return {targetColor, options};
}

const DISTRACTOR_SHAPES: readonly DistractorItemSpec['shape'][] = [
  'star',
  'orb',
  'balloon',
  'cube',
];

/**
 * Generates 1–2 small secondary background/passing elements in different colors
 * from `targetColorId` so children practice filtering visual distractions.
 */
export function generateDistractorItems(
  targetColorId: string,
  excludedTargetColorIds?: readonly string[],
  mainDirection: TravelDirection = 1,
): readonly DistractorItemSpec[] {
  const safeOthers = shuffle(
    getSafePaletteForScene(excludedTargetColorIds).filter(
      (c) => c.id !== targetColorId,
    ),
  );
  const count = Math.random() < 0.45 ? 1 : 2;
  const shapes = shuffle([...DISTRACTOR_SHAPES]);
  const items: DistractorItemSpec[] = [];

  for (let i = 0; i < count; i++) {
    const col = safeOthers[i % Math.max(1, safeOthers.length)] ?? COLOR_PALETTE[0];
    items.push({
      id: i,
      shape: shapes[i % shapes.length],
      colorHex: col.hex,
      accentHex: col.accentHex,
      // Place in background plane so distractors never block the main subject
      laneZ: i === 0 ? -2.9 : -4.1,
      heightY: i === 0 ? 4.35 : 3.15,
      direction: i === 0 ? ((mainDirection * -1) as TravelDirection) : mainDirection,
      phaseOffset: i === 0 ? 0.08 : 0.24,
      speedMult: i === 0 ? 1.05 : 0.88,
    });
  }
  return items;
}
