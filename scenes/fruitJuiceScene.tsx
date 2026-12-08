import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {
  SceneBackdropProps,
  SceneSubjectProps,
  SceneThemeDefinition,
} from './types';

const COUNTER_BELT_Y = 0.62;

/** Procedural warm bamboo/wood slat texture for the sunny juice bar backdrop. */
function createWoodWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f8e6cb';
    ctx.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 42) {
      ctx.fillStyle = (x / 42) % 2 === 0 ? '#faebd4' : '#f2d9b6';
      ctx.fillRect(x, 0, 40, 512);
      ctx.fillStyle = '#e5c49a';
      ctx.fillRect(x + 40, 0, 2, 512);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural smooth market serving belt texture. */
function createServingBeltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#cbd5e1';
    for (let x = 0; x < 256; x += 32) {
      ctx.fillRect(x, 0, 10, 256);
    }
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 10, 256, 8);
    ctx.fillRect(0, 238, 256, 8);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Scene 9 Backdrop: Bright 3D sunny fruit-market / juice-bar stall with wooden
 * shelves, neutral woven fruit crates, striped awning, and smooth serving belt.
 */
export function FruitJuiceBackdrop({paused}: SceneBackdropProps) {
  const wallTexture = useMemo(() => createWoodWallTexture(), []);
  const beltTexture = useMemo(() => createServingBeltTexture(), []);

  useEffect(() => {
    return () => {
      wallTexture.dispose();
      beltTexture.dispose();
    };
  }, [wallTexture, beltTexture]);

  useFrame((_, delta) => {
    if (paused) return;
    beltTexture.offset.x -= Math.min(delta, 0.1) * 0.42;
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

      {/* Sunny Market Courtyard Floor */}
      <mesh position={[0, -0.82, 0]} receiveShadow>
        <boxGeometry args={[48, 0.2, 34]} />
        <meshStandardMaterial color="#f5ebd6" roughness={0.85} />
      </mesh>

      {/* Light Wooden Juice-Stall Back Panel */}
      <mesh position={[0, 3.6, -4.5]} receiveShadow>
        <boxGeometry args={[36, 9.2, 0.35]} />
        <meshStandardMaterial map={wallTexture} roughness={0.8} />
      </mesh>

      {/* Wooden Stall Corner Support Posts */}
      <mesh position={[-5.4, 3.4, -3.5]} castShadow>
        <boxGeometry args={[0.36, 7.6, 0.36]} />
        <meshStandardMaterial color="#c99763" roughness={0.78} />
      </mesh>
      <mesh position={[5.4, 3.4, -3.5]} castShadow>
        <boxGeometry args={[0.36, 7.6, 0.36]} />
        <meshStandardMaterial color="#c99763" roughness={0.78} />
      </mesh>

      {/* Cheerful Striped Market Stall Awning (Crisp White & Pale Mint-Cream) */}
      <group position={[0, 6.2, -3.3]} rotation={[0.26, 0, 0]}>
        {awningStripes.map((ax, idx) => (
          <mesh key={idx} position={[ax, 0, 0]} castShadow>
            <boxGeometry args={[1.0, 0.26, 2.4]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#ffffff' : '#d8f3dc'}
              roughness={0.6}
            />
          </mesh>
        ))}
      </group>

      {/* Wooden Market Display Shelves with Neutral Pitchers & Woven Baskets */}
      <group position={[0, 3.5, -3.9]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[10.5, 0.2, 0.9]} />
          <meshStandardMaterial color="#d4a373" roughness={0.76} />
        </mesh>
        {/* Woven Market Baskets */}
        {[-3.2, 3.2].map((bx, idx) => (
          <mesh key={idx} position={[bx, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.62, 0.48, 0.64, 14]} />
            <meshStandardMaterial color="#d9b382" roughness={0.85} />
          </mesh>
        ))}
        {/* Clear Glass Juice Pitchers & Cups */}
        {[-1.2, 1.2].map((px, idx) => (
          <group key={idx} position={[px, 0.1, 0]}>
            <mesh position={[0, 0.48, 0]} castShadow>
              <cylinderGeometry args={[0.26, 0.34, 0.88, 14]} />
              <meshStandardMaterial
                color="#f0f9ff"
                transparent
                opacity={0.8}
                roughness={0.18}
              />
            </mesh>
            <mesh position={[0, 0.94, 0]}>
              <cylinderGeometry args={[0.3, 0.26, 0.1, 14]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Market Stall Wooden Counter Base */}
      <mesh position={[0, -0.1, 0.2]} castShadow receiveShadow>
        <boxGeometry args={[36, 1.18, 4.4]} />
        <meshStandardMaterial color="#e6c79c" roughness={0.78} />
      </mesh>
      <mesh position={[0, 0.5, 0.2]} receiveShadow>
        <boxGeometry args={[36, 0.14, 4.6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} />
      </mesh>

      {/* Smooth Serving Belt Track (Top at COUNTER_BELT_Y = 0.62) */}
      <mesh position={[0, 0.58, 0.15]} receiveShadow>
        <boxGeometry args={[36, 0.08, 2.3]} />
        <meshStandardMaterial map={beltTexture} roughness={0.5} />
      </mesh>
      {/* Wooden Serving Belt Trim Rails */}
      <mesh position={[0, 0.67, -1.06]} castShadow>
        <boxGeometry args={[36, 0.12, 0.14]} />
        <meshStandardMaterial color="#d4a373" roughness={0.65} />
      </mesh>
      <mesh position={[0, 0.67, 1.36]} castShadow>
        <boxGeometry args={[36, 0.12, 0.14]} />
        <meshStandardMaterial color="#d4a373" roughness={0.65} />
      </mesh>
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Fruit & Juice Items (Rest Cleanly at Local y = 0)
// ============================================================================

/** Oversized Glossy 3D Fruit Bowl painted vividly in dynamic color (bottom at y = 0). */
function ToyFruitBowlMesh({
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
      {/* White Coaster Tray */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.42, 1.25, 0.12, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.28} />
      </mesh>
      {/* Deep Rounded Dynamic-Color Ceramic Bowl */}
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.32, 0.84, 1.18, 24]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.24}
          metalness={0.06}
        />
      </mesh>
      {/* Accent Bowl Rim */}
      <mesh position={[0, 1.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.32, 0.1, 10, 28]} />
        <meshStandardMaterial color={accentHex} roughness={0.3} />
      </mesh>
      {/* Decorative Side Band */}
      <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.1, 0.08, 10, 26]} />
        <meshStandardMaterial color={lightHex} roughness={0.32} />
      </mesh>
      {/* Playful Piled Glossy Fruits Inside Bowl */}
      {[
        [-0.45, 1.48, 0.3],
        [0.45, 1.46, 0.25],
        [0, 1.54, -0.32],
        [0, 1.88, 0.08],
      ].map(([fx, fy, fz], i) => (
        <mesh key={i} position={[fx, fy, fz]} castShadow>
          <sphereGeometry args={[0.42, 14, 12]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? colorHex : lightHex}
            roughness={0.25}
          />
        </mesh>
      ))}
      {/* Fresh Mint Leaf Garnish on Top */}
      <mesh position={[0.25, 2.26, 0.08]} rotation={[0.3, 0, -0.5]} scale={[1.2, 0.2, 0.65]}>
        <sphereGeometry args={[0.24, 10, 8]} />
        <meshStandardMaterial color="#22c55e" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Tall 3D Smoothie Cup with whipped dome & bendy straw (bottom at y = 0). */
function ToySmoothieCupMesh({
  colorHex,
  accentHex,
  lightHex,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
}) {
  return (
    <group scale={1.06}>
      {/* White Coaster Base */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.05, 1.05, 0.12, 22]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      {/* Tall Vibrant Dynamic-Color Smoothie Cup Body */}
      <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.96, 0.68, 2.22, 24]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.22}
          metalness={0.05}
        />
      </mesh>
      {/* Cheerful Cup Band Collar */}
      <mesh position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.85, 0.8, 0.34, 24]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
      {/* Crisp White Lid Rim */}
      <mesh position={[0, 2.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.98, 0.09, 10, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} />
      </mesh>
      {/* Clear/Cream Smoothie Dome Top */}
      <mesh position={[0, 2.36, 0]} castShadow>
        <sphereGeometry
          args={[0.94, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5]}
        />
        <meshStandardMaterial color={lightHex} roughness={0.22} />
      </mesh>
      {/* Playful Bendy Straw Sticking Out of Top */}
      <mesh position={[0.14, 3.15, 0]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 1.35, 12]} />
        <meshStandardMaterial color="#ffffff" roughness={0.3} />
      </mesh>
      <mesh
        position={[0.42, 3.84, 0]}
        rotation={[0, 0, -0.78]}
        castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.72, 12]} />
        <meshStandardMaterial color={accentHex} roughness={0.3} />
      </mesh>
    </group>
  );
}

/** Playful Oversized Glossy 3D Toy Fruit Piece on a white plate (bottom at y = 0). */
function ToyFruitPieceMesh({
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
      {/* Crisp White Serving Plate */}
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.38, 1.16, 0.12, 24]} />
        <meshStandardMaterial color="#ffffff" roughness={0.25} />
      </mesh>
      {/* Plump Oversized Dynamic-Color Fruit Body */}
      <mesh
        position={[-0.22, 1.18, 0]}
        scale={[1.0, 1.06, 1.05]}
        castShadow
        receiveShadow>
        <sphereGeometry args={[0.98, 22, 18]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.2}
          metalness={0.08}
        />
      </mesh>
      <mesh
        position={[0.22, 1.18, 0]}
        scale={[1.0, 1.06, 1.05]}
        castShadow
        receiveShadow>
        <sphereGeometry args={[0.98, 22, 18]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.2}
          metalness={0.08}
        />
      </mesh>
      {/* Cute Glossy Highlight Dot */}
      <mesh position={[-0.58, 1.66, 0.82]} scale={[0.9, 1.25, 0.5]}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshBasicMaterial color={lightHex} transparent opacity={0.65} />
      </mesh>
      {/* Wooden Fruit Stem */}
      <mesh position={[0, 2.28, 0]} rotation={[0, 0, -0.18]} castShadow>
        <cylinderGeometry args={[0.09, 0.12, 0.62, 10]} />
        <meshStandardMaterial color="#8c5a32" roughness={0.78} />
      </mesh>
      {/* Bright Perky Leaf */}
      <mesh
        position={[0.45, 2.38, 0.08]}
        rotation={[0.2, 0, -0.45]}
        scale={[1.35, 0.22, 0.72]}
        castShadow>
        <sphereGeometry args={[0.38, 12, 10]} />
        <meshStandardMaterial color="#22c55e" roughness={0.48} />
      </mesh>
      {/* Subtle Accent Ring Dimple at Base */}
      <mesh position={[0, 0.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.85, 0.06, 8, 20]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
    </group>
  );
}

/**
 * Animated fruit & juice item controller gliding cleanly along the stall counter.
 */
export function FruitJuiceSubject({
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
        ? COUNTER_BELT_Y + Math.abs(Math.sin(t * 7.2)) * 0.28
        : COUNTER_BELT_Y;
      root.position.y = THREE.MathUtils.lerp(root.position.y, bounceY, Math.min(1, dt * 8));
      root.position.z = 0.15;
      if (spinRef.current) {
        spinRef.current.rotation.y = Math.sin(t * 1.4) * 0.4;
      }
      return;
    }

    // OBSERVE phase: smooth glide across the sunny juice-bar counter belt
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 19.5;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    root.position.set(x, COUNTER_BELT_Y, 0.15);
    if (spinRef.current) {
      spinRef.current.rotation.y = t * 0.95;
    }
  });

  return (
    <group ref={rootRef} position={[-9.5 * direction, COUNTER_BELT_Y, 0.15]}>
      <group ref={spinRef}>
        {subjectId === 'smoothie-cup' ? (
          <ToySmoothieCupMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        ) : subjectId === 'fruit-piece' ? (
          <ToyFruitPieceMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        ) : (
          <ToyFruitBowlMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        )}
      </group>
    </group>
  );
}

/** Registered Scene Theme #9: Fruit & Juice Stall. */
export const FRUIT_JUICE_SCENE: SceneThemeDefinition = {
  id: 'fruit-juice',
  name: 'Fruit & Juice Stall',
  subtitle: 'Sunny Juice Counter',
  skyColor: '#e0f7fa',
  fogColor: '#e6f9fc',
  hemiSkyColor: '#fffbeb',
  hemiGroundColor: '#e6c79c',
  // Exclude brown & yellow so vivid smoothie cups, bowls, and fruits pop crisply against warm wood & cream
  excludedTargetColorIds: ['brown', 'yellow'],
  subjects: [
    {
      id: 'fruit-bowl',
      label: 'Fruit Bowl',
      questionPrompt: 'What color was the Fruit Bowl?',
    },
    {
      id: 'smoothie-cup',
      label: 'Smoothie Cup',
      questionPrompt: 'What color was the Smoothie?',
    },
    {
      id: 'fruit-piece',
      label: 'Fruit',
      questionPrompt: 'What color was the Fruit?',
    },
  ],
  BackdropComponent: FruitJuiceBackdrop,
  SubjectComponent: FruitJuiceSubject,
};
