import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {
  SceneBackdropProps,
  SceneSubjectProps,
  SceneThemeDefinition,
} from './types';

interface SkyCloudSpec {
  id: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
}

/**
 * Scene 4 Backdrop: Cheerful daytime sky world filled with multi-layered
 * drifting fluffy 3D clouds, warm glowing toy sun, and soft cloud deck below.
 */
export function SkyBalloonsBackdrop({paused}: SceneBackdropProps) {
  const cloudRefs = useRef<Array<THREE.Group | null>>([]);
  const sunRef = useRef<THREE.Group>(null);

  const clouds = useMemo<SkyCloudSpec[]>(
    () => [
      {id: 0, x: -9.5, y: 5.2, z: -9.5, scale: 1.55, speed: 0.42},
      {id: 1, x: 1.2, y: 6.4, z: -12.5, scale: 1.85, speed: 0.34},
      {id: 2, x: 9.8, y: 4.9, z: -10.0, scale: 1.45, speed: 0.48},
      {id: 3, x: -5.2, y: 1.2, z: -8.0, scale: 1.4, speed: 0.38},
      {id: 4, x: 5.8, y: 1.8, z: -8.8, scale: 1.5, speed: 0.36},
      {id: 5, x: -11.0, y: -1.4, z: -5.5, scale: 1.9, speed: 0.55},
      {id: 6, x: 0.5, y: -1.8, z: -6.2, scale: 2.1, speed: 0.45},
      {id: 7, x: 10.5, y: -1.3, z: -5.8, scale: 1.85, speed: 0.5},
      {id: 8, x: -4.8, y: -2.2, z: 1.5, scale: 1.45, speed: 0.62},
      {id: 9, x: 5.2, y: -2.1, z: 1.8, scale: 1.5, speed: 0.58},
    ],
    [],
  );

  useFrame(({clock}, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    for (let i = 0; i < clouds.length; i++) {
      const grp = cloudRefs.current[i];
      if (!grp) continue;
      grp.position.x += clouds[i].speed * dt;
      if (grp.position.x > 16.5) grp.position.x = -16.5;
      grp.position.y = clouds[i].y + Math.sin(t * 0.75 + i * 1.3) * 0.18;
    }

    if (sunRef.current) {
      sunRef.current.rotation.z = t * 0.18;
    }
  });

  return (
    <group>
      {/* Safety Fixed Collider Below Cloud Deck */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[50, 0.5, 50]} position={[0, -18, 0]} />
      </RigidBody>

      {/* Cheerful Glowing Toy Sun */}
      <group ref={sunRef} position={[-4.6, 8.4, -18]}>
        <mesh>
          <sphereGeometry args={[1.65, 20, 20]} />
          <meshBasicMaterial color="#fde047" fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[2.35, 20, 20]} />
          <meshBasicMaterial
            color="#fef9c3"
            transparent
            opacity={0.35}
            fog={false}
          />
        </mesh>
      </group>

      {/* Fluffy 3D Clouds Floating Across Multiple Depths */}
      {clouds.map((c, idx) => (
        <group
          key={c.id}
          ref={(el) => {
            cloudRefs.current[idx] = el;
          }}
          position={[c.x, c.y, c.z]}
          scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.05, 14, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.92} />
          </mesh>
          <mesh position={[-1.0, -0.18, 0.12]}>
            <sphereGeometry args={[0.8, 12, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.94} />
          </mesh>
          <mesh position={[1.02, -0.14, -0.06]}>
            <sphereGeometry args={[0.84, 12, 10]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.94} />
          </mesh>
          <mesh position={[0.24, 0.46, 0.14]}>
            <sphereGeometry args={[0.74, 12, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.92} />
          </mesh>
          <mesh position={[-0.4, 0.34, -0.12]}>
            <sphereGeometry args={[0.64, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.92} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Sky Objects (Hot-Air Balloon, Party Balloon, Kite)
// ============================================================================

/** Iconic 3D Toy Hot-Air Balloon with dynamic color envelope & wicker basket. */
function ToyHotAirBalloonMesh({
  colorHex,
  accentHex,
  lightHex,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
}) {
  return (
    <group scale={0.95}>
      {/* Big Rounded Envelope Bulb */}
      <mesh position={[0, 1.35, 0]} scale={[1.05, 1.15, 1.05]} castShadow>
        <sphereGeometry args={[1.38, 22, 18]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.34}
          metalness={0.05}
        />
      </mesh>
      {/* Tapered Lower Envelope Cone */}
      <mesh position={[0, 0.25, 0]} rotation={[Math.PI, 0, 0]} castShadow>
        <coneGeometry args={[1.18, 1.25, 20]} />
        <meshStandardMaterial color={colorHex} roughness={0.34} />
      </mesh>
      {/* Cheerful Center Belly Stripe */}
      <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.44, 0.14, 10, 28]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Upper Highlight Ring */}
      <mesh position={[0, 2.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.16, 0.1, 10, 24]} />
        <meshStandardMaterial color={lightHex} roughness={0.38} />
      </mesh>
      {/* Warm Glowing Burner Core */}
      <mesh position={[0, -0.34, 0]}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#f59e0b"
          emissiveIntensity={0.7}
        />
      </mesh>
      {/* 4 Suspension Ropes */}
      {[
        [-0.36, -0.36],
        [0.36, -0.36],
        [-0.36, 0.36],
        [0.36, 0.36],
      ].map(([rx, rz], i) => (
        <mesh key={i} position={[rx, -0.68, rz]}>
          <cylinderGeometry args={[0.025, 0.025, 0.78, 6]} />
          <meshStandardMaterial color="#d6c29f" roughness={0.85} />
        </mesh>
      ))}
      {/* Woven Toy Wicker Basket */}
      <mesh position={[0, -1.2, 0]} castShadow>
        <boxGeometry args={[0.92, 0.68, 0.92]} />
        <meshStandardMaterial color="#c2844c" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.86, 0]}>
        <boxGeometry args={[1.0, 0.12, 1.0]} />
        <meshStandardMaterial color="#9a6234" roughness={0.85} />
      </mesh>
    </group>
  );
}

/** Oversized Glossy 3D Party Balloon with knotted neck & waving ribbon string. */
function ToyPartyBalloonMesh({
  colorHex,
  accentHex,
  tailRef,
}: {
  colorHex: string;
  accentHex: string;
  tailRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.15}>
      {/* Plump Glossy Balloon Body */}
      <mesh position={[0, 1.05, 0]} scale={[1.0, 1.24, 1.0]} castShadow>
        <sphereGeometry args={[1.18, 22, 18]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.2}
          metalness={0.08}
        />
      </mesh>
      {/* Glossy White Toy Specular Highlight Dot */}
      <mesh position={[-0.48, 1.65, 0.88]} rotation={[0.3, -0.4, 0.35]}>
        <sphereGeometry args={[0.2, 10, 10]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.5} />
      </mesh>
      {/* Balloon Tie Knot */}
      <mesh position={[0, -0.42, 0]}>
        <coneGeometry args={[0.2, 0.28, 10]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
      {/* Waving White Ribbon Tail */}
      <group ref={tailRef} position={[0, -0.52, 0]}>
        {[0, 1, 2, 3, 4, 5].map((idx) => (
          <mesh
            key={idx}
            position={[Math.sin(idx * 1.15) * 0.14, -idx * 0.28 - 0.12, 0]}
            rotation={[0, 0, Math.cos(idx * 1.15) * 0.38]}>
            <cylinderGeometry args={[0.032, 0.032, 0.34, 6]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** Cheerful Diamond 3D Toy Kite with fluttering ribbon tail & bows. */
function ToyKiteMesh({
  colorHex,
  accentHex,
  lightHex,
  tailRef,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
  tailRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.15} rotation={[0, 0, -0.18]}>
      {/* Main Diamond Kite Sail (Prominent Dynamic Color) */}
      <mesh position={[0, 0.65, 0]} scale={[1.18, 1.48, 0.12]} castShadow>
        <octahedronGeometry args={[1.18, 0]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.05}
        />
      </mesh>
      {/* Contrasting Accent Diamond Inner Patch */}
      <mesh position={[0, 0.65, 0.08]} scale={[0.55, 0.72, 0.08]}>
        <octahedronGeometry args={[1.0, 0]} />
        <meshStandardMaterial color={lightHex} roughness={0.38} />
      </mesh>
      {/* Crossed Wooden Kite Spars */}
      <mesh position={[0, 0.65, 0.12]}>
        <boxGeometry args={[0.1, 3.3, 0.08]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.85, 0.12]}>
        <boxGeometry args={[2.55, 0.1, 0.08]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      {/* Fluttering Kite Tail with Dynamic-Color Bows */}
      <group ref={tailRef} position={[0, -1.05, 0]}>
        {[0, 1, 2, 3].map((idx) => (
          <group
            key={idx}
            position={[Math.sin(idx * 1.2) * 0.24, -idx * 0.45 - 0.15, 0]}>
            <mesh>
              <cylinderGeometry args={[0.03, 0.03, 0.48, 6]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
            {/* Cute Ribbon Bow */}
            <mesh position={[-0.18, 0, 0]} rotation={[0, 0, 0.4]}>
              <coneGeometry args={[0.14, 0.34, 6]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? colorHex : accentHex}
                roughness={0.38}
              />
            </mesh>
            <mesh position={[0.18, 0, 0]} rotation={[0, 0, -0.4]}>
              <coneGeometry args={[0.14, 0.34, 6]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? colorHex : accentHex}
                roughness={0.38}
              />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Animated drifting/rising controller for Sky Balloons & Kites.
 */
export function SkyBalloonsSubject({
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
  const tailRef = useRef<THREE.Group | null>(null);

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

    if (tailRef.current) {
      tailRef.current.rotation.z = Math.sin(t * 5.2) * 0.24;
    }

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 7));
      const hoverY = isCorrectFeedback
        ? 1.9 + Math.abs(Math.sin(t * 6.5)) * 0.32
        : 1.85 + Math.sin(t * 3) * 0.12;
      root.position.y = THREE.MathUtils.lerp(root.position.y, hoverY, Math.min(1, dt * 7));
      root.position.z = THREE.MathUtils.lerp(root.position.z, 0.2, Math.min(1, dt * 7));
      root.rotation.y = Math.sin(t * 1.2) * 0.28;
      root.rotation.z = Math.sin(t * 2.2) * 0.06;
      return;
    }

    // OBSERVE phase: joyful rising drift across the sunny daytime sky
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 17.5;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    // Gentle upward float + playful breeze bobbing
    const baseRiseY =
      subjectId === 'party-balloon'
        ? 0.4 + p * 2.9 + Math.sin(p * Math.PI * 3) * 0.25
        : 1.2 + Math.sin(p * Math.PI) * 1.55 + Math.sin(t * 2.5) * 0.16;

    root.position.set(x, baseRiseY, 0);
    root.rotation.y = Math.sin(t * 1.4) * 0.22;
    root.rotation.z =
      subjectId === 'kite'
        ? -direction * 0.22 + Math.sin(t * 3.2) * 0.08
        : Math.sin(t * 2.1) * 0.07;
  });

  return (
    <group ref={rootRef} position={[-9 * direction, 1.5, 0]}>
      {subjectId === 'party-balloon' ? (
        <ToyPartyBalloonMesh
          colorHex={colorHex}
          accentHex={accentHex}
          tailRef={tailRef}
        />
      ) : subjectId === 'kite' ? (
        <ToyKiteMesh
          colorHex={colorHex}
          accentHex={accentHex}
          lightHex={lightHex}
          tailRef={tailRef}
        />
      ) : (
        <ToyHotAirBalloonMesh
          colorHex={colorHex}
          accentHex={accentHex}
          lightHex={lightHex}
        />
      )}
    </group>
  );
}

/** Registered Scene Theme #4: Sky Balloons & Kites. */
export const SKY_BALLOONS_SCENE: SceneThemeDefinition = {
  id: 'sky-balloons',
  name: 'Sky Balloons & Kites',
  subtitle: 'Sunny Cloud Drift',
  skyColor: '#7cc6fe',
  fogColor: '#a8dcff',
  hemiSkyColor: '#bae6fd',
  hemiGroundColor: '#93c5fd',
  // Exclude blue & teal so balloons and kites pop brightly against the blue sky
  excludedTargetColorIds: ['blue', 'teal'],
  subjects: [
    {
      id: 'hot-air-balloon',
      label: 'Hot-Air Balloon',
      questionPrompt: 'What color was the Balloon?',
    },
    {
      id: 'party-balloon',
      label: 'Party Balloon',
      questionPrompt: 'What color was the Balloon?',
    },
    {
      id: 'kite',
      label: 'Kite',
      questionPrompt: 'What color was the Kite?',
    },
  ],
  BackdropComponent: SkyBalloonsBackdrop,
  SubjectComponent: SkyBalloonsSubject,
};
