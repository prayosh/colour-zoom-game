import {Canvas, useFrame, useThree} from '@react-three/fiber';
import {Bloom, EffectComposer} from '@react-three/postprocessing';
import {Physics} from '@react-three/rapier';
import type {MutableRefObject} from 'react';
import React, {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import {getSafePaletteForScene} from './colorEngine';
import {getConfig} from './constants';
import {type InputSnapshot, useInput} from './input';
import {getSceneById, SCENE_REGISTRY} from './scenes/registry';
import type {TouchState} from './TouchControls';
import type {
  AnswerFeedback,
  DistractorItemSpec,
  RoundPhase,
  RoundSpec,
} from './types';
import {type GameState} from './utils/helper';

// Static initial Canvas props (never inline objects on <Canvas>)
const INITIAL_CAMERA = {
  fov: getConfig('fov'),
  near: 0.1,
  far: 200,
  position: [
    getConfig('cameraX'),
    getConfig('cameraY'),
    getConfig('cameraZ'),
  ] as [number, number, number],
};

// Pre-allocated scratch math objects (zero allocations in useFrame)
const _camDesired = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _burstDummy = new THREE.Object3D();
const _burstColor = new THREE.Color();

const CONFETTI_COUNT = 42;
const CONFETTI_COLORS = [
  '#facc15',
  '#ef4444',
  '#3b82f6',
  '#22c55e',
  '#ec4899',
  '#f97316',
  '#a855f7',
];

/** 3D Celebratory star/confetti burst played above the vehicle on right answers. */
function CelebrationBurst({
  burstKey,
  paused,
}: {
  burstKey: number;
  paused: boolean;
}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const ageRef = useRef(10);

  const particles = useMemo(
    () =>
      Array.from({length: CONFETTI_COUNT}, (_, i) => {
        const angle = (i / CONFETTI_COUNT) * Math.PI * 2 + (i % 3) * 0.2;
        const speed = 2.4 + (i % 5) * 0.75;
        return {
          vx: Math.cos(angle) * speed,
          vy: 4.2 + (i % 4) * 1.15,
          vz: Math.sin(angle) * speed * 0.8,
          rotSpeed: 4 + (i % 4) * 2.5,
          color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        };
      }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < CONFETTI_COUNT; i++) {
      _burstColor.set(particles[i].color);
      mesh.setColorAt(i, _burstColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particles]);

  useEffect(() => {
    if (burstKey > 0) {
      ageRef.current = 0;
    }
  }, [burstKey]);

  useFrame((_, delta) => {
    const mesh = meshRef.current;
    if (!mesh || paused) return;

    if (ageRef.current > 2.2) {
      mesh.visible = false;
      return;
    }

    const dt = Math.min(delta, 0.1);
    ageRef.current += dt;
    const t = ageRef.current;
    mesh.visible = true;

    for (let i = 0; i < CONFETTI_COUNT; i++) {
      const p = particles[i];
      const x = p.vx * t;
      const y = 1.6 + p.vy * t - 4.8 * t * t;
      const z = p.vz * t;
      const fade = Math.max(0, 1 - t / 2.0);
      const scale = fade * 0.24;

      _burstDummy.position.set(x, Math.max(-2, y), z);
      _burstDummy.rotation.set(t * p.rotSpeed, t * p.rotSpeed * 0.8, i);
      _burstDummy.scale.setScalar(Math.max(0.001, scale));
      _burstDummy.updateMatrix();
      mesh.setMatrixAt(i, _burstDummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, CONFETTI_COUNT]}
      visible={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial
        color="#ffffff"
        roughness={0.35}
        metalness={0.1}
        emissive="#ffffff"
        emissiveIntensity={0.22}
      />
    </instancedMesh>
  );
}

/** Portrait-aware camera rig keeping the 3D road and toy vehicle crisply framed. */
function PortraitCameraRig({
  roundPhase,
  paused,
}: {
  roundPhase: RoundPhase;
  paused: boolean;
}) {
  const {camera, size} = useThree();

  useFrame(({clock}, delta) => {
    const aspect = size.width / Math.max(1, size.height);
    const baseFov = getConfig('fov');

    if (camera instanceof THREE.PerspectiveCamera) {
      // Widen FOV gracefully on narrow portrait viewports so road + trees + vehicle stay framed
      const targetFov =
        aspect < 1
          ? Math.min(68, baseFov / Math.pow(Math.max(aspect, 0.45), 0.34))
          : baseFov;
      if (Math.abs(camera.fov - targetFov) > 0.05) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
      }
    }

    if (paused) return;

    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    const pullback =
      aspect < 1 ? Math.min(1.24, 1 / Math.pow(Math.max(aspect, 0.48), 0.25)) : 1;

    // During QUESTION / FEEDBACK, frame slightly higher so the bottom answer tray never covers the center diorama
    const isTrayOpen = roundPhase === 'QUESTION' || roundPhase === 'FEEDBACK';
    const targetY = getConfig('cameraY') + (isTrayOpen ? 0.65 : 0);
    const targetZ = getConfig('cameraZ') * pullback + (isTrayOpen ? 0.6 : 0);
    const lookY = isTrayOpen ? -0.35 : 0.95;

    _camDesired.set(
      getConfig('cameraX') + Math.sin(t * 0.45) * 0.18,
      targetY + Math.sin(t * 0.8) * 0.06,
      targetZ,
    );
    camera.position.lerp(_camDesired, Math.min(1, dt * 4.5));

    _camLookAt.set(0, lookY, -0.4);
    camera.lookAt(_camLookAt);
  });

  return null;
}

/**
 * Small secondary background/passing 3D elements rendered during OBSERVE when
 * the player enables the Distractor Objects focus toggle. Kept distinctly smaller
 * and behind the main foreground lane so kids clearly know which object to track.
 */
function FocusDistractors({
  items,
  progressRef,
  visible,
  paused,
}: {
  items: readonly DistractorItemSpec[];
  progressRef: MutableRefObject<number>;
  visible: boolean;
  paused: boolean;
}) {
  const groupRefs = useRef<Array<THREE.Group | null>>([]);

  useFrame(({clock}) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);

    for (let i = 0; i < items.length; i++) {
      const grp = groupRefs.current[i];
      if (!grp) continue;
      if (!visible) {
        grp.visible = false;
        continue;
      }
      const item = items[i];
      const localP = THREE.MathUtils.clamp(
        (p - item.phaseOffset * 0.4) * item.speedMult + 0.08,
        0,
        1,
      );
      const span = 18.0;
      const x = item.direction * (-span * 0.5 + span * localP);
      const bobY = item.heightY + Math.sin(t * 4.2 + item.id * 2.1) * 0.32;

      grp.visible = true;
      grp.position.set(x, bobY, item.laneZ);
      grp.rotation.y = t * 2.2 + item.id;
      grp.rotation.z = Math.sin(t * 3.1 + item.id) * 0.18;
    }
  });

  if (items.length === 0) return null;

  return (
    <group>
      {items.map((item, idx) => (
        <group
          key={item.id}
          ref={(el) => {
            groupRefs.current[idx] = el;
          }}
          scale={0.44}
          visible={false}>
          {item.shape === 'star' ? (
            <group>
              <mesh castShadow>
                <octahedronGeometry args={[1.05, 0]} />
                <meshStandardMaterial
                  color={item.colorHex}
                  roughness={0.3}
                  metalness={0.1}
                />
              </mesh>
              <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
                <octahedronGeometry args={[0.92, 0]} />
                <meshStandardMaterial color={item.accentHex} roughness={0.35} />
              </mesh>
            </group>
          ) : item.shape === 'balloon' ? (
            <group>
              <mesh scale={[1, 1.2, 1]} castShadow>
                <sphereGeometry args={[0.95, 14, 12]} />
                <meshStandardMaterial color={item.colorHex} roughness={0.25} />
              </mesh>
              <mesh position={[0, -1.25, 0]}>
                <cylinderGeometry args={[0.04, 0.04, 0.9, 6]} />
                <meshStandardMaterial color="#f8fafc" />
              </mesh>
            </group>
          ) : item.shape === 'cube' ? (
            <mesh castShadow>
              <boxGeometry args={[1.35, 1.35, 1.35]} />
              <meshStandardMaterial color={item.colorHex} roughness={0.32} />
            </mesh>
          ) : (
            <group>
              <mesh castShadow>
                <sphereGeometry args={[0.95, 14, 12]} />
                <meshStandardMaterial color={item.colorHex} roughness={0.28} />
              </mesh>
              <mesh rotation={[Math.PI / 2.6, 0.3, 0]}>
                <torusGeometry args={[1.25, 0.12, 8, 20]} />
                <meshStandardMaterial color={item.accentHex} roughness={0.35} />
              </mesh>
            </group>
          )}
        </group>
      ))}
    </group>
  );
}

/** Static bounded directional sunlight optimized for the sunny toy diorama. */
function SunLight() {
  return (
    <directionalLight
      position={[10, 20, 12]}
      intensity={getConfig('sunIntensity')}
      color={getConfig('sunColor')}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-camera-near={1}
      shadow-camera-far={65}
      shadow-camera-left={-18}
      shadow-camera-right={18}
      shadow-camera-top={18}
      shadow-camera-bottom={-18}
      shadow-bias={-0.0005}
      shadow-normalBias={0.02}
    />
  );
}

interface SceneContentProps {
  gameState: GameState;
  currentRound: RoundSpec;
  roundPhase: RoundPhase;
  feedback: AnswerFeedback | null;
  celebrationKey: number;
  paused: boolean;
  progressBarRef: MutableRefObject<HTMLDivElement | null>;
  onObservationComplete: (roundId: number) => void;
}

/**
 * Core modular 3D scene driver.
 * Pulls the active scene backdrop and moving subject directly from the
 * modular SCENE_REGISTRY, runs the 3-5s observation timer cleanly in useFrame,
 * and powers the live Start-screen demo loop.
 */
function SceneContent({
  gameState,
  currentRound,
  roundPhase,
  feedback,
  celebrationKey,
  paused,
  progressBarRef,
  onObservationComplete,
}: SceneContentProps) {
  const progressRef = useRef(0);
  const elapsedRef = useRef(0);
  const completedRoundIdRef = useRef<number | null>(null);

  // Live Start-screen demo showcase state (cycles through all 4 registered 3D worlds)
  const [demoIndex, setDemoIndex] = useState(0);
  const demoProgressRef = useRef(0);

  const isPreview = gameState.status !== 'PLAYING';
  const sceneDef = isPreview
    ? SCENE_REGISTRY[demoIndex % SCENE_REGISTRY.length]
    : getSceneById(currentRound.sceneId);
  const BackdropComponent = sceneDef.BackdropComponent;
  const SubjectComponent = sceneDef.SubjectComponent;

  // Reset observation timer whenever a new round enters OBSERVE
  useEffect(() => {
    if (gameState.status === 'PLAYING' && roundPhase === 'OBSERVE') {
      elapsedRef.current = 0;
      progressRef.current = 0;
      completedRoundIdRef.current = null;
      if (progressBarRef.current) {
        progressBarRef.current.style.width = '0%';
      }
    }
  }, [gameState.status, roundPhase, currentRound.roundId, progressBarRef]);

  useFrame((_, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.1);

    // Live animated preview on START / VICTORY / GAME_OVER
    if (gameState.status !== 'PLAYING') {
      demoProgressRef.current += dt / 4.2;
      if (demoProgressRef.current >= 1) {
        demoProgressRef.current = 0;
        setDemoIndex((prev) => prev + 1);
      }
      return;
    }

    // Active 3-5 second OBSERVE pass
    if (roundPhase === 'OBSERVE') {
      elapsedRef.current += dt;
      const ratio = Math.min(
        1,
        elapsedRef.current / Math.max(1.5, currentRound.durationSec),
      );
      progressRef.current = ratio;

      // Update slim countdown bar directly without React re-renders
      if (progressBarRef.current) {
        progressBarRef.current.style.width = `${Math.round(ratio * 100)}%`;
      }

      if (
        ratio >= 1 &&
        completedRoundIdRef.current !== currentRound.roundId
      ) {
        completedRoundIdRef.current = currentRound.roundId;
        onObservationComplete(currentRound.roundId);
      }
    }
  });

  const previewPalette = getSafePaletteForScene(
    sceneDef.excludedTargetColorIds,
  );
  const previewColor = previewPalette[demoIndex % previewPalette.length];
  const previewSubject =
    sceneDef.subjects[demoIndex % sceneDef.subjects.length];
  const previewDirection = demoIndex % 2 === 0 ? 1 : -1;

  return (
    <>
      <color attach="background" args={[sceneDef.skyColor]} />
      <fog attach="fog" args={[sceneDef.fogColor, 26, 60]} />

      <PortraitCameraRig
        roundPhase={isPreview ? 'OBSERVE' : roundPhase}
        paused={paused}
      />

      {/* Inlined 3-Point Physically-Calibrated Daylight Rig */}
      <ambientLight
        color={getConfig('ambientColor')}
        intensity={getConfig('ambientIntensity')}
      />
      <SunLight />
      <hemisphereLight
        color={sceneDef.hemiSkyColor || getConfig('hemiSkyColor')}
        groundColor={sceneDef.hemiGroundColor || getConfig('hemiGroundColor')}
        intensity={getConfig('hemiIntensity')}
      />

      <Physics
        gravity={[0, getConfig('gravity'), 0]}
        paused={paused}
        timeStep={1 / 60}
        interpolate={false}>
        <BackdropComponent key={sceneDef.id} paused={paused} />

        <SubjectComponent
          key={`${sceneDef.id}-${isPreview ? demoIndex : currentRound.roundId}`}
          subjectId={isPreview ? previewSubject.id : currentRound.subjectId}
          colorHex={isPreview ? previewColor.hex : currentRound.targetColor.hex}
          accentHex={
            isPreview
              ? previewColor.accentHex
              : currentRound.targetColor.accentHex
          }
          lightHex={
            isPreview
              ? previewColor.lightHex
              : currentRound.targetColor.lightHex
          }
          direction={isPreview ? previewDirection : currentRound.direction}
          roundPhase={isPreview ? 'OBSERVE' : roundPhase}
          progressRef={isPreview ? demoProgressRef : progressRef}
          revealMode={!isPreview && roundPhase === 'FEEDBACK'}
          isCorrectFeedback={Boolean(feedback?.isCorrect)}
          paused={paused}
        />
      </Physics>

      <FocusDistractors
        items={currentRound.distractorItems}
        progressRef={progressRef}
        visible={!isPreview && roundPhase === 'OBSERVE'}
        paused={paused}
      />

      <CelebrationBurst burstKey={celebrationKey} paused={paused} />
    </>
  );
}

/** Synchronously probes WebGL2 context support before mounting <Canvas>. */
function canCreateWebGLContext(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    probeCanvas.width = 0;
    probeCanvas.height = 0;
    return true;
  } catch {
    return false;
  }
}

function WebGlUnavailableFallback(): React.ReactElement {
  return (
    <div
      role="alert"
      className="w-full h-full flex items-center justify-center bg-sky-100 text-slate-700 p-6 text-center text-sm font-semibold">
      3D graphics unavailable on this device or browser tab.
    </div>
  );
}

const WEBGL_CONTEXT_ERROR_RE = /webgl2? context/i;

interface CanvasErrorBoundaryProps {
  readonly children: React.ReactNode;
}

interface CanvasErrorBoundaryState {
  readonly error: Error | null;
}

class CanvasErrorBoundary extends Component {
  declare readonly props: CanvasErrorBoundaryProps;
  state: CanvasErrorBoundaryState = {error: null};

  static getDerivedStateFromError(error: Error): CanvasErrorBoundaryState {
    return {error};
  }

  componentDidCatch(error: Error): void {
    if (WEBGL_CONTEXT_ERROR_RE.test(error?.message ?? '')) {
      console.error(error);
    }
  }

  render(): React.ReactNode {
    const {error} = this.state;
    if (error) {
      if (!WEBGL_CONTEXT_ERROR_RE.test(error.message ?? '')) {
        throw error;
      }
      return <WebGlUnavailableFallback />;
    }
    return this.props.children;
  }
}

export interface GameProps {
  gameState: GameState;
  currentRound: RoundSpec;
  roundPhase: RoundPhase;
  feedback: AnswerFeedback | null;
  celebrationKey: number;
  paused: boolean;
  progressBarRef: MutableRefObject<HTMLDivElement | null>;
  onObservationComplete: (roundId: number) => void;
  externalInputRef?: MutableRefObject<InputSnapshot>;
  touchRef?: MutableRefObject<TouchState>;
}

/** Main 3D viewport component rendering the modular scene registry with Rapier & postprocessing. */
export function Game({
  gameState,
  currentRound,
  roundPhase,
  feedback,
  celebrationKey,
  paused,
  progressBarRef,
  onObservationComplete,
  externalInputRef,
}: GameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  // Preserve template useInput binding so keyboard & pointer snapshots stay live every frame
  useInput(containerRef, {enabled: true, externalInputRef});
  const [webGlAvailable, setWebGlAvailable] = useState(canCreateWebGLContext);

  const createGlRenderer = useCallback(
    (defaultProps: Record<string, unknown>) => {
      try {
        const context =
          !defaultProps.context &&
          defaultProps.canvas instanceof HTMLCanvasElement
            ? (defaultProps.canvas.getContext('webgl2', {
                alpha: false,
                antialias: false,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false,
              }) ?? undefined)
            : undefined;
        const renderer = new THREE.WebGLRenderer({
          ...defaultProps,
          ...(context ? {context} : {}),
          alpha: false,
          antialias: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: false,
        });
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        return renderer;
      } catch (err) {
        console.error(err);
        setWebGlAvailable(false);
        return new Promise<never>(() => {});
      }
    },
    [],
  );

  return (
    <div ref={containerRef} className="w-full h-full canvas-wrapper">
      {webGlAvailable ? (
        <CanvasErrorBoundary>
          <Canvas
            shadows
            dpr={[1, 1.25]}
            camera={INITIAL_CAMERA}
            gl={createGlRenderer}
            style={{width: '100%', height: '100%'}}>
            <Suspense fallback={null}>
              <SceneContent
                gameState={gameState}
                currentRound={currentRound}
                roundPhase={roundPhase}
                feedback={feedback}
                celebrationKey={celebrationKey}
                paused={paused}
                progressBarRef={progressBarRef}
                onObservationComplete={onObservationComplete}
              />

              <EffectComposer multisampling={4}>
                <Bloom
                  luminanceThreshold={1.08}
                  luminanceSmoothing={0.85}
                  intensity={0.28}
                  mipmapBlur
                />
              </EffectComposer>
            </Suspense>
          </Canvas>
        </CanvasErrorBoundary>
      ) : (
        <WebGlUnavailableFallback />
      )}
    </div>
  );
}
