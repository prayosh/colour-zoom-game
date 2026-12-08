import {
  generateDistractorItems,
  generateDynamicColorQuestion,
} from '../colorEngine';
import {getConfig} from '../constants';
import type {
  MindSharpnessSettings,
  ObservationPace,
  RoundSpec,
  TravelDirection,
} from '../types';
import {BAKERY_TREATS_SCENE} from './bakeryTreatsScene';
import {FRUIT_JUICE_SCENE} from './fruitJuiceScene';
import {GARDEN_FRIENDS_SCENE} from './gardenFriendsScene';
import {JUNGLE_SAFARI_SCENE} from './jungleSafariScene';
import {MUSIC_PARTY_SCENE} from './musicPartyScene';
import {OCEAN_SEA_SCENE} from './oceanSeaScene';
import {ROAD_VEHICLES_SCENE} from './roadVehiclesScene';
import {SKY_BALLOONS_SCENE} from './skyBalloonsScene';
import {SPACE_ROCKETS_SCENE} from './spaceRocketsScene';
import {TOY_TRAIN_SCENE} from './toyTrainScene';
import type {SceneThemeDefinition} from './types';

/** Default Mind-Sharpness preferences for first-time players. */
export const DEFAULT_MIND_SETTINGS: MindSharpnessSettings = {
  pace: 'medium',
  colorChallenge: 'standard',
  distractorsEnabled: false,
};

const PACE_WINDOWS: Record<ObservationPace, readonly [number, number]> = {
  easy: [4.5, 5.0],
  medium: [3.5, 4.0],
  sharp: [2.5, 3.0],
};

/**
 * Modular 3D Scene Registry — Complete 10-Scene Roster.
 *
 * 1. Road & Vehicles (Car, Bus, Truck)
 * 2. Garden & Friends (Butterfly, Bird)
 * 3. Toy Train & Tracks (Train Engine, Train Carriage)
 * 4. Sky Balloons & Kites (Hot-Air Balloon, Party Balloon, Kite)
 * 5. Ocean & Sea Creatures (Fish, Crab, Submarine)
 * 6. Bakery & Sweet Treats (Cupcake, Ice Cream, Donut)
 * 7. Space & Rockets (Rocket Ship, Flying Saucer, Space Rover)
 * 8. Jungle Safari & Friends (Parrot, Elephant, Turtle)
 * 9. Fruit & Juice Stall (Fruit Bowl, Smoothie Cup, Fruit)
 * 10. Music & Party Stage (Guitar, Drum, Gift Box)
 */
export const SCENE_REGISTRY: readonly SceneThemeDefinition[] = [
  ROAD_VEHICLES_SCENE,
  GARDEN_FRIENDS_SCENE,
  TOY_TRAIN_SCENE,
  SKY_BALLOONS_SCENE,
  OCEAN_SEA_SCENE,
  BAKERY_TREATS_SCENE,
  SPACE_ROCKETS_SCENE,
  JUNGLE_SAFARI_SCENE,
  FRUIT_JUICE_SCENE,
  MUSIC_PARTY_SCENE,
];

/** Looks up a registered 3D scene by its unique ID (falls back to first scene). */
export function getSceneById(sceneId: string): SceneThemeDefinition {
  return (
    SCENE_REGISTRY.find((scene) => scene.id === sceneId) ?? SCENE_REGISTRY[0]
  );
}

/**
 * Generates a fresh round specification from the modular 10-scene registry,
 * dynamic color engine, and active Mind-Sharpness settings:
 * - Randomly picks one of all 10 scenes without repeating `previousSceneId`.
 * - Randomly picks a sub-object variant from that scene.
 * - Picks a target color contrasting clearly against the scene's backdrop,
 *   pairing either 2 distinct colors (`standard`) or 2 closer shades (`sharp-eye`).
 * - Configures pass duration from `settings.pace` (Easy / Medium / Sharp).
 * - Optionally generates 1–2 small passing distractor objects in other colors.
 */
export function buildRoundSpec(options: {
  roundId: number;
  roundNumber: number;
  previousSceneId?: string;
  previousColorId?: string;
  previousSubjectId?: string;
  assistOn?: boolean;
  mindSettings?: MindSharpnessSettings;
}): RoundSpec {
  const {
    roundId,
    roundNumber,
    previousSceneId,
    previousColorId,
    previousSubjectId,
    assistOn = false,
    mindSettings = DEFAULT_MIND_SETTINGS,
  } = options;

  // Randomly select one of all 10 scenes, never repeating the immediately preceding scene
  const scenePool =
    SCENE_REGISTRY.length > 1 && previousSceneId
      ? SCENE_REGISTRY.filter((s) => s.id !== previousSceneId)
      : SCENE_REGISTRY;
  const scene = scenePool[Math.floor(Math.random() * scenePool.length)];

  // Pick a random sub-object variant from the selected scene
  const subjectCandidates = scene.subjects.filter(
    (s) => s.id !== previousSubjectId,
  );
  const pool =
    subjectCandidates.length > 0 ? subjectCandidates : scene.subjects;
  const subject = pool[Math.floor(Math.random() * pool.length)];

  // Generate dynamic target color respecting scene background contrast & Color Challenge mode
  const {targetColor, options: colorChoices} = generateDynamicColorQuestion(
    previousColorId,
    scene.excludedTargetColorIds,
    mindSettings.colorChallenge,
  );

  // Compute observation window from selected Observation Pace (gently slowed if Assist is On)
  const [minSec, maxSec] = PACE_WINDOWS[mindSettings.pace] ?? PACE_WINDOWS.medium;
  const baseDuration = minSec + Math.random() * (maxSec - minSec);
  const durationSec = assistOn
    ? Math.min(6.2, baseDuration * getConfig('assistTimeMultiplier'))
    : baseDuration;

  const direction: TravelDirection = Math.random() < 0.5 ? 1 : -1;

  // Optional 1–2 small secondary passing elements of different colors for extra focus training
  const distractorItems = mindSettings.distractorsEnabled
    ? generateDistractorItems(
        targetColor.id,
        scene.excludedTargetColorIds,
        direction,
      )
    : [];

  return {
    roundId,
    roundNumber,
    sceneId: scene.id,
    sceneName: scene.name,
    subjectId: subject.id,
    subjectLabel: subject.label,
    questionPrompt: subject.questionPrompt,
    targetColor,
    options: colorChoices,
    durationSec,
    direction,
    distractorItems,
  };
}
