import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {createSeededRandom} from '../utils';
import type {
  SceneBackdropProps,
  SceneSubjectProps,
  SceneThemeDefinition,
} from './types';

// Pre-allocated scratch helpers (zero allocations in useFrame)
const _dummy = new THREE.Object3D();

const RAIL_TOP_Y = 0.24;
const TRAIN_WHEEL_R = 0.34;

/** Procedural meadow grass texture for miniature railway hills. */
function createRailwayMeadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = createSeededRandom(814);
    ctx.fillStyle = '#62bd58';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5500; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const sz = 1 + rng() * 3;
      const r = rng();
      ctx.fillStyle = r < 0.4 ? '#75cf6a' : r < 0.75 ? '#51a648' : '#85dd78';
      ctx.fillRect(x, y, sz, sz);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Horizon fade cylinder for the storybook railway sky. */
function RailwayHazeWall({color = '#c7ecff'}: {color?: string}) {
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const ctx = c.getContext('2d');
    if (ctx) {
      const gr = ctx.createLinearGradient(0, 256, 0, 0);
      const col = new THREE.Color(color);
      const r = Math.round(col.r * 255);
      const g = Math.round(col.g * 255);
      const b = Math.round(col.b * 255);
      gr.addColorStop(0, `rgba(${r}, ${g}, ${b}, 1)`);
      gr.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.35)`);
      gr.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, 16, 256);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [color]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <mesh position={[0, 7.5, 0]}>
      <cylinderGeometry args={[48, 48, 22, 36, 1, true]} />
      <meshBasicMaterial
        map={texture}
        transparent
        side={THREE.DoubleSide}
        fog={false}
        depthWrite={false}
      />
    </mesh>
  );
}

/** Miniature wooden-toy pine tree resting at y = 0. */
function WoodenToyTree({
  position,
  scale,
  tint,
}: {
  position: [number, number, number];
  scale: number;
  tint: string;
  key?: React.Key;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.7, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.18, 0.26, 1.4, 8]} />
        <meshStandardMaterial color="#b07d4f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.05, 1.55, 8]} />
        <meshStandardMaterial color={tint} roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow>
        <coneGeometry args={[0.78, 1.3, 8]} />
        <meshStandardMaterial color={tint} roughness={0.76} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Scene 3 Backdrop: Miniature wooden toy railway with rolling green hills,
 * gravel track bed, wooden sleepers & rails, cozy station shelter, and toy trees.
 */
export function ToyTrainBackdrop({paused}: SceneBackdropProps) {
  const meadowTexture = useMemo(() => createRailwayMeadowTexture(), []);
  useEffect(() => () => meadowTexture.dispose(), [meadowTexture]);

  const cloudsRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (paused || !cloudsRef.current) return;
    cloudsRef.current.position.x = Math.sin(clock.getElapsedTime() * 0.14) * 2.2;
  });

  const terrainGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(110, 110, 44, 44);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = -pos.getY(i);
      const trackClear = Math.abs(z);
      let h = -0.04;
      if (trackClear > 2.6) {
        const blend = Math.min(1, (trackClear - 2.6) / 5.0);
        const hills =
          (Math.sin(x * 0.16 + 0.5) * Math.cos(z * 0.14) * 1.7 +
            Math.cos(x * 0.09) * 1.2 +
            1.2) *
          blend;
        const backLift = z < -4 ? Math.min(3.5, (-z - 4) * 0.16) : 0;
        h += hills + backLift;
      }
      const dist = Math.hypot(x, z);
      if (dist > 34) {
        const t = (dist - 34) / 22;
        h -= t * t * 6.5;
      }
      pos.setZ(i, h);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => () => terrainGeom.dispose(), [terrainGeom]);

  const {sleepers, trees} = useMemo(() => {
    const sleeperXs: number[] = [];
    for (let x = -22; x <= 22; x += 0.92) {
      sleeperXs.push(x);
    }

    const rng = createSeededRandom(921);
    const greens = ['#2b9348', '#38a169', '#238246', '#46b55b'];
    const treeCoords: Array<[number, number]> = [
      [-7.2, -4.4],
      [-4.6, -5.0],
      [-2.1, -6.2],
      [2.6, -5.6],
      [5.4, -4.8],
      [8.0, -4.6],
      [-9.0, -7.8],
      [-4.8, -9.0],
      [-0.5, -9.6],
      [4.2, -9.2],
      [8.5, -8.0],
      [-8.4, 3.8],
      [8.1, 4.0],
    ];

    const sampleHillY = (x: number, z: number): number => {
      const trackClear = Math.abs(z);
      if (trackClear <= 2.6) return 0;
      const blend = Math.min(1, (trackClear - 2.6) / 5.0);
      const hills =
        (Math.sin(x * 0.16 + 0.5) * Math.cos(z * 0.14) * 1.7 +
          Math.cos(x * 0.09) * 1.2 +
          1.2) *
        blend;
      const backLift = z < -4 ? Math.min(3.5, (-z - 4) * 0.16) : 0;
      return -0.04 + hills + backLift;
    };

    const treeList = treeCoords.map(([x, z], idx) => ({
      id: idx,
      x,
      y: Math.max(0, sampleHillY(x, z) - 0.08),
      z,
      scale: 0.8 + rng() * 0.4,
      tint: greens[idx % greens.length],
    }));

    return {sleepers: sleeperXs, trees: treeList};
  }, []);

  return (
    <group>
      <RailwayHazeWall color="#c7ecff" />

      {/* Warm Storybook Clouds */}
      <group ref={cloudsRef}>
        {[
          [-6.5, 9.8, -17, 1.3],
          [3.5, 10.8, -19, 1.45],
          [9.5, 9.2, -16, 1.05],
        ].map(([cx, cy, cz, sc], idx) => (
          <group key={idx} position={[cx, cy, cz]} scale={sc}>
            <mesh>
              <sphereGeometry args={[1, 10, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} />
            </mesh>
            <mesh position={[-0.9, -0.1, 0]}>
              <sphereGeometry args={[0.75, 10, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} />
            </mesh>
            <mesh position={[0.9, -0.1, 0]}>
              <sphereGeometry args={[0.78, 10, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Rapier Fixed Ground */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[55, 0.5, 55]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Rolling Green Toy Hills */}
      <mesh
        geometry={terrainGeom}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <meshStandardMaterial
          map={meadowTexture}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* Raised Light-Tan Gravel Track Ballast */}
      <mesh position={[0, 0.03, 0]} receiveShadow>
        <boxGeometry args={[52, 0.08, 3.1]} />
        <meshStandardMaterial color="#e7dcc8" roughness={0.92} />
      </mesh>

      {/* Wooden Railway Sleepers / Ties */}
      {sleepers.map((sx, idx) => (
        <mesh key={idx} position={[sx, 0.11, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.1, 2.35]} />
          <meshStandardMaterial color="#b07d4f" roughness={0.82} />
        </mesh>
      ))}

      {/* Twin Smooth Wooden Toy Rails (Top at y = RAIL_TOP_Y = 0.24) */}
      <mesh position={[0, 0.19, -0.78]} castShadow receiveShadow>
        <boxGeometry args={[52, 0.1, 0.16]} />
        <meshStandardMaterial color="#d4a373" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.19, 0.78]} castShadow receiveShadow>
        <boxGeometry args={[52, 0.1, 0.16]} />
        <meshStandardMaterial color="#d4a373" roughness={0.55} />
      </mesh>

      {/* Cute Wooden Crossing Signpost behind the Tracks */}
      <group position={[-2.9, 0, -2.55]}>
        <mesh position={[0, 1.05, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.1, 2.1, 8]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.65} />
        </mesh>
        <mesh position={[0, 1.85, 0.08]} rotation={[0, 0, 0.65]} castShadow>
          <boxGeometry args={[1.05, 0.18, 0.06]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.85, 0.08]} rotation={[0, 0, -0.65]} castShadow>
          <boxGeometry args={[1.05, 0.18, 0.06]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
      </group>

      {/* Cozy Miniature Station Gazebo in Midground */}
      <group position={[3.2, 0, -3.7]}>
        <mesh position={[0, 0.1, 0]} receiveShadow>
          <boxGeometry args={[2.5, 0.2, 1.6]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
        <mesh position={[-1.0, 0.95, 0.55]} castShadow>
          <boxGeometry args={[0.14, 1.5, 0.14]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.75} />
        </mesh>
        <mesh position={[1.0, 0.95, 0.55]} castShadow>
          <boxGeometry args={[0.14, 1.5, 0.14]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.75} />
        </mesh>
        <mesh position={[-1.0, 0.95, -0.55]} castShadow>
          <boxGeometry args={[0.14, 1.5, 0.14]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.75} />
        </mesh>
        <mesh position={[1.0, 0.95, -0.55]} castShadow>
          <boxGeometry args={[0.14, 1.5, 0.14]} />
          <meshStandardMaterial color="#fef3c7" roughness={0.75} />
        </mesh>
        <mesh position={[0, 2.02, 0]} castShadow>
          <coneGeometry args={[1.95, 0.95, 4]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.65} />
        </mesh>
      </group>

      {/* Wooden Toy Pine Trees */}
      {trees.map((t) => (
        <WoodenToyTree
          key={t.id}
          position={[t.x, t.y, t.z]}
          scale={t.scale}
          tint={t.tint}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Toy Trains (Authored Facing -Z, Wheels at y = 0)
// ============================================================================

/** Spinning train wheel resting cleanly at local y = 0. */
function TrainWheel({
  position,
  radius = TRAIN_WHEEL_R,
  wheelRef,
}: {
  position: [number, number, number];
  radius?: number;
  wheelRef: (el: THREE.Group | null) => void;
}) {
  return (
    <group position={position} ref={wheelRef}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[radius, radius, 0.18, 16]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.62, radius * 0.62, 0.21, 12]} />
        <meshStandardMaterial color="#fde047" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.23, radius * 1.15, 0.08]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
    </group>
  );
}

/** Playful 3D Toy Steam Locomotive Engine (faces -Z, wheels touch y = 0). */
function ToyTrainEngineMesh({
  colorHex,
  accentHex,
  setWheelRef,
}: {
  colorHex: string;
  accentHex: string;
  setWheelRef: (index: number) => (el: THREE.Group | null) => void;
}) {
  return (
    <group>
      {/* Heavy Underframe Chassis */}
      <mesh position={[0, 0.56, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.64, 0.34, 4.15]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} />
      </mesh>
      {/* Front Cowcatcher (-Z) */}
      <mesh position={[0, 0.42, -2.26]} rotation={[0.4, 0, 0]} castShadow>
        <coneGeometry args={[0.88, 0.68, 4]} />
        <meshStandardMaterial color={accentHex} roughness={0.45} />
      </mesh>
      {/* Prominent Dynamic-Color Cylindrical Boiler (-Z front half) */}
      <mesh
        position={[0, 1.24, -0.55]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow>
        <cylinderGeometry args={[0.72, 0.72, 2.35, 18]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.08}
        />
      </mesh>
      {/* Boiler Nose Cap */}
      <mesh position={[0, 1.24, -1.75]} castShadow>
        <sphereGeometry args={[0.7, 14, 12]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>
      {/* Bright Glowing Headlamp */}
      <mesh position={[0, 1.46, -2.35]}>
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.55}
        />
      </mesh>
      {/* Toy Smokestack Funnel */}
      <mesh position={[0, 2.1, -1.25]} castShadow>
        <cylinderGeometry args={[0.32, 0.2, 0.75, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.48, -1.25]}>
        <cylinderGeometry args={[0.37, 0.32, 0.14, 12]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.35} metalness={0.3} />
      </mesh>
      {/* Steam Dome */}
      <mesh position={[0, 1.98, -0.32]} castShadow>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#fbbf24" roughness={0.35} metalness={0.25} />
      </mesh>
      {/* Tall Cozy Driver Cab (+Z back half, vividly dynamic-colored) */}
      <mesh position={[0, 1.56, 1.22]} castShadow receiveShadow>
        <boxGeometry args={[1.68, 1.68, 1.56]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.08}
        />
      </mesh>
      {/* Overhanging Cab Roof */}
      <mesh position={[0, 2.46, 1.22]} castShadow>
        <boxGeometry args={[1.88, 0.2, 1.84]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Side & Front Cab Windows */}
      <mesh position={[0.85, 1.72, 1.22]}>
        <boxGeometry args={[0.04, 0.68, 0.92]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      <mesh position={[-0.85, 1.72, 1.22]}>
        <boxGeometry args={[0.04, 0.68, 0.92]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.82, 0.43]}>
        <boxGeometry args={[1.1, 0.56, 0.04]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      {/* 6 Spinning Train Wheels aligned with rails at z = +-0.78 */}
      <TrainWheel position={[-0.78, TRAIN_WHEEL_R, -1.25]} wheelRef={setWheelRef(0)} />
      <TrainWheel position={[0.78, TRAIN_WHEEL_R, -1.25]} wheelRef={setWheelRef(1)} />
      <TrainWheel position={[-0.78, TRAIN_WHEEL_R, 0.0]} wheelRef={setWheelRef(2)} />
      <TrainWheel position={[0.78, TRAIN_WHEEL_R, 0.0]} wheelRef={setWheelRef(3)} />
      <TrainWheel position={[-0.78, TRAIN_WHEEL_R, 1.28]} wheelRef={setWheelRef(4)} />
      <TrainWheel position={[0.78, TRAIN_WHEEL_R, 1.28]} wheelRef={setWheelRef(5)} />
    </group>
  );
}

/** Playful 3D Toy Passenger Train Carriage (faces -Z, wheels touch y = 0). */
function ToyTrainCarriageMesh({
  colorHex,
  accentHex,
  setWheelRef,
}: {
  colorHex: string;
  accentHex: string;
  setWheelRef: (index: number) => (el: THREE.Group | null) => void;
}) {
  return (
    <group>
      {/* Underframe Chassis */}
      <mesh position={[0, 0.54, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.68, 0.3, 4.3]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} />
      </mesh>
      {/* Magnetic Toy Couplers (Front & Back) */}
      <mesh position={[0, 0.54, -2.3]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.28, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.54, 2.3]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.28, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Main Vivid Dynamic-Color Passenger Carriage Body */}
      <mesh position={[0, 1.44, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.76, 1.54, 3.95]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.08}
        />
      </mesh>
      {/* Decorative Side Stripe */}
      <mesh position={[0, 1.02, 0]}>
        <boxGeometry args={[1.8, 0.16, 3.98]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Curved Storybook Roof */}
      <mesh
        position={[0, 2.24, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        scale={[1.0, 1.0, 0.36]}
        castShadow>
        <cylinderGeometry args={[0.92, 0.92, 4.1, 14]} />
        <meshStandardMaterial color={accentHex} roughness={0.42} />
      </mesh>
      {/* Row of 3 Bright Toy Passenger Windows per Side */}
      {[-1.15, 0, 1.15].map((wz, i) => (
        <React.Fragment key={i}>
          <mesh position={[0.9, 1.58, wz]}>
            <boxGeometry args={[0.04, 0.62, 0.8]} />
            <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
          </mesh>
          <mesh position={[-0.9, 1.58, wz]}>
            <boxGeometry args={[0.04, 0.62, 0.8]} />
            <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
          </mesh>
        </React.Fragment>
      ))}
      {/* 4 Spinning Bogie Wheels */}
      <TrainWheel position={[-0.78, TRAIN_WHEEL_R, -1.25]} wheelRef={setWheelRef(0)} />
      <TrainWheel position={[0.78, TRAIN_WHEEL_R, -1.25]} wheelRef={setWheelRef(1)} />
      <TrainWheel position={[-0.78, TRAIN_WHEEL_R, 1.25]} wheelRef={setWheelRef(2)} />
      <TrainWheel position={[0.78, TRAIN_WHEEL_R, 1.25]} wheelRef={setWheelRef(3)} />
    </group>
  );
}

/**
 * Animated toy train controller rolling smoothly along the wooden rails
 * with playful steam puffs and spinning wheels.
 */
export function ToyTrainSubject({
  subjectId,
  colorHex,
  accentHex,
  direction,
  roundPhase,
  progressRef,
  revealMode,
  isCorrectFeedback,
  paused,
}: SceneSubjectProps) {
  const rootRef = useRef<THREE.Group>(null);
  const chugRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<Array<THREE.Group | null>>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const steamRef = useRef<THREE.InstancedMesh>(null);
  const lastXRef = useRef(0);
  const wheelAngleRef = useRef(0);

  const steamState = useRef(
    Array.from({length: 10}, (_, i) => ({
      age: i / 10,
      x: 0,
      y: -10,
      z: 0,
    })),
  );

  const setWheelRef = (index: number) => (el: THREE.Group | null) => {
    wheelRefs.current[index] = el;
  };

  useFrame(({clock}, delta) => {
    const root = rootRef.current;
    if (!root || paused) return;

    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (roundPhase === 'QUESTION' && !revealMode) {
      root.visible = false;
      if (steamRef.current) steamRef.current.visible = false;
      return;
    }

    root.visible = true;

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 8));
      root.position.y = RAIL_TOP_Y;
      root.position.z = 0;
      const showcaseYaw = direction === 1 ? -Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3;
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, showcaseYaw, Math.min(1, dt * 6));
      if (chugRef.current) {
        chugRef.current.position.y = isCorrectFeedback
          ? Math.abs(Math.sin(t * 7.5)) * 0.22
          : Math.sin(t * 3.5) * 0.025;
      }
      if (steamRef.current) steamRef.current.visible = false;
      return;
    }

    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 21.0;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    const dx = Math.abs(x - lastXRef.current);
    lastXRef.current = x;
    wheelAngleRef.current += dx / TRAIN_WHEEL_R;

    root.position.set(x, RAIL_TOP_Y, 0);
    root.rotation.y = direction === 1 ? -Math.PI / 2 : Math.PI / 2;

    for (let i = 0; i < 6; i++) {
      const w = wheelRefs.current[i];
      if (w) w.rotation.x = -wheelAngleRef.current;
    }

    if (chugRef.current) {
      chugRef.current.position.y = Math.abs(Math.sin(t * 15)) * 0.04;
      chugRef.current.rotation.z = Math.sin(t * 7.5) * 0.012;
    }

    // Fluffy steam puffs rising from the engine funnel
    if (steamRef.current) {
      const showSteam = subjectId === 'train-engine';
      steamRef.current.visible = showSteam;
      if (showSteam) {
        const stackX = x + direction * 1.25;
        const puffs = steamState.current;
        for (let i = 0; i < puffs.length; i++) {
          const pf = puffs[i];
          pf.age += dt * 1.35;
          if (pf.age >= 1) {
            pf.age = 0;
            pf.x = stackX;
            pf.y = RAIL_TOP_Y + 2.68;
            pf.z = (i % 2 === 0 ? 0.08 : -0.08);
          } else {
            pf.x -= direction * dt * 1.4;
            pf.y += dt * 1.35;
          }
          const s = Math.sin(pf.age * Math.PI) * 0.36;
          _dummy.position.set(pf.x, pf.y, pf.z);
          _dummy.scale.setScalar(Math.max(0.001, s));
          _dummy.updateMatrix();
          steamRef.current.setMatrixAt(i, _dummy.matrix);
        }
        steamRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[-10.5 * direction, RAIL_TOP_Y, 0]}>
        <group ref={chugRef}>
          {subjectId === 'train-carriage' ? (
            <ToyTrainCarriageMesh
              colorHex={colorHex}
              accentHex={accentHex}
              setWheelRef={setWheelRef}
            />
          ) : (
            <ToyTrainEngineMesh
              colorHex={colorHex}
              accentHex={accentHex}
              setWheelRef={setWheelRef}
            />
          )}
        </group>
      </group>

      <instancedMesh ref={steamRef} args={[undefined, undefined, 10]}>
        <sphereGeometry args={[1, 9, 9]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.78}
          roughness={0.95}
        />
      </instancedMesh>
    </group>
  );
}

/** Registered Scene Theme #3: Toy Train & Tracks. */
export const TOY_TRAIN_SCENE: SceneThemeDefinition = {
  id: 'toy-train',
  name: 'Toy Train & Tracks',
  subtitle: 'Wooden Railway Hills',
  skyColor: '#c7ecff',
  fogColor: '#c7ecff',
  hemiSkyColor: '#93c5fd',
  hemiGroundColor: '#66a84f',
  // Exclude brown so the train contrasts cleanly against the wooden sleepers & rails
  excludedTargetColorIds: ['brown'],
  subjects: [
    {
      id: 'train-engine',
      label: 'Train Engine',
      questionPrompt: 'What color was the Train?',
    },
    {
      id: 'train-carriage',
      label: 'Train Carriage',
      questionPrompt: 'What color was the Train?',
    },
  ],
  BackdropComponent: ToyTrainBackdrop,
  SubjectComponent: ToyTrainSubject,
};
