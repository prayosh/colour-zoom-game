import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {
  SceneBackdropProps,
  SceneSubjectProps,
  SceneThemeDefinition,
} from './types';

const BELT_TOP_Y = 0.62;

/** Procedural soft pastel ceramic tile texture for the cozy bakery backsplash. */
function createBakeryTileTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff9f0';
    ctx.fillRect(0, 0, 512, 512);
    const tileW = 64;
    const tileH = 64;
    for (let y = 0; y < 512; y += tileH) {
      for (let x = 0; x < 512; x += tileW) {
        const alt = ((x / tileW + y / tileH) % 2) === 0;
        ctx.fillStyle = alt ? '#fffaf3' : '#fef2e4';
        ctx.fillRect(x + 2, y + 2, tileW - 4, tileH - 4);
      }
    }
    ctx.strokeStyle = '#f3dfc8';
    ctx.lineWidth = 3;
    for (let y = 0; y <= 512; y += tileH) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (let x = 0; x <= 512; x += tileW) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 2.5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural moving pastry conveyor belt texture. */
function createBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#7c8ca3';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 12, 256);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 12, 256, 10);
    ctx.fillRect(0, 234, 256, 10);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Scene 6 Backdrop: Cozy warm 3D bakery counter with a moving pastry belt,
 * pastel ceramic tile wall, striped shop awning, shelves, and neutral shop props.
 */
export function BakeryTreatsBackdrop({paused}: SceneBackdropProps) {
  const tileTexture = useMemo(() => createBakeryTileTexture(), []);
  const beltTexture = useMemo(() => createBeltTexture(), []);

  useEffect(() => {
    return () => {
      tileTexture.dispose();
      beltTexture.dispose();
    };
  }, [tileTexture, beltTexture]);

  useFrame((_, delta) => {
    if (paused) return;
    beltTexture.offset.x -= Math.min(delta, 0.1) * 0.45;
  });

  const awningStripes = useMemo(
    () => Array.from({length: 15}, (_, i) => -7 + i * 1.0),
    [],
  );

  return (
    <group>
      {/* Rapier Fixed Counter Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[30, 0.5, 10]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Cozy Bakery Tiled Floor */}
      <mesh position={[0, -0.8, 0]} receiveShadow>
        <boxGeometry args={[46, 0.2, 34]} />
        <meshStandardMaterial color="#f5e6d3" roughness={0.85} />
      </mesh>

      {/* Warm Tiled Back Wall */}
      <mesh position={[0, 4.4, -4.6]} receiveShadow>
        <boxGeometry args={[38, 12, 0.4]} />
        <meshStandardMaterial map={tileTexture} roughness={0.82} />
      </mesh>

      {/* Cheerful Striped Bakery Shop Awning (Neutral Cream & Soft Peach) */}
      <group position={[0, 6.2, -3.5]} rotation={[0.25, 0, 0]}>
        {awningStripes.map((ax, idx) => (
          <mesh key={idx} position={[ax, 0, 0]} castShadow>
            <boxGeometry args={[1.0, 0.28, 2.2]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#ffffff' : '#fcd5b5'}
              roughness={0.6}
            />
          </mesh>
        ))}
      </group>

      {/* Wooden Bakery Display Shelves & Cozy Neutral Jars / Loaves */}
      <group position={[0, 3.6, -4.0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[11.5, 0.2, 0.95]} />
          <meshStandardMaterial color="#d4a373" roughness={0.75} />
        </mesh>
        {/* Ceramic Cookie Jars */}
        {[-3.4, -2.1, 2.2, 3.5].map((jx, i) => (
          <group key={i} position={[jx, 0.1, 0]}>
            <mesh position={[0, 0.42, 0]} castShadow>
              <cylinderGeometry args={[0.32, 0.36, 0.84, 14]} />
              <meshStandardMaterial
                color={i % 2 === 0 ? '#ffffff' : '#fef3c7'}
                roughness={0.35}
              />
            </mesh>
            <mesh position={[0, 0.88, 0]} castShadow>
              <sphereGeometry args={[0.26, 12, 10]} />
              <meshStandardMaterial color="#e2c29b" roughness={0.5} />
            </mesh>
          </group>
        ))}
        {/* Cute Warm Bakery Loaf & Rolling Pin on Center Shelf */}
        <mesh
          position={[0, 0.34, 0]}
          scale={[1.45, 0.72, 0.85]}
          castShadow>
          <sphereGeometry args={[0.45, 14, 12]} />
          <meshStandardMaterial color="#d99a5b" roughness={0.78} />
        </mesh>
      </group>

      {/* Main Bakery Counter Base */}
      <mesh position={[0, -0.1, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[36, 1.18, 4.4]} />
        <meshStandardMaterial color="#f6e7d8" roughness={0.75} />
      </mesh>
      {/* Warm Butcher-Block Countertop Trim */}
      <mesh position={[0, 0.5, 0.2]} receiveShadow>
        <boxGeometry args={[36, 0.14, 4.55]} />
        <meshStandardMaterial color="#deb887" roughness={0.68} />
      </mesh>

      {/* Sleek Moving Pastry Conveyor Belt Track (Top Surface at BELT_TOP_Y = 0.62) */}
      <mesh position={[0, 0.58, 0.15]} receiveShadow>
        <boxGeometry args={[36, 0.08, 2.25]} />
        <meshStandardMaterial map={beltTexture} roughness={0.62} />
      </mesh>
      {/* Chrome Conveyor Side Guard Rails */}
      <mesh position={[0, 0.68, -1.04]} castShadow>
        <boxGeometry args={[36, 0.14, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.68, 1.34]} castShadow>
        <boxGeometry args={[36, 0.14, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.28} metalness={0.45} />
      </mesh>
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Bakery Treats (Rest Cleanly at Local y = 0)
// ============================================================================

/** Crisp White Ceramic Serving Plate resting at y = 0. */
function ServingPlate() {
  return (
    <group>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.38, 1.12, 0.12, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.28, 0.045, 8, 28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Playful 3D Toy Cupcake with tall swirled dynamic-color frosting (bottom at y = 0). */
function ToyCupcakeMesh({
  colorHex,
  accentHex,
  lightHex,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
}) {
  return (
    <group scale={1.12}>
      <ServingPlate />
      {/* Pleated Cream Cupcake Liner Wrapper */}
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 0.66, 1.06, 16]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.7} />
      </mesh>
      {/* Subtle Liner Rim */}
      <mesh position={[0, 1.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.92, 0.06, 8, 22]} />
        <meshStandardMaterial color="#fde68a" roughness={0.65} />
      </mesh>
      {/* Tiered Swirled Dynamic-Color Frosting Tower (Prominent Focal Color!) */}
      <mesh position={[0, 1.48, 0]} scale={[1.05, 0.72, 1.05]} castShadow>
        <sphereGeometry args={[1.02, 20, 16]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.26}
          metalness={0.04}
        />
      </mesh>
      <mesh position={[0, 1.98, 0]} scale={[1.0, 0.78, 1.0]} castShadow>
        <sphereGeometry args={[0.78, 18, 14]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.26}
          metalness={0.04}
        />
      </mesh>
      <mesh position={[0, 2.42, 0]} castShadow>
        <coneGeometry args={[0.48, 0.62, 16]} />
        <meshStandardMaterial color={colorHex} roughness={0.28} />
      </mesh>
      {/* Bright Sugar Pearl Topper */}
      <mesh position={[0, 2.74, 0]} castShadow>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color={lightHex} roughness={0.2} />
      </mesh>
      {/* Cute Frosting Sprinkles */}
      {[
        [0.65, 1.65, 0.6],
        [-0.62, 1.72, 0.58],
        [0.2, 2.08, 0.68],
        [-0.35, 2.12, -0.58],
        [0.58, 1.75, -0.52],
      ].map(([sx, sy, sz], i) => (
        <mesh key={i} position={[sx, sy, sz]} rotation={[0.5, i, 0.7]}>
          <capsuleGeometry args={[0.045, 0.14, 4, 6]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#ffffff' : accentHex}
            roughness={0.3}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Playful 3D Ice-Cream Cone in a white holder with big dynamic-color scoops (y = 0). */
function ToyIceCreamMesh({
  colorHex,
  accentHex,
  lightHex,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
}) {
  return (
    <group scale={1.08}>
      {/* Crisp White Cone Holder Stand resting at y = 0 */}
      <mesh position={[0, 0.08, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.92, 1.05, 0.16, 20]} />
        <meshStandardMaterial color="#ffffff" roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.42, 0]} castShadow>
        <cylinderGeometry args={[0.58, 0.45, 0.58, 16]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.3} />
      </mesh>
      {/* Golden Crisp Waffle Cone */}
      <mesh position={[0, 0.96, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[0.74, 1.48, 16]} />
        <meshStandardMaterial color="#e0a96d" roughness={0.78} />
      </mesh>
      {/* Big Luscious Lower Dynamic-Color Scoop */}
      <mesh position={[0, 1.9, 0]} castShadow>
        <sphereGeometry args={[0.88, 20, 16]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.3}
          metalness={0.04}
        />
      </mesh>
      {/* Melty Scoop Rim Balls */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.72, 1.56, Math.sin(a) * 0.72]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshStandardMaterial color={colorHex} roughness={0.3} />
          </mesh>
        );
      })}
      {/* Generous Upper Dynamic-Color Scoop */}
      <mesh position={[0, 2.75, 0]} castShadow>
        <sphereGeometry args={[0.68, 18, 14]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.28}
          metalness={0.04}
        />
      </mesh>
      {/* Cute Syrup Swirl Cap & Wafer Stick */}
      <mesh position={[0, 3.24, 0]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.42, 14, 10]} />
        <meshStandardMaterial color={accentHex} roughness={0.22} />
      </mesh>
      <mesh
        position={[0.48, 3.05, 0]}
        rotation={[0, 0, -0.45]}
        castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.92, 10]} />
        <meshStandardMaterial color={lightHex} roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Playful 3D Glazed Donut displayed proudly upright on a stand (bottom at y = 0). */
function ToyDonutMesh({
  colorHex,
  accentHex,
  lightHex,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
}) {
  return (
    <group scale={1.15}>
      <ServingPlate />
      {/* Upright Tilted Chunky Donut so kids clearly see the full colorful glaze! */}
      <group position={[0, 1.24, 0]} rotation={[-0.22, 0, 0]}>
        {/* Warm Golden Baked Donut Dough Base */}
        <mesh castShadow receiveShadow>
          <torusGeometry args={[0.82, 0.44, 16, 28]} />
          <meshStandardMaterial color="#e8b272" roughness={0.72} />
        </mesh>
        {/* Thick Glossy Dynamic-Color Glaze Front Layer */}
        <mesh position={[0, 0, 0.1]} castShadow>
          <torusGeometry args={[0.82, 0.41, 16, 28]} />
          <meshStandardMaterial
            color={colorHex}
            roughness={0.22}
            metalness={0.06}
          />
        </mesh>
        {/* Glossy Dynamic-Color Glaze Back Accent so sides stay vivid from any angle */}
        <mesh position={[0, 0, -0.04]}>
          <torusGeometry args={[0.82, 0.36, 14, 24]} />
          <meshStandardMaterial color={colorHex} roughness={0.26} />
        </mesh>
        {/* Playful Drizzle & Sprinkles */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.48]}
              rotation={[0, 0, a + 0.5]}>
              <capsuleGeometry args={[0.045, 0.18, 4, 6]} />
              <meshStandardMaterial
                color={i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? lightHex : accentHex}
                roughness={0.28}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Animated sweet treat controller gliding smoothly across the bakery pastry belt.
 */
export function BakeryTreatsSubject({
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
  const spinRef = useRef<THREE.Group>(null);

  useFrame(({clock}, delta) => {
    const root = rootRef.current;
    if (!root || paused) return;

    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (roundPhase === 'QUESTION' && !revealMode) {
      root.visible = false;
      return;
    }

    root.visible = true;

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 8));
      const bounceY = isCorrectFeedback
        ? BELT_TOP_Y + Math.abs(Math.sin(t * 7.2)) * 0.28
        : BELT_TOP_Y;
      root.position.y = THREE.MathUtils.lerp(root.position.y, bounceY, Math.min(1, dt * 8));
      root.position.z = 0.15;
      if (spinRef.current) {
        spinRef.current.rotation.y = Math.sin(t * 1.4) * 0.35;
      }
      return;
    }

    // OBSERVE phase: smooth glide across the bakery conveyor belt
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 19.5;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    root.position.set(x, BELT_TOP_Y, 0.15);
    if (spinRef.current) {
      // Gentle showcase turn so treats look deliciously 3D while keeping Donut glaze facing viewer
      spinRef.current.rotation.y =
        subjectId === 'donut' ? Math.sin(t * 1.6) * 0.25 : t * 0.9;
    }
  });

  return (
    <group ref={rootRef} position={[-9.5 * direction, BELT_TOP_Y, 0.15]}>
      <group ref={spinRef}>
        {subjectId === 'ice-cream' ? (
          <ToyIceCreamMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        ) : subjectId === 'donut' ? (
          <ToyDonutMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        ) : (
          <ToyCupcakeMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        )}
      </group>
    </group>
  );
}

/** Registered Scene Theme #6: Bakery & Sweet Treats. */
export const BAKERY_TREATS_SCENE: SceneThemeDefinition = {
  id: 'bakery-treats',
  name: 'Bakery & Treats',
  subtitle: 'Cozy Pastry Belt',
  skyColor: '#fff1dc',
  fogColor: '#ffecd1',
  hemiSkyColor: '#fff7ed',
  hemiGroundColor: '#e7d3be',
  // Exclude brown & yellow so vivid treat frostings/scoops pop strongly against cream tiles & waffle cones
  excludedTargetColorIds: ['brown', 'yellow'],
  subjects: [
    {
      id: 'cupcake',
      label: 'Cupcake',
      questionPrompt: 'What color was the Cupcake?',
    },
    {
      id: 'ice-cream',
      label: 'Ice Cream',
      questionPrompt: 'What color was the Ice Cream?',
    },
    {
      id: 'donut',
      label: 'Donut',
      questionPrompt: 'What color was the Donut?',
    },
  ],
  BackdropComponent: BakeryTreatsBackdrop,
  SubjectComponent: BakeryTreatsSubject,
};
