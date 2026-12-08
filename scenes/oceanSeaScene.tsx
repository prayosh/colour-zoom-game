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

/** Procedural rippled sandy seabed texture. */
function createSandTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = createSeededRandom(501);
    ctx.fillStyle = '#f3d8a7';
    ctx.fillRect(0, 0, 512, 512);
    // Soft sand wave ripples
    for (let y = 0; y < 512; y += 18) {
      ctx.fillStyle = y % 36 === 0 ? '#edd09c' : '#f7e1b8';
      ctx.fillRect(0, y, 512, 7);
    }
    for (let i = 0; i < 4500; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const s = 1 + rng() * 2.5;
      ctx.fillStyle = rng() > 0.5 ? '#e7c68b' : '#fbf0d8';
      ctx.fillRect(x, y, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Ambient rising underwater bubbles. */
function UnderwaterBubbles({paused}: {paused: boolean}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const bubbles = useMemo(() => {
    const rng = createSeededRandom(5502);
    return Array.from({length: 26}, () => ({
      x: (rng() - 0.5) * 16,
      y: rng() * 9,
      z: -6 + rng() * 8,
      speed: 0.7 + rng() * 0.9,
      size: 0.08 + rng() * 0.14,
      phase: rng() * Math.PI * 2,
    }));
  }, []);

  useFrame(({clock}, delta) => {
    const mesh = meshRef.current;
    if (!mesh || paused) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      b.y += b.speed * dt;
      if (b.y > 9.5) b.y = 0.2;
      _dummy.position.set(
        b.x + Math.sin(t * 1.8 + b.phase) * 0.24,
        b.y,
        b.z,
      );
      _dummy.scale.setScalar(b.size);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 26]}>
      <sphereGeometry args={[1, 10, 10]} />
      <meshStandardMaterial
        color="#e0faff"
        transparent
        opacity={0.55}
        roughness={0.1}
        metalness={0.1}
      />
    </instancedMesh>
  );
}

/** Swaying kelp frond anchored cleanly at y = 0. */
function SeaweedCluster({
  position,
  scale,
  phase,
  paused,
}: {
  position: [number, number, number];
  scale: number;
  phase: number;
  paused: boolean;
  key?: React.Key;
}) {
  const grpRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (paused || !grpRef.current) return;
    grpRef.current.rotation.z = Math.sin(clock.getElapsedTime() * 1.6 + phase) * 0.14;
  });

  return (
    <group ref={grpRef} position={position} scale={scale}>
      {[
        {x: 0, h: 2.3, r: 0.16, c: '#2d9c67'},
        {x: -0.26, h: 1.75, r: 0.14, c: '#38b276'},
        {x: 0.28, h: 1.9, r: 0.14, c: '#248556'},
      ].map((stalk, idx) => (
        <mesh
          key={idx}
          position={[stalk.x, stalk.h * 0.5, idx * 0.08 - 0.08]}
          scale={[1, 1, 0.45]}
          castShadow>
          <capsuleGeometry args={[stalk.r, stalk.h - stalk.r * 2, 6, 8]} />
          <meshStandardMaterial color={stalk.c} roughness={0.78} />
        </mesh>
      ))}
    </group>
  );
}

/** Soft pastel reef coral cluster so vivid moving sea creatures remain focal. */
function CoralCluster({
  position,
  scale,
  color,
  yaw,
}: {
  position: [number, number, number];
  scale: number;
  color: string;
  yaw: number;
  key?: React.Key;
}) {
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.24, 0.72, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      <mesh
        position={[-0.32, 0.72, 0.1]}
        rotation={[0, 0, 0.45]}
        castShadow>
        <capsuleGeometry args={[0.17, 0.55, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
      <mesh
        position={[0.34, 0.66, -0.08]}
        rotation={[0, 0, -0.42]}
        castShadow>
        <capsuleGeometry args={[0.18, 0.52, 6, 10]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
    </group>
  );
}

/**
 * Scene 5 Backdrop: Bright, kid-friendly underwater reef with sandy seabed,
 * soft descending sunlight rays, coral clusters, swaying seaweed, and bubbles.
 */
export function OceanSeaBackdrop({paused}: SceneBackdropProps) {
  const sandTexture = useMemo(() => createSandTexture(), []);
  useEffect(() => () => sandTexture.dispose(), [sandTexture]);

  const raysRef = useRef<THREE.Group>(null);
  useFrame(({clock}) => {
    if (paused || !raysRef.current) return;
    raysRef.current.rotation.z =
      -0.18 + Math.sin(clock.getElapsedTime() * 0.55) * 0.05;
  });

  const seabedGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(100, 100, 40, 40);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = -pos.getY(i);
      const pathClear = Math.abs(z);
      let h = -0.02;
      if (pathClear > 2.2) {
        const blend = Math.min(1, (pathClear - 2.2) / 4.5);
        h +=
          (Math.sin(x * 0.2) * Math.cos(z * 0.18) * 0.9 +
            Math.sin(x * 0.1 + 1.0) * 0.65 +
            0.55) *
          blend;
        if (z < -4) h += Math.min(2.2, (-z - 4) * 0.1);
      }
      pos.setZ(i, h);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => () => seabedGeom.dispose(), [seabedGeom]);

  const {corals, seaweeds, rocks} = useMemo(() => {
    const rng = createSeededRandom(5591);
    // Soft pale pastel coral shades so the bright target creature always stands out clearly
    const coralShades = ['#fde2d8', '#f5e1fd', '#fef3c7', '#e2e8f0'];

    const coralCoords: Array<[number, number]> = [
      [-5.6, -3.6],
      [-2.6, -4.4],
      [0.8, -4.8],
      [3.9, -4.1],
      [6.4, -3.4],
      [-6.8, 2.5],
      [6.6, 2.6],
    ];

    const seaweedCoords: Array<[number, number]> = [
      [-4.2, -4.6],
      [-1.1, -5.2],
      [2.4, -4.9],
      [5.2, -4.4],
      [-7.4, -2.5],
      [7.4, -2.4],
    ];

    const rockCoords: Array<[number, number, number]> = [
      [-4.8, -3.8, 1.15],
      [-0.4, -4.9, 1.3],
      [4.5, -4.3, 1.1],
      [-6.2, 2.2, 0.85],
      [5.9, 2.4, 0.9],
    ];

    return {
      corals: coralCoords.map(([x, z], i) => ({
        id: i,
        x,
        z,
        scale: 0.9 + rng() * 0.45,
        yaw: rng() * Math.PI * 2,
        color: coralShades[i % coralShades.length],
      })),
      seaweeds: seaweedCoords.map(([x, z], i) => ({
        id: i,
        x,
        z,
        scale: 0.85 + rng() * 0.4,
        phase: rng() * Math.PI * 2,
      })),
      rocks: rockCoords.map(([x, z, s], i) => ({id: i, x, z, s})),
    };
  }, []);

  return (
    <group>
      {/* Soft Shimmering Sunlight Rays from the Ocean Surface */}
      <group ref={raysRef} position={[0, 7.5, -7]} rotation={[0, 0, -0.18]}>
        {[-5.2, -1.8, 1.6, 5.0].map((rx, idx) => (
          <mesh key={idx} position={[rx, 0, 0]}>
            <cylinderGeometry args={[0.55, 1.8, 16, 10, 1, true]} />
            <meshBasicMaterial
              color="#d8f8ff"
              transparent
              opacity={0.14}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      <UnderwaterBubbles paused={paused} />

      {/* Rapier Fixed Seabed Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[50, 0.5, 50]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Sandy Rippled Seabed */}
      <mesh
        geometry={seabedGeom}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <meshStandardMaterial map={sandTexture} roughness={0.92} metalness={0} />
      </mesh>

      {/* Rounded Reef Rocks */}
      {rocks.map((rk) => (
        <mesh
          key={rk.id}
          position={[rk.x, 0.25 * rk.s, rk.z]}
          scale={[1.3 * rk.s, 0.72 * rk.s, 1.0 * rk.s]}
          castShadow
          receiveShadow>
          <dodecahedronGeometry args={[0.85, 1]} />
          <meshStandardMaterial color="#b8c4cc" roughness={0.88} flatShading />
        </mesh>
      ))}

      {/* Soft Pastel Coral Clusters */}
      {corals.map((c) => (
        <CoralCluster
          key={c.id}
          position={[c.x, 0, c.z]}
          scale={c.scale}
          color={c.color}
          yaw={c.yaw}
        />
      ))}

      {/* Swaying Seaweed Fronds */}
      {seaweeds.map((sw) => (
        <SeaweedCluster
          key={sw.id}
          position={[sw.x, 0, sw.z]}
          scale={sw.scale}
          phase={sw.phase}
          paused={paused}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Sea Creatures & Mini Submarine (Authored Facing -Z)
// ============================================================================

/** Cheerful 3D Toy Fish with swishing tail & fluttering fins (faces -Z). */
function ToyFishMesh({
  colorHex,
  accentHex,
  lightHex,
  tailRef,
  leftFinRef,
  rightFinRef,
}: {
  colorHex: string;
  accentHex: string;
  lightHex: string;
  tailRef: React.RefObject<THREE.Group | null>;
  leftFinRef: React.RefObject<THREE.Group | null>;
  rightFinRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.18}>
      {/* Plump Dynamic-Color Fish Body */}
      <mesh scale={[0.68, 0.92, 1.32]} castShadow>
        <sphereGeometry args={[0.92, 18, 16]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.28}
          metalness={0.06}
        />
      </mesh>
      {/* Decorative Stripe Band */}
      <mesh position={[0, 0, -0.05]} scale={[0.72, 0.94, 0.34]}>
        <sphereGeometry args={[0.92, 16, 12]} />
        <meshStandardMaterial color={lightHex} roughness={0.34} />
      </mesh>
      {/* Top Dorsal Fin */}
      <mesh position={[0, 0.92, 0.1]} rotation={[-0.25, 0, 0]} castShadow>
        <boxGeometry args={[0.14, 0.56, 0.92]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
      {/* Cute Fish Lips (-Z Front) */}
      <mesh position={[0, -0.1, -1.24]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.065, 8, 16]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Big Friendly Googly Eyes */}
      <mesh position={[-0.44, 0.24, -0.78]}>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.44, 0.24, -0.78]}>
        <sphereGeometry args={[0.2, 12, 12]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.53, 0.24, -0.88]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.53, 0.24, -0.88]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>

      {/* Swishing Tail Fin (+Z Back) */}
      <group ref={tailRef} position={[0, 0, 1.12]}>
        <mesh
          position={[0, 0.24, 0.45]}
          rotation={[0.45, 0, 0]}
          scale={[0.18, 0.72, 0.7]}
          castShadow>
          <sphereGeometry args={[0.68, 12, 10]} />
          <meshStandardMaterial color={accentHex} roughness={0.34} />
        </mesh>
        <mesh
          position={[0, -0.24, 0.45]}
          rotation={[-0.45, 0, 0]}
          scale={[0.18, 0.72, 0.7]}
          castShadow>
          <sphereGeometry args={[0.68, 12, 10]} />
          <meshStandardMaterial color={accentHex} roughness={0.34} />
        </mesh>
      </group>

      {/* Fluttering Side Pectoral Fins */}
      <group ref={leftFinRef} position={[-0.62, -0.1, -0.18]}>
        <mesh
          position={[-0.36, 0, 0.14]}
          rotation={[0, 0.35, -0.25]}
          scale={[0.68, 0.14, 0.48]}
          castShadow>
          <sphereGeometry args={[0.55, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.35} />
        </mesh>
      </group>
      <group ref={rightFinRef} position={[0.62, -0.1, -0.18]}>
        <mesh
          position={[0.36, 0, 0.14]}
          rotation={[0, -0.35, 0.25]}
          scale={[0.68, 0.14, 0.48]}
          castShadow>
          <sphereGeometry args={[0.55, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

/** Playful 3D Toy Crab scuttling on the seabed (bottom of legs at y = 0). */
function ToyCrabMesh({
  colorHex,
  accentHex,
  leftClawRef,
  rightClawRef,
}: {
  colorHex: string;
  accentHex: string;
  leftClawRef: React.RefObject<THREE.Group | null>;
  rightClawRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.12}>
      {/* Wide Chunky Dynamic-Color Crab Shell */}
      <mesh position={[0, 0.85, 0]} scale={[1.38, 0.72, 1.02]} castShadow>
        <sphereGeometry args={[0.92, 18, 14]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.32}
          metalness={0.06}
        />
      </mesh>
      {/* Cute Eyestalks */}
      <mesh position={[-0.4, 1.46, 0.48]} rotation={[0.18, 0, 0.12]}>
        <cylinderGeometry args={[0.07, 0.08, 0.48, 8]} />
        <meshStandardMaterial color={accentHex} />
      </mesh>
      <mesh position={[0.4, 1.46, 0.48]} rotation={[0.18, 0, -0.12]}>
        <cylinderGeometry args={[0.07, 0.08, 0.48, 8]} />
        <meshStandardMaterial color={accentHex} />
      </mesh>
      <mesh position={[-0.44, 1.72, 0.54]}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.44, 1.72, 0.54]}>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.44, 1.72, 0.7]}>
        <sphereGeometry args={[0.09, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.44, 1.72, 0.7]}>
        <sphereGeometry args={[0.09, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>

      {/* Waving Big Front Claws */}
      <group ref={leftClawRef} position={[-1.02, 1.05, 0.58]}>
        <mesh position={[-0.3, 0.22, 0.25]} rotation={[0, 0, 0.45]} castShadow>
          <capsuleGeometry args={[0.14, 0.42, 6, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.35} />
        </mesh>
        <mesh position={[-0.48, 0.54, 0.4]} scale={[1.05, 0.85, 0.72]} castShadow>
          <sphereGeometry args={[0.38, 12, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.3} />
        </mesh>
      </group>
      <group ref={rightClawRef} position={[1.02, 1.05, 0.58]}>
        <mesh position={[0.3, 0.22, 0.25]} rotation={[0, 0, -0.45]} castShadow>
          <capsuleGeometry args={[0.14, 0.42, 6, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.35} />
        </mesh>
        <mesh position={[0.48, 0.54, 0.4]} scale={[1.05, 0.85, 0.72]} castShadow>
          <sphereGeometry args={[0.38, 12, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.3} />
        </mesh>
      </group>

      {/* 6 Cute Walking Legs Touching Ground at y = 0 */}
      {[-0.48, 0, 0.48].map((lz, i) => (
        <React.Fragment key={i}>
          <mesh
            position={[-1.12, 0.38, lz]}
            rotation={[0, 0, -0.42]}
            castShadow>
            <capsuleGeometry args={[0.1, 0.64, 6, 8]} />
            <meshStandardMaterial color={accentHex} roughness={0.38} />
          </mesh>
          <mesh
            position={[1.12, 0.38, lz]}
            rotation={[0, 0, 0.42]}
            castShadow>
            <capsuleGeometry args={[0.1, 0.64, 6, 8]} />
            <meshStandardMaterial color={accentHex} roughness={0.38} />
          </mesh>
        </React.Fragment>
      ))}
    </group>
  );
}

/** Playful Chunky 3D Mini Submarine with spinning propeller (faces -Z). */
function ToySubmarineMesh({
  colorHex,
  accentHex,
  propRef,
}: {
  colorHex: string;
  accentHex: string;
  propRef: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group scale={1.08}>
      {/* Main Rounded Dynamic-Color Hull */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <capsuleGeometry args={[0.88, 1.72, 12, 20]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>
      {/* Accent Hull Ring */}
      <mesh position={[0, 0, -0.35]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.89, 0.08, 10, 24]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Conning Tower & Periscope */}
      <mesh position={[0, 0.98, -0.15]} castShadow>
        <cylinderGeometry args={[0.42, 0.52, 0.68, 14]} />
        <meshStandardMaterial color={colorHex} roughness={0.32} />
      </mesh>
      <mesh position={[0, 1.52, -0.15]} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 0.6, 10]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.3} metalness={0.3} />
      </mesh>
      <mesh
        position={[0, 1.78, -0.32]}
        rotation={[Math.PI / 2, 0, 0]}
        castShadow>
        <cylinderGeometry args={[0.11, 0.09, 0.38, 10]} />
        <meshStandardMaterial color={accentHex} roughness={0.35} />
      </mesh>
      {/* Front Glass Dome Viewport (-Z) */}
      <mesh position={[0, 0.04, -1.62]}>
        <sphereGeometry args={[0.48, 14, 14]} />
        <meshStandardMaterial
          color="#e0f2fe"
          emissive="#bae6fd"
          emissiveIntensity={0.25}
          roughness={0.12}
          metalness={0.2}
        />
      </mesh>
      {/* Side Brass-Rimmed Portholes */}
      {[-0.45, 0.45].map((pz, idx) => (
        <React.Fragment key={idx}>
          <mesh position={[0.86, 0.12, pz]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[0.24, 0.06, 8, 16]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.3} metalness={0.35} />
          </mesh>
          <mesh position={[0.85, 0.12, pz]} rotation={[0, Math.PI / 2, 0]}>
            <circleGeometry args={[0.21, 14]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fde047"
              emissiveIntensity={0.35}
            />
          </mesh>
          <mesh position={[-0.86, 0.12, pz]} rotation={[0, -Math.PI / 2, 0]}>
            <torusGeometry args={[0.24, 0.06, 8, 16]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.3} metalness={0.35} />
          </mesh>
          <mesh position={[-0.85, 0.12, pz]} rotation={[0, -Math.PI / 2, 0]}>
            <circleGeometry args={[0.21, 14]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fde047"
              emissiveIntensity={0.35}
            />
          </mesh>
        </React.Fragment>
      ))}
      {/* Tail Dive Fins */}
      <mesh position={[0, 0, 1.32]} castShadow>
        <boxGeometry args={[1.65, 0.12, 0.42]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0, 1.32]} castShadow>
        <boxGeometry args={[0.12, 1.38, 0.42]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>
      {/* Spinning Rear Propeller (+Z) */}
      <group ref={propRef} position={[0, 0, 1.82]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.24, 10]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.3} metalness={0.4} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.92, 0.16, 0.06]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.35} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.16, 0.92, 0.06]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Animated sea creature / mini submarine controller for Ocean & Sea Creatures.
 */
export function OceanSeaSubject({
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
  const leftFinRef = useRef<THREE.Group | null>(null);
  const rightFinRef = useRef<THREE.Group | null>(null);
  const propRef = useRef<THREE.Group | null>(null);
  const bubbleTrailRef = useRef<THREE.InstancedMesh>(null);

  const trailBubbles = useRef(
    Array.from({length: 10}, (_, i) => ({
      age: i / 10,
      x: 0,
      y: -10,
      z: 0,
    })),
  );

  useFrame(({clock}, delta) => {
    const root = rootRef.current;
    if (!root || paused) return;

    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (roundPhase === 'QUESTION' && !revealMode) {
      root.visible = false;
      if (bubbleTrailRef.current) bubbleTrailRef.current.visible = false;
      return;
    }

    root.visible = true;

    // Creature-specific secondary animations
    if (subjectId === 'fish') {
      if (tailRef.current) tailRef.current.rotation.y = Math.sin(t * 12) * 0.45;
      if (leftFinRef.current) leftFinRef.current.rotation.y = Math.sin(t * 9) * 0.3;
      if (rightFinRef.current) rightFinRef.current.rotation.y = -Math.sin(t * 9) * 0.3;
    } else if (subjectId === 'crab') {
      if (leftFinRef.current) leftFinRef.current.rotation.z = Math.sin(t * 8) * 0.28;
      if (rightFinRef.current) rightFinRef.current.rotation.z = -Math.sin(t * 8) * 0.28;
    } else if (subjectId === 'submarine') {
      if (propRef.current) propRef.current.rotation.z += dt * 16;
    }

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 7));
      const baseY = subjectId === 'crab' ? 0.04 : 1.9;
      const bounceY = isCorrectFeedback
        ? baseY + Math.abs(Math.sin(t * 7)) * 0.28
        : baseY + Math.sin(t * 3.2) * 0.08;
      root.position.y = THREE.MathUtils.lerp(root.position.y, bounceY, Math.min(1, dt * 7));
      root.position.z = THREE.MathUtils.lerp(root.position.z, 0.3, Math.min(1, dt * 7));
      const showcaseYaw =
        subjectId === 'crab'
          ? Math.sin(t * 1.5) * 0.22
          : direction === 1
            ? -Math.PI / 2 + 0.35
            : Math.PI / 2 - 0.35;
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, showcaseYaw, Math.min(1, dt * 6));
      root.rotation.z = 0;
      if (bubbleTrailRef.current) bubbleTrailRef.current.visible = false;
      return;
    }

    // OBSERVE phase
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 19.0;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    if (subjectId === 'crab') {
      // Crab scuttles sideways across the sandy floor, facing viewer with bouncy hops!
      root.position.set(x, 0.04 + Math.abs(Math.sin(t * 12)) * 0.1, 0.45);
      root.rotation.y = Math.sin(t * 6) * 0.08;
      root.rotation.z = Math.sin(t * 12) * 0.06;
    } else {
      const swimY =
        subjectId === 'fish'
          ? 2.0 + Math.sin(p * Math.PI * 3) * 0.45
          : 1.95 + Math.sin(p * Math.PI * 2) * 0.3;
      root.position.set(x, swimY, 0.15);
      root.rotation.y = direction === 1 ? -Math.PI / 2 : Math.PI / 2;
      root.rotation.z = Math.sin(t * 4) * 0.04;
    }

    // Cute rising bubble trail behind the swimming subject
    if (bubbleTrailRef.current) {
      bubbleTrailRef.current.visible = true;
      const items = trailBubbles.current;
      for (let i = 0; i < items.length; i++) {
        const b = items[i];
        b.age += dt * 1.3;
        if (b.age >= 1) {
          b.age = 0;
          b.x = x - direction * (subjectId === 'crab' ? 0.2 : 1.5);
          b.y = root.position.y + (subjectId === 'crab' ? 1.1 : 0.1);
          b.z = root.position.z;
        } else {
          b.y += dt * 1.45;
          b.x += Math.sin(t * 4 + i) * dt * 0.3;
        }
        const s = Math.sin(b.age * Math.PI) * 0.18;
        _dummy.position.set(b.x, b.y, b.z);
        _dummy.scale.setScalar(Math.max(0.001, s));
        _dummy.updateMatrix();
        bubbleTrailRef.current.setMatrixAt(i, _dummy.matrix);
      }
      bubbleTrailRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[-9.5 * direction, 1.8, 0]}>
        {subjectId === 'crab' ? (
          <ToyCrabMesh
            colorHex={colorHex}
            accentHex={accentHex}
            leftClawRef={leftFinRef}
            rightClawRef={rightFinRef}
          />
        ) : subjectId === 'submarine' ? (
          <ToySubmarineMesh
            colorHex={colorHex}
            accentHex={accentHex}
            propRef={propRef}
          />
        ) : (
          <ToyFishMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
            tailRef={tailRef}
            leftFinRef={leftFinRef}
            rightFinRef={rightFinRef}
          />
        )}
      </group>

      <instancedMesh ref={bubbleTrailRef} args={[undefined, undefined, 10]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          color="#e0faff"
          transparent
          opacity={0.7}
          roughness={0.15}
        />
      </instancedMesh>
    </group>
  );
}

/** Registered Scene Theme #5: Ocean & Sea Creatures. */
export const OCEAN_SEA_SCENE: SceneThemeDefinition = {
  id: 'ocean-sea',
  name: 'Ocean & Sea',
  subtitle: 'Sunny Coral Reef',
  skyColor: '#4cc9f0',
  fogColor: '#48bfe3',
  hemiSkyColor: '#bae6fd',
  hemiGroundColor: '#f3d8a7',
  // Exclude blue & teal so sea creatures and mini submarines stand out vividly against aqua water
  excludedTargetColorIds: ['blue', 'teal'],
  subjects: [
    {
      id: 'fish',
      label: 'Fish',
      questionPrompt: 'What color was the Fish?',
    },
    {
      id: 'crab',
      label: 'Crab',
      questionPrompt: 'What color was the Crab?',
    },
    {
      id: 'submarine',
      label: 'Submarine',
      questionPrompt: 'What color was the Submarine?',
    },
  ],
  BackdropComponent: OceanSeaBackdrop,
  SubjectComponent: OceanSeaSubject,
};
