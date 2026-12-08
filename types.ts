// tslint:disable
/* eslint-disable */

/** 3D Vector. */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** 3D Position as a tuple. */
export type Position3D = [number, number, number];

/** Represents an object in the 3D scene. */
export interface Entity3D {
  id: string | number;
  type?: string;
  position: Vec3 | Position3D;
  rotation?: Vec3 | Position3D;
  scale?: Vec3 | Position3D;
  velocity?: Vec3;
  active?: boolean;
  [key: string]: any;
}

/** Represents a particle in a particle system. */
export interface Particle {
  id: string | number;
  position: Vec3 | Position3D;
  velocity?: Vec3 | Position3D;
  life: number;
  maxLife: number;
  color?: string;
  size?: number;
  [key: string]: any;
}

/** Dynamic color entry from the kid-friendly palette. */
export interface ColorOption {
  id: string;
  name: string;
  /** Primary sRGB hex color applied to the 3D object & UI swatch. */
  hex: string;
  /** Rich deeper shade for toy trim, shadows, and swatch ring contrast. */
  accentHex: string;
  /** Bright highlight tint for glossy sheen accents. */
  lightHex: string;
  /** True when dark ink text has better contrast on top of this color. */
  darkText: boolean;
  /** Color IDs that are too close in hue to be paired as distractors in Standard mode. */
  avoidWith: readonly string[];
}

/** Observation speed setting controlling how long the 3D subject takes to cross. */
export type ObservationPace = 'easy' | 'medium' | 'sharp';

/** Recall choice closeness setting: Standard (distinct hues) vs Sharp Eye (closer shades). */
export type ColorChallengeMode = 'standard' | 'sharp-eye';

/** Persisted Mind-Sharpness & difficulty preferences. */
export interface MindSharpnessSettings {
  pace: ObservationPace;
  colorChallenge: ColorChallengeMode;
  distractorsEnabled: boolean;
}

/** Small secondary passing 3D element spawned when Distractor Objects mode is enabled. */
export interface DistractorItemSpec {
  id: number;
  shape: 'star' | 'orb' | 'balloon' | 'cube';
  colorHex: string;
  accentHex: string;
  laneZ: number;
  heightY: number;
  direction: TravelDirection;
  phaseOffset: number;
  speedMult: number;
}

/** Sub-phase within an active PLAYING round. */
export type RoundPhase = 'OBSERVE' | 'QUESTION' | 'FEEDBACK';

/** Direction the 3D moving subject travels across the portrait viewport. */
export type TravelDirection = 1 | -1;

/** Complete specification of a single visual-memory round. */
export interface RoundSpec {
  roundId: number;
  roundNumber: number;
  sceneId: string;
  sceneName: string;
  subjectId: string;
  subjectLabel: string;
  questionPrompt: string;
  targetColor: ColorOption;
  options: readonly ColorOption[];
  durationSec: number;
  direction: TravelDirection;
  distractorItems: readonly DistractorItemSpec[];
}

/** Feedback snapshot produced immediately when a child taps a color option. */
export interface AnswerFeedback {
  selectedColorId: string;
  correctColorId: string;
  isCorrect: boolean;
  pointsEarned: number;
  headline: string;
  subtext: string;
}
