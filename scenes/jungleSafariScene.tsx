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

/** Procedural warm dappled jungle moss & dirt floor texture. */
function createJungleGroundTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = createSeededRandom(801);
    ctx.fillStyle = '#3f9c46';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6000; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const s = 1 + rng() * 3.5;
      const r = rng();
      ctx.fillStyle =
        r < 0.35 ? '#4eb354' : r < 0.7 ? '#33853a' : '#65c962';
      ctx.fillRect(x, y, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 9);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Stylized lush tropical palm/jungle tree resting cleanly at y = 0. */
function JunglePalmTree({
  position,
  scale,
  yaw,
  tint,
}: {
  position: [number, number, number];
  scale: number;
  yaw: number;
  tint: string;
  key?: React.Key;
}) {
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {/* Slightly curved segmented wooden trunk */}
      <mesh position={[0, 1.0, 0]} rotation={[0, 0, 0.06]} castShadow receiveShadow>
        <cylinderGeometry args={[0.24, 0.36, 2.0, 8]} />
        <meshStandardMaterial color="#8c5a32" roughness={0.86} />
      </mesh>
      <mesh position={[-0.12, 2.75, 0]} rotation={[0, 0, 0.14]} castShadow>
        <cylinderGeometry args={[0.18, 0.25, 1.85, 8]} />
        <meshStandardMaterial color="#9c673b" roughness={0.84} />
      </mesh>
      {/* Broad radiating tropical frond canopy */}
      <group position={[-0.26, 3.65, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.45, 10, 10]} />
          <meshStandardMaterial color="#7a4c28" roughness={0.85} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh
                position={[1.15, 0.12, 0]}
                rotation={[0, 0, -0.35]}
                scale={[1.4, 0.14, 0.56]}
                castShadow>
                <sphereGeometry args={[0.92, 10, 8]} />
                <meshStandardMaterial color={tint} roughness={0.76} />
              </mesh>
            </group>
          );
        })}
      </group>
    </group>
  );
}

/** Lush 3D Tropical Fern Cluster resting cleanly at y = 0. */
function JungleFern({
  position,
  scale,
  yaw,
  tint,
}: {
  position: [number, number, number];
  scale: number;
  yaw: number;
  tint: string;
  key?: React.Key;
}) {
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh
              position={[0.48, 0.34, 0]}
              rotation={[0, 0, 0.48]}
              scale={[1.15, 0.12, 0.42]}
              castShadow>
              <sphereGeometry args={[0.52, 8, 6]} />
              <meshStandardMaterial color={tint} roughness={0.78} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

/** Warm drifting sun-mote sparkles in the dappled jungle clearing. */
function JungleSunMotes({paused}: {paused: boolean}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const motes = useMemo(() => {
    const rng = createSeededRandom(8802);
    return Array.from({length: 18}, () => ({
      x: (rng() - 0.5) * 14,
      y: 0.8 + rng() * 4.4,
      z: -4.5 + rng() * 6,
      phase: rng() * Math.PI * 2,
      speed: 0.45 + rng() * 0.45,
    }));
  }, []);

  useFrame(({clock}) => {
    const mesh = meshRef.current;
    if (!mesh || paused) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      _dummy.position.set(
        m.x + Math.sin(t * m.speed + m.phase) * 0.45,
        m.y + Math.cos(t * m.speed * 0.8 + m.phase) * 0.25,
        m.z,
      );
      _dummy.scale.setScalar(0.05 + Math.sin(t * 2 + m.phase) * 0.016);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 18]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#fef08a" transparent opacity={0.75} />
    </instancedMesh>
  );
}

/**
 * Scene 8 Backdrop: Lush sunlit 3D jungle clearing with warm sandy safari path,
 * stylized tropical palm trees, broadleaf ferns, mossy boulders, and sunbeams.
 */
export function JungleSafariBackdrop({paused}: SceneBackdropProps) {
  const groundTexture = useMemo(() => createJungleGroundTexture(), []);
  useEffect(() => () => groundTexture.dispose(), [groundTexture]);

  const terrainGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(106, 106, 40, 40);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = -pos.getY(i);
      const pathClear = Math.abs(z);
      let h = -0.04;
      if (pathClear > 2.8) {
        const blend = Math.min(1, (pathClear - 2.8) / 5.0);
        h +=
          (Math.sin(x * 0.17) * Math.cos(z * 0.15) * 1.25 +
            Math.cos(x * 0.08) * 0.85 +
            0.9) *
          blend;
        if (z < -4.5) h += Math.min(2.8, (-z - 4.5) * 0.13);
      }
      pos.setZ(i, h);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => () => terrainGeom.dispose(), [terrainGeom]);

  const {palms, ferns, rocks} = useMemo(() => {
    const rng = createSeededRandom(8844);
    const palmGreens = ['#2b9348', '#38b000', '#2d9c55', '#40a84c'];
    const fernGreens = ['#52b788', '#40916c', '#55a630', '#74c69d'];

    const palmCoords: Array<[number, number]> = [
      [-6.8, -4.6],
      [-3.5, -5.2],
      [0.4, -5.8],
      [3.9, -5.0],
      [7.0, -4.5],
      [-8.8, -7.8],
      [-2.4, -8.5],
      [3.2, -8.2],
      [8.6, -7.2],
    ];

    const fernCoords: Array<[number, number]> = [
      [-5.4, -3.1],
      [-2.8, -3.4],
      [-0.3, -3.6],
      [2.2, -3.3],
      [4.9, -3.2],
      [-6.0, 2.8],
      [-2.6, 3.1],
      [2.8, 3.0],
      [5.8, 2.7],
    ];

    const rockCoords: Array<[number, number, number]> = [
      [-4.6, -3.6, 1.15],
      [1.4, -4.2, 1.3],
      [5.6, -3.8, 1.05],
      [-4.5, 2.6, 0.8],
      [4.4, 2.7, 0.85],
    ];

    return {
      palms: palmCoords.map(([x, z], i) => ({
        id: i,
        x,
        z,
        scale: 0.88 + rng() * 0.35,
        yaw: rng() * Math.PI * 2,
        tint: palmGreens[i % palmGreens.length],
      })),
      ferns: fernCoords.map(([x, z], i) => ({
        id: i,
        x,
        z,
        scale: 0.9 + rng() * 0.45,
        yaw: rng() * Math.PI * 2,
        tint: fernGreens[i % fernGreens.length],
      })),
      rocks: rockCoords.map(([x, z, s], i) => ({id: i, x, z, s})),
    };
  }, []);

  return (
    <group>
      {/* Warm Dappled Golden Sunbeams */}
      <group position={[0, 7.6, -6]} rotation={[0, 0, 0.2]}>
        {[-4.2, -0.6, 3.2].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0, 0]}>
            <cylinderGeometry args={[0.45, 1.75, 16, 10, 1, true]} />
            <meshBasicMaterial
              color="#fef9c3"
              transparent
              opacity={0.13}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      <JungleSunMotes paused={paused} />

      {/* Rapier Fixed Ground Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[52, 0.5, 52]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Lush Jungle Clearing Ground */}
      <mesh
        geometry={terrainGeom}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <meshStandardMaterial
          map={groundTexture}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* Warm Sandy Jungle Safari Path */}
      <mesh position={[0, 0.02, 0.1]} receiveShadow>
        <boxGeometry args={[56, 0.05, 3.8]} />
        <meshStandardMaterial color="#e6c897" roughness={0.9} />
      </mesh>
      {/* Subtle Light Stepping Border Pebbles */}
      <mesh position={[0, 0.03, -1.88]} receiveShadow>
        <boxGeometry args={[56, 0.06, 0.25]} />
        <meshStandardMaterial color="#c9b186" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.03, 2.08]} receiveShadow>
        <boxGeometry args={[56, 0.06, 0.25]} />
        <meshStandardMaterial color="#c9b186" roughness={0.92} />
      </mesh>

      {/* Mossy Jungle Rocks */}
      {rocks.map((rk) => (
        <mesh
          key={rk.id}
          position={[rk.x, 0.34 * rk.s, rk.z]}
          scale={[1.3 * rk.s, 0.78 * rk.s, 1.0 * rk.s]}
          castShadow
          receiveShadow>
          <dodecahedronGeometry args={[0.78, 1]} />
          <meshStandardMaterial color="#94a39b" roughness={0.88} flatShading />
        </mesh>
      ))}

      {/* Stylized Tropical Trees */}
      {palms.map((p) => (
        <JunglePalmTree
          key={p.id}
          position={[p.x, 0, p.z]}
          scale={p.scale}
          yaw={p.yaw}
          tint={p.tint}
        />
      ))}

      {/* Lush Tropical Ferns */}
      {ferns.map((f) => (
        <JungleFern
          key={f.id}
          position={[f.x, 0, f.z]}
          scale={f.scale}
          yaw={f.yaw}
          tint={f.tint}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Jungle Friends (Authored Facing -Z)
// ============================================================================

/** Vibrant 3D Tropical Parrot flying across the jungle clearing (faces -Z). */
function ToyParrotMesh({
  colorHex,
  accentHex,
  lightHex,
  leftWingRef,
  rightWingRef,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
  leftWingRef: React.RefObject<THREE.Group | null>;
  rightWingRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.16}>
      {/* Sleek Plump Dynamic-Color Body */}
      <mesh rotation={[Math.PI / 2.2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.56, 1.05, 10, 14]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.05}
        />
      </mesh>
      {/* Cute Round Parrot Head (-Z Front) */}
      <mesh position={[0, 0.42, -0.78]} castShadow>
        <sphereGeometry args={[0.48, 14, 14]} />
        <meshStandardMaterial color={colorHex} roughness={0.32} />
      </mesh>
      {/* Playful Head Crest Feathers */}
      <mesh position={[0, 0.94, -0.68]} rotation={[-0.35, 0, 0]} castShadow>
        <coneGeometry args={[0.16, 0.45, 7]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.88, -0.45]} rotation={[-0.55, 0, 0]} castShadow>
        <coneGeometry args={[0.13, 0.36, 7]} />
        <meshStandardMaterial color={lightHex} roughness={0.38} />
      </mesh>
      {/* White Cheek Patches & Cheerful Eyes */}
      <mesh position={[-0.28, 0.48, -1.06]}>
        <sphereGeometry args={[0.15, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.28, 0.48, -1.06]}>
        <sphereGeometry args={[0.15, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.31, 0.49, -1.18]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.31, 0.49, -1.18]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Iconic Curved Golden Parrot Beak (-Z) */}
      <mesh
        position={[0, 0.36, -1.32]}
        rotation={[-Math.PI / 2.2, 0, 0]}
        castShadow>
        <coneGeometry args={[0.22, 0.56, 10]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.36} />
      </mesh>
      <mesh position={[0, 0.2, -1.48]} rotation={[0.4, 0, 0]} castShadow>
        <coneGeometry args={[0.12, 0.3, 8]} />
        <meshStandardMaterial color="#d97706" roughness={0.4} />
      </mesh>
      {/* Long Graceful Tail Feathers (+Z Back) */}
      <mesh position={[0, -0.15, 1.38]} rotation={[0.15, 0, 0]} castShadow>
        <boxGeometry args={[0.42, 0.1, 1.45]} />
        <meshStandardMaterial color={accentHex} roughness={0.36} />
      </mesh>
      <mesh position={[0, -0.11, 1.25]} rotation={[0.15, 0, 0]}>
        <boxGeometry args={[0.24, 0.11, 1.2]} />
        <meshStandardMaterial color={lightHex} roughness={0.38} />
      </mesh>

      {/* Flapping Left Wing */}
      <group ref={leftWingRef} position={[-0.52, 0.12, -0.08]}>
        <mesh
          position={[-0.74, 0, 0.12]}
          scale={[1.35, 0.16, 0.65]}
          castShadow>
          <sphereGeometry args={[0.65, 12, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.32} />
        </mesh>
        <mesh position={[-1.08, 0.02, 0.22]} scale={[0.8, 0.14, 0.46]}>
          <sphereGeometry args={[0.48, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.38} />
        </mesh>
      </group>
      {/* Flapping Right Wing */}
      <group ref={rightWingRef} position={[0.52, 0.12, -0.08]}>
        <mesh
          position={[0.74, 0, 0.12]}
          scale={[1.35, 0.16, 0.65]}
          castShadow>
          <sphereGeometry args={[0.65, 12, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.32} />
        </mesh>
        <mesh position={[1.08, 0.02, 0.22]} scale={[0.8, 0.14, 0.46]}>
          <sphereGeometry args={[0.48, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}

/** Playful Chunky 3D Baby Elephant walking along the trail (feet touch y = 0, faces -Z). */
function ToyElephantMesh({
  colorHex,
  accentHex,
  lightHex,
  legRefs,
  trunkRef,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
  legRefs: (index: number) => (el: THREE.Group | null) => void;
  trunkRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.05}>
      {/* Plump Dynamic-Color Elephant Body */}
      <mesh
        position={[0, 1.38, 0.15]}
        scale={[1.05, 0.96, 1.25]}
        castShadow
        receiveShadow>
        <sphereGeometry args={[1.08, 18, 16]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.38}
          metalness={0.04}
        />
      </mesh>
      {/* Festive Matching Blanket Saddle Across Back */}
      <mesh position={[0, 1.72, 0.15]} castShadow>
        <boxGeometry args={[2.16, 0.72, 1.28]} />
        <meshStandardMaterial color={accentHex} roughness={0.42} />
      </mesh>
      <mesh position={[0, 1.38, 0.15]}>
        <boxGeometry args={[2.22, 0.14, 1.32]} />
        <meshStandardMaterial color={lightHex} roughness={0.38} />
      </mesh>
      {/* Cute Round Elephant Head (-Z Front) */}
      <mesh position={[0, 1.66, -1.25]} castShadow>
        <sphereGeometry args={[0.78, 16, 14]} />
        <meshStandardMaterial color={colorHex} roughness={0.38} />
      </mesh>
      {/* Big Floppy Toy Ears */}
      <mesh
        position={[-0.86, 1.74, -1.06]}
        rotation={[0, 0.32, 0.15]}
        scale={[0.16, 0.85, 0.72]}
        castShadow>
        <sphereGeometry args={[0.85, 14, 12]} />
        <meshStandardMaterial color={colorHex} roughness={0.4} />
      </mesh>
      <mesh
        position={[0.86, 1.74, -1.06]}
        rotation={[0, -0.32, -0.15]}
        scale={[0.16, 0.85, 0.72]}
        castShadow>
        <sphereGeometry args={[0.85, 14, 12]} />
        <meshStandardMaterial color={colorHex} roughness={0.4} />
      </mesh>
      {/* Inner Ear Highlight */}
      <mesh
        position={[-0.78, 1.72, -1.1]}
        rotation={[0, 0.32, 0.15]}
        scale={[0.12, 0.58, 0.48]}>
        <sphereGeometry args={[0.85, 12, 10]} />
        <meshStandardMaterial color={lightHex} roughness={0.45} />
      </mesh>
      <mesh
        position={[0.78, 1.72, -1.1]}
        rotation={[0, -0.32, -0.15]}
        scale={[0.12, 0.58, 0.48]}>
        <sphereGeometry args={[0.85, 12, 10]} />
        <meshStandardMaterial color={lightHex} roughness={0.45} />
      </mesh>
      {/* Cheerful Eyes & Cute Ivory Tusks */}
      <mesh position={[-0.42, 1.84, -1.86]}>
        <sphereGeometry args={[0.13, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.42, 1.84, -1.86]}>
        <sphereGeometry args={[0.13, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.44, 1.84, -1.97]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.44, 1.84, -1.97]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh
        position={[-0.36, 1.36, -2.02]}
        rotation={[-Math.PI / 2.5, 0, -0.15]}
        castShadow>
        <coneGeometry args={[0.1, 0.44, 8]} />
        <meshStandardMaterial color="#fffbeb" roughness={0.4} />
      </mesh>
      <mesh
        position={[0.36, 1.36, -2.02]}
        rotation={[-Math.PI / 2.5, 0, 0.15]}
        castShadow>
        <coneGeometry args={[0.1, 0.44, 8]} />
        <meshStandardMaterial color="#fffbeb" roughness={0.4} />
      </mesh>
      {/* Animated Swinging Trunk (-Z) */}
      <group ref={trunkRef} position={[0, 1.46, -1.92]}>
        <mesh position={[0, -0.32, -0.22]} rotation={[0.55, 0, 0]} castShadow>
          <capsuleGeometry args={[0.2, 0.65, 8, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.38} />
        </mesh>
        <mesh position={[0, -0.58, -0.55]} rotation={[-0.65, 0, 0]} castShadow>
          <capsuleGeometry args={[0.16, 0.35, 8, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.38} />
        </mesh>
      </group>
      {/* Little Tail (+Z) */}
      <mesh position={[0, 1.32, 1.5]} rotation={[-0.45, 0, 0]}>
        <cylinderGeometry args={[0.05, 0.08, 0.6, 6]} />
        <meshStandardMaterial color={accentHex} roughness={0.5} />
      </mesh>
      {/* 4 Chunky Walking Legs Touching Ground at y = 0 */}
      {[
        [-0.58, -0.55],
        [0.58, -0.55],
        [-0.58, 0.72],
        [0.58, 0.72],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0.82, lz]} ref={legRefs(i)}>
          <mesh position={[0, -0.41, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.31, 0.82, 12]} />
            <meshStandardMaterial color={colorHex} roughness={0.42} />
          </mesh>
          <mesh position={[0, -0.78, -0.1]}>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Adorable Stylized 3D Jungle Turtle with oversized dynamic-color shell (feet at y = 0). */
function ToyTurtleMesh({
  colorHex,
  accentHex,
  lightHex,
  legRefs,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
  legRefs: (index: number) => (el: THREE.Group | null) => void;
}) {
  return (
    <group scale={1.14}>
      {/* Undershell Plastron Base */}
      <mesh position={[0, 0.48, 0]} scale={[1.15, 0.25, 1.35]} castShadow>
        <sphereGeometry args={[1.05, 16, 12]} />
        <meshStandardMaterial color="#fef3c7" roughness={0.7} />
      </mesh>
      {/* Oversized Prominent Dynamic-Color Dome Shell! */}
      <mesh
        position={[0, 0.56, 0]}
        scale={[1.18, 0.96, 1.36]}
        castShadow
        receiveShadow>
        <sphereGeometry
          args={[1.08, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52]}
        />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.3}
          metalness={0.06}
        />
      </mesh>
      {/* Shell Rim Skirt */}
      <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.18, 1.36, 1]}>
        <torusGeometry args={[1.06, 0.14, 10, 26]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>
      {/* Decorative Shell Pattern Spots */}
      {[
        [0, 1.56, 0],
        [-0.68, 1.24, -0.45],
        [0.68, 1.24, -0.45],
        [-0.68, 1.24, 0.45],
        [0.68, 1.24, 0.45],
      ].map(([sx, sy, sz], i) => (
        <mesh key={i} position={[sx, sy, sz]} scale={[1, 0.35, 1]}>
          <cylinderGeometry args={[0.26, 0.3, 0.2, 6]} />
          <meshStandardMaterial color={lightHex} roughness={0.36} />
        </mesh>
      ))}
      {/* Friendly Warm Olive-Tan Turtle Head (-Z Front) */}
      <mesh position={[0, 0.72, -1.68]} castShadow>
        <sphereGeometry args={[0.45, 14, 14]} />
        <meshStandardMaterial color="#84a955" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.62, -1.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.28, 0.48, 10]} />
        <meshStandardMaterial color="#84a955" roughness={0.55} />
      </mesh>
      {/* Cheerful Turtle Eyes */}
      <mesh position={[-0.24, 0.84, -2.02]}>
        <sphereGeometry args={[0.11, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.24, 0.84, -2.02]}>
        <sphereGeometry args={[0.11, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.25, 0.84, -2.11]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.25, 0.84, -2.11]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Little Tail (+Z) */}
      <mesh position={[0, 0.45, 1.54]} rotation={[Math.PI / 2.2, 0, 0]}>
        <coneGeometry args={[0.14, 0.42, 8]} />
        <meshStandardMaterial color="#84a955" roughness={0.55} />
      </mesh>
      {/* 4 Chunky Walking Legs Touching Ground at y = 0 */}
      {[
        [-0.86, -0.78],
        [0.86, -0.78],
        [-0.86, 0.78],
        [0.86, 0.78],
      ].map(([lx, lz], i) => (
        <group key={i} position={[lx, 0.42, lz]} ref={legRefs(i)}>
          <mesh position={[0, -0.21, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.22, 0.25, 0.42, 10]} />
            <meshStandardMaterial color="#84a955" roughness={0.58} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Animated parrot / elephant / turtle controller for Jungle Safari & Friends.
 */
export function JungleSafariSubject({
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
  const leftWingRef = useRef<THREE.Group | null>(null);
  const rightWingRef = useRef<THREE.Group | null>(null);
  const trunkRef = useRef<THREE.Group | null>(null);
  const legRefsArray = useRef<Array<THREE.Group | null>>([null, null, null, null]);

  const setLegRef = (index: number) => (el: THREE.Group | null) => {
    legRefsArray.current[index] = el;
  };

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

    // Secondary creature animations
    if (subjectId === 'parrot') {
      const flap = Math.sin(t * 14) * 0.65;
      if (leftWingRef.current) leftWingRef.current.rotation.z = -flap;
      if (rightWingRef.current) rightWingRef.current.rotation.z = flap;
    } else {
      const strideSpeed = subjectId === 'turtle' ? 7 : 8.5;
      const swing = Math.sin(t * strideSpeed) * 0.34;
      const l0 = legRefsArray.current[0];
      const l1 = legRefsArray.current[1];
      const l2 = legRefsArray.current[2];
      const l3 = legRefsArray.current[3];
      if (l0) l0.rotation.x = swing;
      if (l1) l1.rotation.x = -swing;
      if (l2) l2.rotation.x = -swing;
      if (l3) l3.rotation.x = swing;
      if (trunkRef.current) {
        trunkRef.current.rotation.x = Math.sin(t * 4.5) * 0.22;
      }
    }

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 7));
      const baseY = subjectId === 'parrot' ? 2.15 : 0.04;
      const bounceY = isCorrectFeedback
        ? baseY + Math.abs(Math.sin(t * 7)) * 0.28
        : baseY + (subjectId === 'parrot' ? Math.sin(t * 3.5) * 0.1 : 0);
      root.position.y = THREE.MathUtils.lerp(root.position.y, bounceY, Math.min(1, dt * 7));
      root.position.z = THREE.MathUtils.lerp(root.position.z, 0.2, Math.min(1, dt * 7));
      const showcaseYaw = direction === 1 ? -Math.PI / 2 + 0.42 : Math.PI / 2 - 0.42;
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, showcaseYaw, Math.min(1, dt * 6));
      root.rotation.z = 0;
      return;
    }

    // OBSERVE phase
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 19.5;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    if (subjectId === 'parrot') {
      const y = 2.25 + Math.sin(p * Math.PI * 3) * 0.45;
      root.position.set(x, y, 0.1);
      root.rotation.set(
        Math.cos(p * Math.PI * 3) * 0.14,
        direction === 1 ? -Math.PI / 2 : Math.PI / 2,
        direction === 1 ? 0.22 : -0.22,
      );
    } else {
      const bob = Math.abs(Math.sin(t * (subjectId === 'turtle' ? 7 : 8.5))) * 0.06;
      root.position.set(x, 0.04 + bob, 0.12);
      root.rotation.set(
        0,
        direction === 1 ? -Math.PI / 2 : Math.PI / 2,
        Math.sin(t * 4) * 0.03,
      );
    }
  });

  return (
    <group ref={rootRef} position={[-9.5 * direction, 0.04, 0.1]}>
      {subjectId === 'elephant' ? (
        <ToyElephantMesh
          colorHex={colorHex}
          accentHex={accentHex}
          lightHex={lightHex}
          legRefs={setLegRef}
          trunkRef={trunkRef}
        />
      ) : subjectId === 'turtle' ? (
        <ToyTurtleMesh
          colorHex={colorHex}
          accentHex={accentHex}
          lightHex={lightHex}
          legRefs={setLegRef}
        />
      ) : (
        <ToyParrotMesh
          colorHex={colorHex}
          accentHex={accentHex}
          lightHex={lightHex}
          leftWingRef={leftWingRef}
          rightWingRef={rightWingRef}
        />
      )}
    </group>
  );
}

/** Registered Scene Theme #8: Jungle Safari & Friends. */
export const JUNGLE_SAFARI_SCENE: SceneThemeDefinition = {
  id: 'jungle-safari',
  name: 'Jungle Safari',
  subtitle: 'Sunny Tropical Trail',
  skyColor: '#c9f0e4',
  fogColor: '#d2f4e8',
  hemiSkyColor: '#fef9c3',
  hemiGroundColor: '#4da851',
  // Exclude green & teal so jungle friends stand out boldly against tropical foliage
  excludedTargetColorIds: ['green', 'teal'],
  subjects: [
    {
      id: 'parrot',
      label: 'Parrot',
      questionPrompt: 'What color was the Parrot?',
    },
    {
      id: 'elephant',
      label: 'Elephant',
      questionPrompt: 'What color was the Elephant?',
    },
    {
      id: 'turtle',
      label: 'Turtle',
      questionPrompt: 'What color was the Turtle?',
    },
  ],
  BackdropComponent: JungleSafariBackdrop,
  SubjectComponent: JungleSafariSubject,
};
