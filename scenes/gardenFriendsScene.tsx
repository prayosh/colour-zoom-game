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

/** Memoized procedural garden meadow texture with soft sunlit grass blades. */
function createGardenGrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = createSeededRandom(309);
    ctx.fillStyle = '#5ac452';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 6500; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const s = 1 + rng() * 3;
      const r = rng();
      ctx.fillStyle = r < 0.35 ? '#6fd464' : r < 0.7 ? '#4aa844' : '#80e272';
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

/** Soft horizon haze cylinder matching the sunlit garden sky. */
function GardenHazeWall({color = '#d2f1ff'}: {color?: string}) {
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
      <cylinderGeometry args={[46, 46, 22, 36, 1, true]} />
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

/** Blooming garden flower with soft pastel petals so the vivid flying friend pops. */
function GardenFlower({
  position,
  scale,
  yaw,
  petalColor,
  tall,
}: {
  position: [number, number, number];
  scale: number;
  yaw: number;
  petalColor: string;
  tall: boolean;
  key?: React.Key;
}) {
  const stemH = tall ? 0.72 : 0.48;
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, stemH * 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, stemH, 6]} />
        <meshStandardMaterial color="#2f9e44" roughness={0.8} />
      </mesh>
      <mesh position={[0.12, stemH * 0.42, 0]} rotation={[0, 0, -0.55]}>
        <sphereGeometry args={[0.1, 6, 6]} />
        <meshStandardMaterial color="#40c057" roughness={0.8} />
      </mesh>
      <mesh position={[-0.12, stemH * 0.5, 0]} rotation={[0, 0, 0.55]}>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#40c057" roughness={0.8} />
      </mesh>
      <group position={[0, stemH + 0.04, 0]} rotation={[0.2, 0, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.11, 8, 8]} />
          <meshStandardMaterial color="#fde047" roughness={0.45} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((idx) => {
          const a = (idx / 6) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16]}
              scale={[1, 0.45, 1]}
              castShadow>
              <sphereGeometry args={[0.095, 7, 7]} />
              <meshStandardMaterial color={petalColor} roughness={0.55} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/** Sunlit drifting pollen sparkles inside the garden. */
function SunlitPollen({paused}: {paused: boolean}) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const specks = useMemo(() => {
    const rng = createSeededRandom(551);
    return Array.from({length: 20}, () => ({
      x: (rng() - 0.5) * 14,
      y: 0.7 + rng() * 3.8,
      z: -4 + rng() * 6,
      phase: rng() * Math.PI * 2,
      speed: 0.4 + rng() * 0.5,
    }));
  }, []);

  useFrame(({clock}) => {
    const mesh = meshRef.current;
    if (!mesh || paused) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < specks.length; i++) {
      const s = specks[i];
      _dummy.position.set(
        s.x + Math.sin(t * s.speed + s.phase) * 0.55,
        s.y + Math.cos(t * (s.speed * 0.8) + s.phase) * 0.3,
        s.z,
      );
      _dummy.scale.setScalar(0.045 + Math.sin(t * 2 + s.phase) * 0.015);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, 20]}>
      <sphereGeometry args={[1, 6, 6]} />
      <meshBasicMaterial color="#fef9c3" transparent opacity={0.75} />
    </instancedMesh>
  );
}

/**
 * Scene 2 Backdrop: Bright 3D sunlit garden with grass, stepping-stone path,
 * leafy bushes, garden hedge arch, blooming flowers, and gentle sunbeams.
 */
export function GardenFriendsBackdrop({paused}: SceneBackdropProps) {
  const grassTexture = useMemo(() => createGardenGrassTexture(), []);
  useEffect(() => () => grassTexture.dispose(), [grassTexture]);

  const terrainGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(104, 104, 40, 40);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = -pos.getY(i);
      const centerDist = Math.hypot(x * 0.65, z);
      let h = -0.02;
      if (centerDist > 3.6) {
        const blend = Math.min(1, (centerDist - 3.6) / 6.0);
        h +=
          (Math.sin(x * 0.16) * Math.cos(z * 0.14) * 1.1 +
            Math.cos(x * 0.09) * 0.9 +
            0.85) *
          blend;
        if (z < -4) {
          h += Math.min(2.6, (-z - 4) * 0.11);
        }
      }
      const dist = Math.hypot(x, z);
      if (dist > 34) {
        const t = (dist - 34) / 20;
        h -= t * t * 6;
      }
      pos.setZ(i, h);
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useEffect(() => () => terrainGeom.dispose(), [terrainGeom]);

  const {bushes, flowers, stones} = useMemo(() => {
    const rng = createSeededRandom(4409);
    const bushGreens = ['#2f9e44', '#37b24d', '#40c057', '#2b8a3e'];
    const softPetals = ['#fffbeb', '#fef3c7', '#fce7f3', '#ede9fe', '#ffedd5'];

    const bushList = [
      {id: 0, x: -5.4, z: -4.2, s: 1.35, c: bushGreens[0]},
      {id: 1, x: -3.2, z: -4.8, s: 1.5, c: bushGreens[1]},
      {id: 2, x: -0.9, z: -5.2, s: 1.2, c: bushGreens[2]},
      {id: 3, x: 1.6, z: -5.1, s: 1.45, c: bushGreens[0]},
      {id: 4, x: 4.1, z: -4.6, s: 1.35, c: bushGreens[3]},
      {id: 5, x: 6.4, z: -4.0, s: 1.25, c: bushGreens[1]},
      {id: 6, x: -7.5, z: -2.2, s: 1.4, c: bushGreens[2]},
      {id: 7, x: 7.4, z: -2.1, s: 1.4, c: bushGreens[0]},
      {id: 8, x: -6.0, z: 2.8, s: 1.1, c: bushGreens[1]},
      {id: 9, x: 6.2, z: 2.9, s: 1.15, c: bushGreens[2]},
    ];

    const flowerList: Array<{
      id: number;
      x: number;
      z: number;
      scale: number;
      yaw: number;
      petalColor: string;
      tall: boolean;
    }> = [];

    for (let i = 0; i < 46; i++) {
      const band = i % 3;
      const x = -8.5 + (i / 45) * 17 + (rng() - 0.5) * 0.9;
      const z =
        band === 0
          ? -3.4 + rng() * 1.4
          : band === 1
            ? -1.6 + rng() * 1.8
            : 1.6 + rng() * 2.0;
      flowerList.push({
        id: i,
        x,
        z,
        scale: 0.9 + rng() * 0.45,
        yaw: rng() * Math.PI * 2,
        petalColor: softPetals[Math.floor(rng() * softPetals.length)],
        tall: band === 0 || rng() > 0.55,
      });
    }

    const stoneList = [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2].map((sx, idx) => ({
      id: idx,
      x: sx,
      z: 0.7 + Math.sin(sx * 0.6) * 0.45,
      r: 0.46 + (idx % 2) * 0.08,
    }));

    return {bushes: bushList, flowers: flowerList, stones: stoneList};
  }, []);

  return (
    <group>
      <GardenHazeWall color="#d2f1ff" />
      <SunlitPollen paused={paused} />

      {/* Warm Garden Sun */}
      <group position={[6.2, 11.2, -23]}>
        <mesh>
          <sphereGeometry args={[1.65, 18, 18]} />
          <meshBasicMaterial color="#fef08a" fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[2.3, 18, 18]} />
          <meshBasicMaterial
            color="#fef9c3"
            transparent
            opacity={0.35}
            fog={false}
          />
        </mesh>
      </group>

      {/* Rapier Fixed Ground */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[52, 0.5, 52]} position={[0, -0.5, 0]} />
      </RigidBody>

      {/* Lush Garden Lawn */}
      <mesh
        geometry={terrainGeom}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <meshStandardMaterial
          map={grassTexture}
          roughness={0.9}
          metalness={0}
        />
      </mesh>

      {/* Cream Garden Stepping Stones */}
      {stones.map((st) => (
        <mesh
          key={st.id}
          position={[st.x, 0.04, st.z]}
          receiveShadow
          castShadow>
          <cylinderGeometry args={[st.r, st.r * 1.08, 0.08, 12]} />
          <meshStandardMaterial color="#f5ebe0" roughness={0.85} />
        </mesh>
      ))}

      {/* Charming White Garden Trellis Arch in Background */}
      <group position={[0, 0, -5.8]}>
        <mesh position={[-1.9, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 3.6, 0.24]} />
          <meshStandardMaterial color="#fff8eb" roughness={0.65} />
        </mesh>
        <mesh position={[1.9, 1.8, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.24, 3.6, 0.24]} />
          <meshStandardMaterial color="#fff8eb" roughness={0.65} />
        </mesh>
        <mesh position={[0, 3.55, 0]} castShadow>
          <boxGeometry args={[4.4, 0.28, 0.36]} />
          <meshStandardMaterial color="#fff8eb" roughness={0.65} />
        </mesh>
        <mesh position={[0, 3.82, 0]} castShadow>
          <boxGeometry args={[3.9, 0.16, 0.28]} />
          <meshStandardMaterial color="#f1e4d1" roughness={0.7} />
        </mesh>
      </group>

      {/* Rounded Leafy Garden Bushes */}
      {bushes.map((b) => (
        <group
          key={b.id}
          position={[b.x, 0, b.z]}
          scale={[b.s * 1.15, b.s * 0.9, b.s]}>
          <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.85, 1]} />
            <meshStandardMaterial color={b.c} roughness={0.82} flatShading />
          </mesh>
          <mesh position={[-0.58, 0.45, 0.2]} castShadow>
            <dodecahedronGeometry args={[0.58, 1]} />
            <meshStandardMaterial color={b.c} roughness={0.82} flatShading />
          </mesh>
          <mesh position={[0.56, 0.48, -0.15]} castShadow>
            <dodecahedronGeometry args={[0.6, 1]} />
            <meshStandardMaterial color={b.c} roughness={0.82} flatShading />
          </mesh>
        </group>
      ))}

      {/* Blooming 3D Garden Flowers */}
      {flowers.map((f) => (
        <GardenFlower
          key={f.id}
          position={[f.x, 0, f.z]}
          scale={f.scale}
          yaw={f.yaw}
          petalColor={f.petalColor}
          tall={f.tall}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Flying Friends (Authored Facing -Z)
// ============================================================================

/** Stylized 3D Butterfly with large flapping dynamic-color wings (faces -Z). */
function ToyButterflyMesh({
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
    <group scale={1.15}>
      {/* Cozy Dark Plush Body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[0.17, 0.95, 8, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </mesh>
      {/* Cute Round Head (-Z front) */}
      <mesh position={[0, 0.08, -0.68]} castShadow>
        <sphereGeometry args={[0.24, 12, 12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      {/* Friendly Eyes */}
      <mesh position={[-0.12, 0.14, -0.87]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.12, 0.14, -0.87]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.12, 0.14, -0.92]}>
        <sphereGeometry args={[0.032, 6, 6]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.12, 0.14, -0.92]}>
        <sphereGeometry args={[0.032, 6, 6]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Cute Antennae */}
      <mesh position={[-0.12, 0.36, -0.8]} rotation={[0.45, 0, 0.35]}>
        <cylinderGeometry args={[0.02, 0.02, 0.42, 6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[0.12, 0.36, -0.8]} rotation={[0.45, 0, -0.35]}>
        <cylinderGeometry args={[0.02, 0.02, 0.42, 6]} />
        <meshStandardMaterial color="#1e293b" />
      </mesh>
      <mesh position={[-0.22, 0.55, -0.9]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color={colorHex} roughness={0.35} />
      </mesh>
      <mesh position={[0.22, 0.55, -0.9]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color={colorHex} roughness={0.35} />
      </mesh>

      {/* LEFT WING PIVOT (Prominent Dynamic Target Color) */}
      <group ref={leftWingRef} position={[-0.14, 0.05, 0]}>
        {/* Upper Forewing */}
        <mesh
          position={[-0.86, 0.08, -0.34]}
          scale={[1.05, 0.12, 0.82]}
          castShadow>
          <sphereGeometry args={[0.88, 16, 12]} />
          <meshStandardMaterial
            color={colorHex}
            roughness={0.32}
            metalness={0.05}
          />
        </mesh>
        {/* Forewing Accent Spot */}
        <mesh position={[-0.92, 0.19, -0.34]} scale={[1, 0.14, 1]}>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshStandardMaterial color={lightHex} roughness={0.35} />
        </mesh>
        <mesh position={[-0.92, -0.02, -0.34]} scale={[1, 0.14, 1]}>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshStandardMaterial color={lightHex} roughness={0.35} />
        </mesh>
        {/* Lower Hindwing */}
        <mesh
          position={[-0.64, 0.04, 0.46]}
          scale={[0.88, 0.12, 0.85]}
          castShadow>
          <sphereGeometry args={[0.68, 14, 10]} />
          <meshStandardMaterial
            color={colorHex}
            roughness={0.32}
            metalness={0.05}
          />
        </mesh>
        {/* Hindwing Trim Spot */}
        <mesh position={[-0.68, 0.13, 0.48]} scale={[1, 0.14, 1]}>
          <sphereGeometry args={[0.25, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.38} />
        </mesh>
      </group>

      {/* RIGHT WING PIVOT (Prominent Dynamic Target Color) */}
      <group ref={rightWingRef} position={[0.14, 0.05, 0]}>
        {/* Upper Forewing */}
        <mesh
          position={[0.86, 0.08, -0.34]}
          scale={[1.05, 0.12, 0.82]}
          castShadow>
          <sphereGeometry args={[0.88, 16, 12]} />
          <meshStandardMaterial
            color={colorHex}
            roughness={0.32}
            metalness={0.05}
          />
        </mesh>
        {/* Forewing Accent Spot */}
        <mesh position={[0.92, 0.19, -0.34]} scale={[1, 0.14, 1]}>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshStandardMaterial color={lightHex} roughness={0.35} />
        </mesh>
        <mesh position={[0.92, -0.02, -0.34]} scale={[1, 0.14, 1]}>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshStandardMaterial color={lightHex} roughness={0.35} />
        </mesh>
        {/* Lower Hindwing */}
        <mesh
          position={[0.64, 0.04, 0.46]}
          scale={[0.88, 0.12, 0.85]}
          castShadow>
          <sphereGeometry args={[0.68, 14, 10]} />
          <meshStandardMaterial
            color={colorHex}
            roughness={0.32}
            metalness={0.05}
          />
        </mesh>
        {/* Hindwing Trim Spot */}
        <mesh position={[0.68, 0.13, 0.48]} scale={[1, 0.14, 1]}>
          <sphereGeometry args={[0.25, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.38} />
        </mesh>
      </group>
    </group>
  );
}

/** Stylized Chubby 3D Songbird with flapping wings (faces -Z). */
function ToyBirdMesh({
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
    <group scale={1.18}>
      {/* Plump Dynamic-Color Body */}
      <mesh scale={[0.86, 0.82, 1.18]} castShadow>
        <sphereGeometry args={[0.78, 16, 14]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.34}
          metalness={0.05}
        />
      </mesh>
      {/* Soft Belly Highlight */}
      <mesh position={[0, -0.22, -0.18]} scale={[0.65, 0.56, 0.82]}>
        <sphereGeometry args={[0.66, 12, 10]} />
        <meshStandardMaterial color={lightHex} roughness={0.45} />
      </mesh>
      {/* Cute Round Head (-Z front) */}
      <mesh position={[0, 0.44, -0.64]} castShadow>
        <sphereGeometry args={[0.48, 14, 12]} />
        <meshStandardMaterial
          color={colorHex}
          roughness={0.34}
          metalness={0.05}
        />
      </mesh>
      {/* Playful Crest Tuft */}
      <mesh position={[0, 0.94, -0.56]} rotation={[-0.35, 0, 0]} castShadow>
        <coneGeometry args={[0.16, 0.36, 7]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Warm Golden Beak (-Z) */}
      <mesh position={[0, 0.38, -1.24]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
        <coneGeometry args={[0.16, 0.46, 8]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.38} />
      </mesh>
      {/* Cheerful Eyes */}
      <mesh position={[-0.24, 0.54, -0.98]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.24, 0.54, -0.98]}>
        <sphereGeometry args={[0.1, 10, 10]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[-0.25, 0.54, -1.06]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0.25, 0.54, -1.06]}>
        <sphereGeometry args={[0.055, 8, 8]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      {/* Fan Tail (+Z back) */}
      <mesh position={[0, 0.14, 0.96]} rotation={[0.35, 0, 0]} castShadow>
        <boxGeometry args={[0.64, 0.1, 0.68]} />
        <meshStandardMaterial color={accentHex} roughness={0.38} />
      </mesh>

      {/* Left Flapping Wing */}
      <group ref={leftWingRef} position={[-0.6, 0.12, -0.05]}>
        <mesh
          position={[-0.58, 0, 0.05]}
          scale={[1.15, 0.16, 0.62]}
          castShadow>
          <sphereGeometry args={[0.58, 12, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.34} />
        </mesh>
        <mesh position={[-0.85, 0, 0.12]} scale={[0.7, 0.14, 0.46]}>
          <sphereGeometry args={[0.42, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.4} />
        </mesh>
      </group>

      {/* Right Flapping Wing */}
      <group ref={rightWingRef} position={[0.6, 0.12, -0.05]}>
        <mesh
          position={[0.58, 0, 0.05]}
          scale={[1.15, 0.16, 0.62]}
          castShadow>
          <sphereGeometry args={[0.58, 12, 10]} />
          <meshStandardMaterial color={colorHex} roughness={0.34} />
        </mesh>
        <mesh position={[0.85, 0, 0.12]} scale={[0.7, 0.14, 0.46]}>
          <sphereGeometry args={[0.42, 10, 8]} />
          <meshStandardMaterial color={accentHex} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Animated butterfly/bird flight controller for the Garden & Flying Friends scene.
 */
export function GardenFriendsSubject({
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
  const trailRef = useRef<THREE.InstancedMesh>(null);

  const trailState = useRef(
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
      if (trailRef.current) trailRef.current.visible = false;
      return;
    }

    root.visible = true;

    // Wing flapping math
    const isButterfly = subjectId === 'butterfly';
    const flapSpeed = isButterfly ? 13 : 16;
    const flapAngle = isButterfly
      ? Math.sin(t * flapSpeed) * 0.72 + 0.18
      : Math.sin(t * flapSpeed) * 0.62;

    if (leftWingRef.current) leftWingRef.current.rotation.z = -flapAngle;
    if (rightWingRef.current) rightWingRef.current.rotation.z = flapAngle;

    if (revealMode) {
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 7));
      const hoverY = isCorrectFeedback
        ? 2.15 + Math.abs(Math.sin(t * 7)) * 0.32
        : 2.05 + Math.sin(t * 3.5) * 0.12;
      root.position.y = THREE.MathUtils.lerp(root.position.y, hoverY, Math.min(1, dt * 7));
      root.position.z = THREE.MathUtils.lerp(root.position.z, 0.35, Math.min(1, dt * 7));
      // Angle butterfly slightly toward camera so full wings display clearly
      const showcaseYaw = isButterfly
        ? Math.sin(t * 1.4) * 0.35
        : direction === 1
          ? -Math.PI / 2 + 0.55
          : Math.PI / 2 - 0.55;
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, showcaseYaw, Math.min(1, dt * 6));
      root.rotation.x = THREE.MathUtils.lerp(
        root.rotation.x,
        isButterfly ? 0.55 : 0.08,
        Math.min(1, dt * 6),
      );
      root.rotation.z = 0;
      if (trailRef.current) trailRef.current.visible = false;
      return;
    }

    // OBSERVE phase: smooth graceful flight arc across the garden
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 18.5;
    const x = direction * (-span * 0.5 + span * showcaseProgress);
    const y = 2.15 + Math.sin(p * Math.PI * 3) * 0.45;
    const z = Math.cos(p * Math.PI * 2) * 0.65;

    root.position.set(x, y, z);
    // Authored facing -Z: -PI/2 flies right (+X), +PI/2 flies left (-X)
    root.rotation.y = direction === 1 ? -Math.PI / 2 : Math.PI / 2;
    // Tilt slightly toward viewer so butterfly wings and bird silhouette are super vivid
    root.rotation.z = direction === 1 ? 0.28 : -0.28;
    root.rotation.x = Math.cos(p * Math.PI * 3) * 0.16;

    // Gentle magical sparkle trail
    if (trailRef.current) {
      trailRef.current.visible = true;
      const items = trailState.current;
      for (let i = 0; i < items.length; i++) {
        const pt = items[i];
        pt.age += dt * 1.6;
        if (pt.age >= 1) {
          pt.age = 0;
          pt.x = x - direction * 0.7;
          pt.y = y + (i % 2 === 0 ? 0.1 : -0.1);
          pt.z = z;
        } else {
          pt.y += dt * 0.22;
        }
        const s = Math.sin(pt.age * Math.PI) * 0.12;
        _dummy.position.set(pt.x, pt.y, pt.z);
        _dummy.scale.setScalar(Math.max(0.001, s));
        _dummy.updateMatrix();
        trailRef.current.setMatrixAt(i, _dummy.matrix);
      }
      trailRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[-9.5 * direction, 2.2, 0]}>
        {subjectId === 'bird' ? (
          <ToyBirdMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
            leftWingRef={leftWingRef}
            rightWingRef={rightWingRef}
          />
        ) : (
          <ToyButterflyMesh
            colorHex={colorHex}
            accentHex={accentHex}
            lightHex={lightHex}
            leftWingRef={leftWingRef}
            rightWingRef={rightWingRef}
          />
        )}
      </group>

      <instancedMesh ref={trailRef} args={[undefined, undefined, 10]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          color={lightHex}
          emissive={colorHex}
          emissiveIntensity={0.35}
          transparent
          opacity={0.75}
        />
      </instancedMesh>
    </group>
  );
}

/** Registered Scene Theme #2: Garden & Flying Friends. */
export const GARDEN_FRIENDS_SCENE: SceneThemeDefinition = {
  id: 'garden-friends',
  name: 'Garden & Friends',
  subtitle: 'Sunny Flower Meadow',
  skyColor: '#d2f1ff',
  fogColor: '#d2f1ff',
  hemiSkyColor: '#a5f3fc',
  hemiGroundColor: '#5cb85c',
  // Exclude green/teal so flying friends pop crisply against the lush garden greenery
  excludedTargetColorIds: ['green', 'teal'],
  subjects: [
    {
      id: 'butterfly',
      label: 'Butterfly',
      questionPrompt: 'What color was the Butterfly?',
    },
    {
      id: 'bird',
      label: 'Bird',
      questionPrompt: 'What color was the Bird?',
    },
  ],
  BackdropComponent: GardenFriendsBackdrop,
  SubjectComponent: GardenFriendsSubject,
};
