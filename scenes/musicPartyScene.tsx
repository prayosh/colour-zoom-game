import {useFrame} from '@react-three/fiber';
import {CuboidCollider, RigidBody} from '@react-three/rapier';
import React, {useMemo, useRef} from 'react';
import * as THREE from 'three';
import type {
  SceneBackdropProps,
  SceneSubjectProps,
  SceneThemeDefinition,
} from './types';

const STAGE_FLOOR_Y = 0.32;

/**
 * Scene 10 Backdrop: Fun, vibrant kids' concert/party stage with polished light
 * maple deck, twin chunky speakers, swaying overhead spotlight beams, and
 * festive neutral-gold/white party bunting garlands.
 */
export function MusicPartyBackdrop({paused}: SceneBackdropProps) {
  const leftBeamRef = useRef<THREE.Group>(null);
  const rightBeamRef = useRef<THREE.Group>(null);
  const discoRef = useRef<THREE.Mesh>(null);

  useFrame(({clock}, delta) => {
    if (paused) return;
    const t = clock.getElapsedTime();
    if (leftBeamRef.current) {
      leftBeamRef.current.rotation.z = -0.35 + Math.sin(t * 1.1) * 0.18;
    }
    if (rightBeamRef.current) {
      rightBeamRef.current.rotation.z = 0.35 - Math.sin(t * 1.1 + 0.8) * 0.18;
    }
    if (discoRef.current) {
      discoRef.current.rotation.y += Math.min(delta, 0.1) * 0.8;
    }
  });

  // Neutral gold/cream/silver bunting flags so they feel festive without distracting from target hue
  const buntingFlags = useMemo(
    () =>
      Array.from({length: 13}, (_, i) => {
        const u = i / 12;
        const x = -6.0 + u * 12.0;
        const sag = Math.sin(u * Math.PI) * 0.95;
        return {
          id: i,
          x,
          y: 6.4 - sag,
          color: i % 2 === 0 ? '#fef08a' : '#f8fafc',
        };
      }),
    [],
  );

  return (
    <group>
      {/* Rapier Fixed Stage Deck Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[30, 0.5, 14]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Deep Concert Curtain Back Wall */}
      <mesh position={[0, 4.6, -5.2]} receiveShadow>
        <boxGeometry args={[34, 12, 0.5]} />
        <meshStandardMaterial color="#312e81" roughness={0.85} />
      </mesh>
      {/* Subtle Vertical Curtain Pleat Columns */}
      {[-6.4, -4.8, -3.2, -1.6, 0, 1.6, 3.2, 4.8, 6.4].map((cx, i) => (
        <mesh key={i} position={[cx, 4.6, -4.9]}>
          <cylinderGeometry args={[0.35, 0.35, 11.5, 8]} />
          <meshStandardMaterial color="#3730a3" roughness={0.88} />
        </mesh>
      ))}

      {/* Overhead Stage Light Truss Bar */}
      <mesh position={[0, 7.3, -3.6]} castShadow>
        <boxGeometry args={[14, 0.24, 0.24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
      </mesh>

      {/* Rotating Silver Toy Mirror Ball Hanging Center-Top */}
      <group position={[0, 6.55, -3.6]}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.75, 6]} />
          <meshStandardMaterial color="#e2e8f0" />
        </mesh>
        <mesh ref={discoRef}>
          <icosahedronGeometry args={[0.58, 1]} />
          <meshStandardMaterial
            color="#f8fafc"
            roughness={0.18}
            metalness={0.75}
            flatShading
          />
        </mesh>
      </group>

      {/* Swaying Warm Concert Spotlight Cones */}
      <group ref={leftBeamRef} position={[-3.8, 7.1, -3.5]}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.32, 0.45, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh position={[0, -4.6, 0]}>
          <cylinderGeometry args={[0.3, 2.2, 9.2, 12, 1, true]} />
          <meshBasicMaterial
            color="#fef9c3"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group ref={rightBeamRef} position={[3.8, 7.1, -3.5]}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.32, 0.45, 10]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} />
        </mesh>
        <mesh position={[0, -4.6, 0]}>
          <cylinderGeometry args={[0.3, 2.2, 9.2, 12, 1, true]} />
          <meshBasicMaterial
            color="#e0f2fe"
            transparent
            opacity={0.14}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Festive Triangular Party Bunting Garland */}
      {buntingFlags.map((fl) => (
        <mesh
          key={fl.id}
          position={[fl.x, fl.y, -4.2]}
          rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[0.36, 0.62, 3]} />
          <meshStandardMaterial color={fl.color} roughness={0.5} />
        </mesh>
      ))}

      {/* Twin Chunky Concert Speaker Stacks Left & Right */}
      {[-4.7, 4.7].map((sx, idx) => (
        <group
          key={idx}
          position={[sx, STAGE_FLOOR_Y, -3.2]}
          rotation={[0, idx === 0 ? 0.28 : -0.28, 0]}>
          <mesh position={[0, 1.35, 0]} castShadow receiveShadow>
            <boxGeometry args={[1.55, 2.7, 1.25]} />
            <meshStandardMaterial color="#1e293b" roughness={0.6} />
          </mesh>
          {/* Upper & Lower Speaker Cones */}
          <mesh position={[0, 1.95, 0.64]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.42, 0.32, 0.08, 16]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.95, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.44, 0.05, 8, 20]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.85, 0.64]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.56, 0.42, 0.08, 16]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.85, 0.66]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.58, 0.055, 8, 20]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Polished Light Maple Stage Platform Deck (Top at STAGE_FLOOR_Y = 0.32) */}
      <mesh position={[0, -0.18, 0]} receiveShadow>
        <boxGeometry args={[32, 1.0, 10]} />
        <meshStandardMaterial color="#f1dec6" roughness={0.62} />
      </mesh>
      {/* Glowing Warm Footlight Rim Along Front Stage Edge */}
      <mesh position={[0, 0.28, 3.2]}>
        <boxGeometry args={[28, 0.14, 0.16]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.45}
        />
      </mesh>
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Stage Props (Guitar, Drum, Wrapped Gift Box)
// ============================================================================

/** Stylized Chunky 3D Toy Guitar gliding proudly across the stage. */
function ToyGuitarMesh({
  colorHex,
  accentHex,
  lightHex,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
}) {
  return (
    <group scale={1.12} rotation={[0, 0, -0.32]}>
      {/* Lower Rounded Guitar Body Bout */}
      <mesh position={[0, -0.45, 0]} scale={[1.12, 1.0, 0.32]} castShadow>
        <sphereGeometry args={[0.92, 20, 16]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.25}
          metalness={0.12}
        />
      </mesh>
      {/* Upper Guitar Body Bout */}
      <mesh position={[0, 0.42, 0]} scale={[0.88, 0.86, 0.32]} castShadow>
        <sphereGeometry args={[0.78, 18, 14]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.25}
          metalness={0.12}
        />
      </mesh>
      {/* Contrasting Pickguard & Soundhole */}
      <mesh position={[0.35, -0.48, 0.3]}>
        <sphereGeometry args={[0.34, 14, 10]} />
        <meshStandardMaterial color={lightHex} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.15, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.32, 0.32, 0.06, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.15, 0.31]}>
        <torusGeometry args={[0.34, 0.055, 8, 22]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
      {/* Bridge */}
      <mesh position={[0, -0.62, 0.31]}>
        <boxGeometry args={[0.64, 0.16, 0.08]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {/* Fretboard Neck */}
      <mesh position={[0, 1.72, 0.02]} castShadow>
        <boxGeometry args={[0.34, 1.9, 0.16]} />
        <meshStandardMaterial color="#fde68a" roughness={0.65} />
      </mesh>
      {/* Crisp Guitar Strings */}
      {[-0.08, 0, 0.08].map((sx, i) => (
        <mesh key={i} position={[sx, 0.9, 0.15]}>
          <boxGeometry args={[0.02, 2.8, 0.02]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.6} roughness={0.2} />
        </mesh>
      ))}
      {/* Headstock & Tuning Pegs */}
      <mesh position={[0, 2.84, 0.02]} castShadow>
        <boxGeometry args={[0.52, 0.56, 0.18]} />
        <meshStandardMaterial color={accentHex} roughness={0.32} />
      </mesh>
      {[-0.32, 0.32].map((px, i) => (
        <React.Fragment key={i}>
          <mesh position={[px, 2.74, 0.02]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
          <mesh position={[px, 2.98, 0.02]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color="#f8fafc" />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
}

/** Playful 3D Toy Party Drum with bouncing drumsticks on top (bottom at y = 0). */
function ToyDrumMesh({
  colorHex,
  accentHex,
  lightHex,
  leftStickRef,
  rightStickRef,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
  leftStickRef: React.RefObject<THREE.Group | null>;
  rightStickRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.12}>
      {/* Main Bold Dynamic-Color Drum Cylinder Shell */}
      <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.15, 1.15, 1.56, 26]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.26}
          metalness={0.08}
        />
      </mesh>
      {/* Top & Bottom Rim Hoops */}
      <mesh position={[0, 1.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.17, 0.1, 10, 28]} />
        <meshStandardMaterial color={accentHex} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.17, 0.1, 10, 28]} />
        <meshStandardMaterial color={accentHex} roughness={0.3} />
      </mesh>
      {/* Crisp White Drumhead */}
      <mesh position={[0, 1.67, 0]}>
        <cylinderGeometry args={[1.12, 1.12, 0.06, 24]} />
        <meshStandardMaterial color="#fffbeb" roughness={0.45} />
      </mesh>
      {/* Decorative Zigzag Toy Tension Lugs Around Shell */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 1.18, 0.88, Math.sin(a) * 1.18]}>
            <cylinderGeometry args={[0.05, 0.05, 1.5, 8]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? '#fde047' : lightHex}
              roughness={0.3}
              metalness={0.3}
            />
          </mesh>
        );
      })}
      {/* Animated Tapping Toy Drumsticks */}
      <group ref={leftStickRef} position={[-0.78, 1.95, 0.2]}>
        <mesh position={[0.45, 0.2, 0]} rotation={[0, 0, -1.1]} castShadow>
          <cylinderGeometry args={[0.055, 0.07, 1.3, 8]} />
          <meshStandardMaterial color="#e6c28b" roughness={0.55} />
        </mesh>
        <mesh position={[0.98, -0.05, 0]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      </group>
      <group ref={rightStickRef} position={[0.78, 1.95, -0.15]}>
        <mesh position={[-0.45, 0.2, 0]} rotation={[0, 0, 1.1]} castShadow>
          <cylinderGeometry args={[0.055, 0.07, 1.3, 8]} />
          <meshStandardMaterial color="#e6c28b" roughness={0.55} />
        </mesh>
        <mesh position={[-0.98, -0.05, 0]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/** Festive Oversized 3D Wrapped Party Gift Box with glossy bow (bottom at y = 0). */
function ToyGiftBoxMesh({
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
      {/* Main Vivid Dynamic-Color Gift Cube */}
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 1.84, 1.85]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.28}
          metalness={0.06}
        />
      </mesh>
      {/* Overhanging Gift Lid */}
      <mesh position={[0, 1.9, 0]} castShadow>
        <boxGeometry args={[2.02, 0.34, 2.02]} />
        <meshStandardMaterial color={accentHex} roughness={0.3} />
      </mesh>
      {/* Glossy Cross-Wrap Ribbons */}
      <mesh position={[0, 0.98, 0]}>
        <boxGeometry args={[2.06, 2.1, 0.34]} />
        <meshStandardMaterial color={lightHex} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <boxGeometry args={[0.34, 2.1, 2.06]} />
        <meshStandardMaterial color={lightHex} roughness={0.25} />
      </mesh>
      {/* Big Festive Bow Loops on Top */}
      <group position={[0, 2.26, 0]}>
        <mesh position={[0, -0.04, 0]} castShadow>
          <sphereGeometry args={[0.24, 12, 12]} />
          <meshStandardMaterial color="#ffffff" roughness={0.25} />
        </mesh>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh
                position={[0.42, 0.16, 0]}
                rotation={[0, 0, 0.35]}
                scale={[1.0, 0.62, 0.55]}
                castShadow>
                <torusGeometry args={[0.38, 0.14, 10, 18]} />
                <meshStandardMaterial color="#ffffff" roughness={0.28} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/**
 * Animated stage prop controller gliding & spinning gently across the party stage.
 */
export function MusicPartySubject({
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
  const leftStickRef = useRef<THREE.Group | null>(null);
  const rightStickRef = useRef<THREE.Group | null>(null);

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

    // Alternating rhythmic drumstick bounce
    if (subjectId === 'drum') {
      if (leftStickRef.current) {
        leftStickRef.current.rotation.z = Math.abs(Math.sin(t * 9)) * 0.38;
      }
      if (rightStickRef.current) {
        rightStickRef.current.rotation.z = -Math.abs(Math.cos(t * 9)) * 0.38;
      }
    }

    const baseY = subjectId === 'guitar' ? 1.85 : STAGE_FLOOR_Y;

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 8));
      const bounceY = isCorrectFeedback
        ? baseY + Math.abs(Math.sin(t * 7.2)) * 0.3
        : baseY + (subjectId === 'guitar' ? Math.sin(t * 3) * 0.1 : 0);
      root.position.y = THREE.MathUtils.lerp(root.position.y, bounceY, Math.min(1, dt * 8));
      root.position.z = 0.25;
      if (spinRef.current) {
        spinRef.current.rotation.y = Math.sin(t * 1.4) * 0.42;
      }
      return;
    }

    // OBSERVE phase: smooth festive glide & gentle showcase spin across the stage
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 19.5;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    const floatY =
      subjectId === 'guitar'
        ? baseY + Math.sin(t * 3.5) * 0.25
        : baseY + Math.abs(Math.sin(t * 5.2)) * 0.14;

    root.position.set(x, floatY, 0.25);
    if (spinRef.current) {
      spinRef.current.rotation.y =
        subjectId === 'guitar' ? Math.sin(t * 1.8) * 0.45 : t * 1.0;
    }
  });

  return (
    <group ref={rootRef} position={[-9.5 * direction, STAGE_FLOOR_Y, 0.25]}>
      <group ref={spinRef}>
        {subjectId === 'drum' ? (
          <ToyDrumMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
            leftStickRef={leftStickRef}
            rightStickRef={rightStickRef}
          />
        ) : subjectId === 'gift-box' ? (
          <ToyGiftBoxMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        ) : (
          <ToyGuitarMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
          />
        )}
      </group>
    </group>
  );
}

/** Registered Scene Theme #10: Music & Party Stage. */
export const MUSIC_PARTY_SCENE: SceneThemeDefinition = {
  id: 'music-party',
  name: 'Music & Party Stage',
  subtitle: 'Kids Concert Spotlight',
  skyColor: '#24205c',
  fogColor: '#2e2a70',
  hemiSkyColor: '#fef3c7',
  hemiGroundColor: '#d4b48c',
  // Exclude purple & blue so instruments & gift boxes pop vividly against the stage curtain
  excludedTargetColorIds: ['purple', 'blue'],
  subjects: [
    {
      id: 'guitar',
      label: 'Guitar',
      questionPrompt: 'What color was the Guitar?',
    },
    {
      id: 'drum',
      label: 'Drum',
      questionPrompt: 'What color was the Drum?',
    },
    {
      id: 'gift-box',
      label: 'Gift Box',
      questionPrompt: 'What color was the Gift Box?',
    },
  ],
  BackdropComponent: MusicPartyBackdrop,
  SubjectComponent: MusicPartySubject,
};
