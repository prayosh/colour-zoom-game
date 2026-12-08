import type React from 'react';
import type {MutableRefObject} from 'react';
import type {RoundPhase, TravelDirection} from '../types';

/** Descriptor for a single animated subject inside a 3D scene theme. */
export interface SceneSubjectSpec {
  id: string;
  label: string;
  /** Kid-friendly recall prompt displayed after the 3-5s pass. */
  questionPrompt: string;
}

/** Shared props injected into every modular 3D scene backdrop component. */
export interface SceneBackdropProps {
  paused: boolean;
}

/** Shared props injected into every modular 3D moving subject component. */
export interface SceneSubjectProps {
  subjectId: string;
  colorHex: string;
  accentHex: string;
  lightHex: string;
  direction: TravelDirection;
  roundPhase: RoundPhase;
  /** Mutable 0..1 traversal progress driven by the core scene loop in useFrame. */
  progressRef: MutableRefObject<number>;
  /** True when showing the subject in celebratory reveal mode during feedback. */
  revealMode: boolean;
  /** True when the player answered correctly (triggers joyful bounce). */
  isCorrectFeedback: boolean;
  /** True when menus pause the 3D scene. */
  paused: boolean;
}

/**
 * Modular 3D Scene Theme Contract.
 *
 * Adding future themes only requires implementing a new `SceneThemeDefinition`
 * and registering it inside `scenes/registry.ts`. The core loop, dynamic color
 * engine, safe background-contrast filtering, camera controller, and 3-option
 * recall system work automatically with zero rewrites.
 */
export interface SceneThemeDefinition {
  id: string;
  name: string;
  subtitle: string;
  skyColor: string;
  fogColor: string;
  hemiSkyColor: string;
  hemiGroundColor: string;
  /**
   * Palette color IDs excluded as the TARGET color in this scene so the moving
   * object always pops with strong contrast against the scene's backdrop.
   */
  excludedTargetColorIds?: readonly string[];
  subjects: readonly SceneSubjectSpec[];
  BackdropComponent: React.FC<SceneBackdropProps>;
  SubjectComponent: React.FC<SceneSubjectProps>;
}
