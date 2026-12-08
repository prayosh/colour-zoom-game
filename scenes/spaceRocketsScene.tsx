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

// Pre-allocated scratch helper (zero allocations in useFrame)
const _dummy = new THREE.Object3D();

const ROVER_WHEEL_R = 0.34;
const MOON_FLOOR_Y = 0.04;

/** Procedural soft silver-lavender lunar crater texture. */
function createLunarTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = createSeededRandom(709);
    ctx.fillStyle = '#9aa5c4';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 40; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = Math.max(4, 8 + rng() * 22);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#8591b3';
      ctx.fill();
      ctx.strokeStyle = '#b4bfd9';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Twinkling 3D Starfield sparkling across the cosmic backdrop. */
function TwinklingStars({paused}: {paused: boolean}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const stars = useMemo(() => {
    const rng = createSeededRandom(7701);
    return Array.from({length: 65}, () => ({
      x: (rng() - 0.5) * 32,
      y: 0.5 + rng() * 14,
      z: -12 - rng() * 14,
      baseScale: 0.08 + rng() * 0.12,
      speed: 1.5 + rng() * 3.0,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame(({clock}) => {
    const mesh = meshRef.current;
    if (!mesh || paused) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const twinkle = 0.65 + 0.55 * Math.sin(t * s.speed + s.phase);
      _dummy.position.set(s.x, s.y, s.z);
      _dummy.rotation.set(0, t * 0.4 + s.phase, 0);
      _dummy.scale.setScalar(s.baseScale * twinkle);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 65]}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial color="#fef9c3" fog={false} />
    </instancedMesh>
  );
}

/**
 * Scene 7 Backdrop: Colorful, kid-friendly cosmic space scene with twinkling
 * 3D stars, ringed pastel planets, glowing nebula puffs, and a silver lunar
 * ridge at y = 0 for the Space Rover.
 */
export function SpaceRocketsBackdrop({paused}: SceneBackdropProps) {
  const lunarTexture = useMemo(() => createLunarTexture(), []);
  useEffect(() => () => lunarTexture.dispose(), [lunarTexture]);

  const ringedPlanetRef = useRef<THREE.Group>(null);
  const moonRef = useRef<THREE.Mesh>(null);

  useFrame(({clock}, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    if (ringedPlanetRef.current) {
      ringedPlanetRef.current.rotation.y += dt * 0.18;
      ringedPlanetRef.current.position.y = 7.4 + Math.sin(t * 0.6) * 0.25;
    }
    if (moonRef.current) {
      moonRef.current.rotation.y += dt * 0.12;
    }
  });

  const craters = useMemo(
    () => [
      {x: -4.2, z: -2.2, r: 0.9},
      {x: 1.5, z: -2.8, r: 1.15},
      {x: 5.0, z: -1.9, r: 0.78},
      {x: -2.0, z: 2.3, r: 0.75},
      {x: 3.4, z: 2.2, r: 0.85},
    ],
    [],
  );

  return (
    <group>
      <TwinklingStars paused={paused} />

      {/* Soft Glowing Cosmic Nebula Puffs (Deep Violet / Magenta / Cyan Accents) */}
      <group position={[0, 5.5, -18]}>
        <mesh position={[-5.5, 1.5, 0]} scale={[2.6, 1.5, 1]}>
          <sphereGeometry args={[2.2, 14, 12]} />
          <meshBasicMaterial
            color="#6d28d9"
            transparent
            opacity={0.22}
            fog={false}
          />
        </mesh>
        <mesh position={[4.8, 0.5, -1]} scale={[2.4, 1.6, 1]}>
          <sphereGeometry args={[2.4, 14, 12]} />
          <meshBasicMaterial
            color="#2563eb"
            transparent
            opacity={0.22}
            fog={false}
          />
        </mesh>
        <mesh position={[0, 3.2, -2]} scale={[3.0, 1.4, 1]}>
          <sphereGeometry args={[2.1, 14, 12]} />
          <meshBasicMaterial
            color="#9333ea"
            transparent
            opacity={0.18}
            fog={false}
          />
        </mesh>
      </group>

      {/* Distant Ringed Storybook Planet */}
      <group ref={ringedPlanetRef} position={[-4.2, 7.4, -14]}>
        <mesh>
          <sphereGeometry args={[1.6, 20, 18]} />
          <meshStandardMaterial color="#f6c78e" roughness={0.6} />
        </mesh>
        <mesh rotation={[1.22, 0.25, 0.18]}>
          <torusGeometry args={[2.55, 0.24, 8, 32]} />
          <meshStandardMaterial color="#fde68a" roughness={0.5} />
        </mesh>
      </group>

      {/* Distant Pastel Moon */}
      <mesh ref={moonRef} position={[4.6, 8.2, -16]}>
        <sphereGeometry args={[1.25, 18, 16]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
      </mesh>

      {/* Rapier Fixed Moon Ground Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[50, 0.5, 50]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Silver-Lavender Lunar Ground Strip (clean flat track for Space Rover) */}
      <mesh position={[0, -0.48, 0]} receiveShadow>
        <boxGeometry args={[62, 1.0, 14]} />
        <meshStandardMaterial map={lunarTexture} roughness={0.88} />
      </mesh>

      {/* Cute Raised Crater Rims along the Foreground & Background Edges */}
      {craters.map((cr, idx) => (
        <mesh
          key={idx}
          position={[cr.x, 0.06, cr.z]}
          rotation={[Math.PI / 2, 0, 0]}
          receiveShadow>
          <torusGeometry args={[cr.r, 0.14, 8, 18]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.85} />
        </mesh>
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Space Subjects (Authored Facing -Z)
// ============================================================================

/** Retro Toy 3D Rocket Ship with animated glowing booster flame (faces -Z). */
function ToyRocketMesh({
  colorHex,
  accentHex,
  flameRef,
}: {
  colorHex: string;
  accentHex: string;
  flameRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.12}>
      {/* Main Dynamic-Color Rocket Fuselage (pointing along -Z) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.72, 1.85, 12, 20]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.28}
          metalness={0.14}
        />
      </mesh>
      {/* Pointed Nose Cone (-Z Front) */}
      <mesh
        position={[0, 0, -1.78]}
        rotation={[-Math.PI / 2, 0, 0]}
        castShadow>
        <coneGeometry args={[0.66, 1.08, 18]} />
        <meshStandardMaterial color={accentHex} roughness={0.3} metalness={0.15} />
      </mesh>
      {/* Crisp White Trim Ring */}
      <mesh position={[0, 0, -1.16]}>
        <torusGeometry args={[0.72, 0.075, 10, 24]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} />
      </mesh>
      {/* Glowing Round Porthole Cockpit Windows (Both Sides) */}
      <mesh position={[0.71, 0.06, -0.35]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.32, 0.07, 10, 20]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.3} />
      </mesh>
      <mesh position={[0.7, 0.06, -0.35]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.29, 16]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#38bdf8"
          emissiveIntensity={0.45}
        />
      </mesh>
      <mesh position={[-0.71, 0.06, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
        <torusGeometry args={[0.32, 0.07, 10, 20]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} metalness={0.3} />
      </mesh>
      <mesh position={[-0.7, 0.06, -0.35]} rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[0.29, 16]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#38bdf8"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* 4 Swept Rocket Tail Fins (+Z) */}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation={[0, 0, (i * Math.PI) / 2]}>
          <mesh position={[0, 0.85, 1.05]} rotation={[0.35, 0, 0]} castShadow>
            <boxGeometry args={[0.14, 0.88, 0.92]} />
            <meshStandardMaterial color={accentHex} roughness={0.35} />
          </mesh>
        </group>
      ))}
      {/* Rocket Exhaust Nozzle */}
      <mesh position={[0, 0, 1.55]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.56, 0.45, 14]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.4} />
      </mesh>
      {/* Animated Glowing Thruster Flame (+Z) */}
      <group ref={flameRef} position={[0, 0, 2.02]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.38, 1.05, 12]} />
          <meshStandardMaterial
            color="#fb923c"
            emissive="#f97316"
            emissiveIntensity={0.9}
          />
        </mesh>
        <mesh position={[0, 0, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.22, 0.65, 10]} />
          <meshStandardMaterial
            color="#fef08a"
            emissive="#fde047"
            emissiveIntensity={1.1}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Friendly 3D Flying Saucer / UFO with rotating rim lights & clear dome. */
function ToyUfoMesh({
  colorHex,
  accentHex,
  ringRef,
}: {
  colorHex: string;
  accentHex: string;
  ringRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.15}>
      {/* Wide Chunky Dynamic-Color Saucer Hull */}
      <mesh scale={[1.45, 0.42, 1.45]} castShadow>
        <sphereGeometry args={[1.12, 24, 16]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.26}
          metalness={0.18}
        />
      </mesh>
      {/* Accent Collar Rim */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.58, 0.14, 10, 28]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
      {/* Underbelly Tractor Ring */}
      <mesh position={[0, -0.4, 0]}>
        <cylinderGeometry args={[0.55, 0.68, 0.18, 16]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#38bdf8"
          emissiveIntensity={0.65}
        />
      </mesh>
      {/* Clear Glass Cockpit Canopy Dome */}
      <mesh position={[0, 0.42, 0]}>
        <sphereGeometry args={[0.74, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial
          color="#e0f2fe"
          transparent
          opacity={0.62}
          roughness={0.12}
          metalness={0.15}
        />
      </mesh>
      {/* Cute Friendly Toy Alien Pilot Inside Dome */}
      <mesh position={[0, 0.56, 0]}>
        <sphereGeometry args={[0.3, 12, 12]} />
        <meshStandardMaterial color="#a3e635" roughness={0.45} />
      </mesh>
      <mesh position={[-0.1, 0.62, 0.25]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.1, 0.62, 0.25]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Rotating Rim Glow Lights */}
      <group ref={ringRef}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 1.48, 0.08, Math.sin(a) * 1.48]}>
              <sphereGeometry args={[0.12, 8, 8]} />
              <meshStandardMaterial
                color="#fef08a"
                emissive="#fde047"
                emissiveIntensity={0.9}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/** Spinning rover wheel resting cleanly at local y = 0. */
function RoverWheel({
  position,
  wheelRef,
}: {
  position: [number, number, number];
  wheelRef: (el: THREE.Group | null) => void;
}) {
  return (
    <group position={position} ref={wheelRef}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[ROVER_WHEEL_R, ROVER_WHEEL_R, 0.26, 14]} />
        <meshStandardMaterial color="#334155" roughness={0.75} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[ROVER_WHEEL_R * 0.55, ROVER_WHEEL_R * 0.55, 0.29, 10]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh>
        <boxGeometry args={[0.31, ROVER_WHEEL_R * 1.0, 0.08]} />
        <meshStandardMaterial color="#64748b" />
      </mesh>
    </group>
  );
}

/** Playful 6-Wheel 3D Space Rover (faces -Z, bottom of wheels at y = 0). */
function ToySpaceRoverMesh({
  colorHex,
  accentHex,
  dishRef,
  setWheelRef,
}: {
  colorHex: string;
  accentHex: string;
  dishRef: React.RefObject<THREE.Group | null>;
  setWheelRef: (index: number) => (el: THREE.Group | null) => void;
}) {
  return (
    <group>
      {/* Main Dynamic-Color Rover Hull */}
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.82, 0.82, 3.15]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.12}
        />
      </mesh>
      {/* Accent Side Stripe */}
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[1.86, 0.16, 3.05]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Raised Glass Explorer Cockpit (-Z Front) */}
      <mesh position={[0, 1.48, -0.68]} castShadow>
        <boxGeometry args={[1.46, 0.58, 1.28]} />
        <meshStandardMaterial color={colorHex} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.5, -1.34]}>
        <boxGeometry args={[1.24, 0.42, 0.05]} />
        <meshStandardMaterial
          color="#bae6fd"
          emissive="#38bdf8"
          emissiveIntensity={0.35}
          roughness={0.15}
        />
      </mesh>
      {/* Headlights (-Z Front) */}
      <mesh position={[-0.6, 0.92, -1.6]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.75}
        />
      </mesh>
      <mesh position={[0.6, 0.92, -1.6]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.75}
        />
      </mesh>
      {/* Rotating Satellite Dish on Rear Deck (+Z) */}
      <group ref={dishRef} position={[0, 1.32, 0.82]}>
        <mesh position={[0, 0.34, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.1, 0.68, 8]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.74, -0.08]} rotation={[0.85, 0, 0]} castShadow>
          <coneGeometry args={[0.52, 0.24, 16]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.84, -0.22]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial
            color={accentHex}
            emissive={colorHex}
            emissiveIntensity={0.4}
          />
        </mesh>
      </group>
      {/* 6 Spinning Lunar Wheels resting at y = 0 */}
      <RoverWheel position={[-0.98, ROVER_WHEEL_R, -1.12]} wheelRef={setWheelRef(0)} />
      <RoverWheel position={[0.98, ROVER_WHEEL_R, -1.12]} wheelRef={setWheelRef(1)} />
      <RoverWheel position={[-0.98, ROVER_WHEEL_R, 0]} wheelRef={setWheelRef(2)} />
      <RoverWheel position={[0.98, ROVER_WHEEL_R, 0]} wheelRef={setWheelRef(3)} />
      <RoverWheel position={[-0.98, ROVER_WHEEL_R, 1.12]} wheelRef={setWheelRef(4)} />
      <RoverWheel position={[0.98, ROVER_WHEEL_R, 1.12]} wheelRef={setWheelRef(5)} />
    </group>
  );
}

/**
 * Animated rocket / UFO / rover controller for Space & Rockets.
 */
export function SpaceRocketsSubject({
  subjectId,
  colorHex,
  accentHex,
  lightHex,
  direction,
  roundPhase,
  progressRef,
  revealMode,
  isCorrectFeedback,
  paused,
}: SceneSubjectProps) {
  const rootRef = useRef<THREE.Group>(null);
  const flameRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Group | null>(null);
  const dishRef = useRef<THREE.Group | null>(null);
  const wheelRefs = useRef<Array<THREE.Group | null>>([
    null,
    null,
    null,
    null,
    null,
    null,
  ]);
  const starTrailRef = useRef<THREE.InstancedMesh>(null);
  const lastXRef = useRef(0);
  const wheelAngleRef = useRef(0);

  const trailState = useRef(
    Array.from({length: 12}, (_, i) => ({
      age: i / 12,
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
      if (starTrailRef.current) starTrailRef.current.visible = false;
      return;
    }

    root.visible = true;

    // Secondary space gadget animations
    if (flameRef.current) {
      const flicker = 0.85 + Math.sin(t * 28) * 0.22;
      flameRef.current.scale.set(1, 1, flicker);
    }
    if (ringRef.current) {
      ringRef.current.rotation.y += dt * 3.5;
    }
    if (dishRef.current) {
      dishRef.current.rotation.y = Math.sin(t * 2.2) * 0.8;
    }

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 7));
      const baseY = subjectId === 'rover' ? MOON_FLOOR_Y : 2.15;
      const bounceY = isCorrectFeedback
        ? baseY + Math.abs(Math.sin(t * 7)) * 0.28
        : baseY + (subjectId === 'rover' ? 0 : Math.sin(t * 3) * 0.1);
      root.position.y = THREE.MathUtils.lerp(root.position.y, bounceY, Math.min(1, dt * 7));
      root.position.z = THREE.MathUtils.lerp(root.position.z, 0.2, Math.min(1, dt * 7));
      const showcaseYaw =
        subjectId === 'ufo'
          ? t * 0.5
          : direction === 1
            ? -Math.PI / 2 + 0.35
            : Math.PI / 2 - 0.35;
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, showcaseYaw, Math.min(1, dt * 6));
      root.rotation.x = 0;
      root.rotation.z = subjectId === 'ufo' ? Math.sin(t * 2.5) * 0.08 : 0;
      if (starTrailRef.current) starTrailRef.current.visible = false;
      return;
    }

    // OBSERVE phase
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 20.0;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    if (subjectId === 'rover') {
      const dx = Math.abs(x - lastXRef.current);
      lastXRef.current = x;
      wheelAngleRef.current += dx / ROVER_WHEEL_R;

      root.position.set(x, MOON_FLOOR_Y + Math.abs(Math.sin(t * 10)) * 0.03, 0.15);
      root.rotation.set(0, direction === 1 ? -Math.PI / 2 : Math.PI / 2, 0);

      for (let i = 0; i < 6; i++) {
        const w = wheelRefs.current[i];
        if (w) w.rotation.x = -wheelAngleRef.current;
      }
      if (starTrailRef.current) starTrailRef.current.visible = false;
    } else if (subjectId === 'ufo') {
      const y = 2.3 + Math.sin(p * Math.PI * 3) * 0.55;
      root.position.set(x, y, 0);
      root.rotation.set(0.18, t * 1.1, Math.sin(t * 3.2) * 0.12);
    } else {
      // Rocket zooms smoothly in a subtle upward curve across the starry sky
      const y = 1.65 + Math.sin(p * Math.PI) * 1.35;
      root.position.set(x, y, 0);
      root.rotation.set(
        0,
        direction === 1 ? -Math.PI / 2 : Math.PI / 2,
        Math.cos(p * Math.PI) * 0.14 * direction,
      );
    }

    // Glowing star-sparkle trail behind flying Rocket or UFO
    if (starTrailRef.current && subjectId !== 'rover') {
      starTrailRef.current.visible = true;
      const items = trailState.current;
      for (let i = 0; i < items.length; i++) {
        const pt = items[i];
        pt.age += dt * 1.8;
        if (pt.age >= 1) {
          pt.age = 0;
          pt.x = x - direction * (subjectId === 'rocket' ? 2.1 : 1.0);
          pt.y = root.position.y + ((i % 3) - 1) * 0.18;
          pt.z = root.position.z;
        } else {
          pt.x -= direction * dt * 1.8;
        }
        const s = Math.sin(pt.age * Math.PI) * 0.18;
        _dummy.position.set(pt.x, pt.y, pt.z);
        _dummy.rotation.set(t * 4 + i, t * 3, 0);
        _dummy.scale.setScalar(Math.max(0.001, s));
        _dummy.updateMatrix();
        starTrailRef.current.setMatrixAt(i, _dummy.matrix);
      }
      starTrailRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[-10 * direction, 2.0, 0]}>
        {subjectId === 'ufo' ? (
          <ToyUfoMesh
            colorHex={colorHex}
            accentHex={accentHex}
            ringRef={ringRef}
          />
        ) : subjectId === 'rover' ? (
          <ToySpaceRoverMesh
            colorHex={colorHex}
            accentHex={accentHex}
            dishRef={dishRef}
            setWheelRef={setWheelRef}
          />
        ) : (
          <ToyRocketMesh
            colorHex={colorHex}
            accentHex={accentHex}
            flameRef={flameRef}
          />
        )}
      </group>

      <instancedMesh ref={starTrailRef} args={[undefined, undefined, 12]}>
        <octahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={lightHex} fog={false} />
      </instancedMesh>
    </group>
  );
}

/** Registered Scene Theme #7: Space & Rockets. */
export const SPACE_ROCKETS_SCENE: SceneThemeDefinition = {
  id: 'space-rockets',
  name: 'Space & Rockets',
  subtitle: 'Starry Galaxy Cruise',
  skyColor: '#1f2456',
  fogColor: '#272b66',
  hemiSkyColor: '#c4b5fd',
  hemiGroundColor: '#818cf8',
  // Exclude purple & blue so rockets, UFOs, and rovers shine vividly against cosmic space
  excludedTargetColorIds: ['purple', 'blue'],
  subjects: [
    {
      id: 'rocket',
      label: 'Rocket Ship',
      questionPrompt: 'What color was the Rocket?',
    },
    {
      id: 'ufo',
      label: 'Flying Saucer',
      questionPrompt: 'What color was the Flying Saucer?',
    },
    {
      id: 'rover',
      label: 'Space Rover',
      questionPrompt: 'What color was the Space Rover?',
    },
  ],
  BackdropComponent: SpaceRocketsBackdrop,
  SubjectComponent: SpaceRocketsSubject,
};
