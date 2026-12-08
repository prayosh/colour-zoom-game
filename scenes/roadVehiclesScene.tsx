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
const _tempColor = new THREE.Color();

/** Creates a procedural canvas texture safely memoized at mount. */
function createProceduralTexture(
  generator: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  size = 512,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    generator(ctx, size, size);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Atmospheric horizon fade cylinder matching sky and fog seamlessly. */
function HazeWall({
  radius = 48,
  height = 20,
  color = '#bce6ff',
}: {
  radius?: number;
  height?: number;
  color?: string;
}) {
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
    <mesh position={[0, height * 0.35, 0]}>
      <cylinderGeometry args={[radius, radius, height, 40, 1, true]} />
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

interface TreePlacement {
  id: number;
  x: number;
  z: number;
  scale: number;
  yaw: number;
  kind: 'oak' | 'pine';
  tint: string;
}

interface FlowerPlacement {
  id: number;
  x: number;
  z: number;
  scale: number;
  yaw: number;
  petalColor: string;
}

interface CloudPlacement {
  id: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  speed: number;
}

/** Stylized chunky toy broadleaf oak tree resting cleanly at y = 0. */
function ToyOakTree({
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
  const shadeLight = useMemo(() => {
    return '#' + _tempColor.set(tint).offsetHSL(0.01, 0.04, 0.07).getHexString();
  }, [tint]);
  const shadeDark = useMemo(() => {
    return '#' + _tempColor.set(tint).offsetHSL(-0.01, 0, -0.06).getHexString();
  }, [tint]);

  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {/* Trunk resting at y = 0 */}
      <mesh position={[0, 0.9, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.32, 1.8, 8]} />
        <meshStandardMaterial color="#8b5a2b" roughness={0.85} />
      </mesh>
      {/* Rounded toy canopy cluster */}
      <mesh position={[0, 2.25, 0]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color={tint} roughness={0.78} flatShading />
      </mesh>
      <mesh position={[-0.78, 1.9, 0.25]} castShadow>
        <dodecahedronGeometry args={[0.78, 1]} />
        <meshStandardMaterial color={shadeDark} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.75, 1.95, -0.2]} castShadow>
        <dodecahedronGeometry args={[0.76, 1]} />
        <meshStandardMaterial color={shadeDark} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0.05, 2.95, 0.1]} castShadow>
        <dodecahedronGeometry args={[0.82, 1]} />
        <meshStandardMaterial color={shadeLight} roughness={0.76} flatShading />
      </mesh>
    </group>
  );
}

/** Stylized chunky toy pine tree resting cleanly at y = 0. */
function ToyPineTree({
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
  const shadeLight = useMemo(() => {
    return '#' + _tempColor.set(tint).offsetHSL(0.01, 0.03, 0.08).getHexString();
  }, [tint]);

  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.16, 0.26, 1.5, 7]} />
        <meshStandardMaterial color="#7c4d27" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.15, 1.6, 7]} />
        <meshStandardMaterial color={tint} roughness={0.8} flatShading />
      </mesh>
      <mesh position={[0, 2.65, 0]} castShadow>
        <coneGeometry args={[0.9, 1.45, 7]} />
        <meshStandardMaterial color={shadeLight} roughness={0.78} flatShading />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <coneGeometry args={[0.62, 1.2, 7]} />
        <meshStandardMaterial color={shadeLight} roughness={0.75} flatShading />
      </mesh>
    </group>
  );
}

/** Charming 3D toy flower with stem, leaves, 5 soft petals, and sunny center. */
function ToyFlower({
  position,
  scale,
  yaw,
  petalColor,
}: {
  position: [number, number, number];
  scale: number;
  yaw: number;
  petalColor: string;
  key?: React.Key;
}) {
  return (
    <group position={position} rotation={[0, yaw, 0]} scale={scale}>
      {/* Stem */}
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 0.48, 6]} />
        <meshStandardMaterial color="#2e8b3c" roughness={0.8} />
      </mesh>
      {/* Two cute leaves */}
      <mesh position={[0.1, 0.16, 0]} rotation={[0, 0, -0.6]}>
        <sphereGeometry args={[0.09, 6, 6]} />
        <meshStandardMaterial color="#3da34d" roughness={0.8} />
      </mesh>
      <mesh position={[-0.1, 0.2, 0]} rotation={[0, 0, 0.6]}>
        <sphereGeometry args={[0.08, 6, 6]} />
        <meshStandardMaterial color="#3da34d" roughness={0.8} />
      </mesh>
      {/* Flower bloom head */}
      <group position={[0, 0.5, 0]} rotation={[0.25, 0, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#fde047" roughness={0.45} />
        </mesh>
        {[0, 1, 2, 3, 4].map((idx) => {
          const a = (idx / 5) * Math.PI * 2;
          return (
            <mesh
              key={idx}
              position={[Math.cos(a) * 0.13, 0, Math.sin(a) * 0.13]}
              scale={[1, 0.45, 1]}
              castShadow>
              <sphereGeometry args={[0.085, 7, 7]} />
              <meshStandardMaterial color={petalColor} roughness={0.55} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

/** Fluffy floating 3D toy clouds & warm sun in the sky. */
function SkyDecor({paused}: {paused: boolean}) {
  const cloudsRef = useRef<Array<THREE.Group | null>>([]);
  const sunRef = useRef<THREE.Group>(null);

  const clouds = useMemo<CloudPlacement[]>(
    () => [
      {id: 0, x: -9, y: 9.8, z: -16, scale: 1.25, speed: 0.35},
      {id: 1, x: 2.5, y: 11.2, z: -20, scale: 1.5, speed: 0.28},
      {id: 2, x: 11, y: 9.4, z: -15, scale: 1.1, speed: 0.4},
      {id: 3, x: -3.5, y: 8.6, z: -13, scale: 0.95, speed: 0.32},
    ],
    [],
  );

  useFrame(({clock}, delta) => {
    if (paused) return;
    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    for (let i = 0; i < clouds.length; i++) {
      const grp = cloudsRef.current[i];
      if (!grp) continue;
      grp.position.x += clouds[i].speed * dt;
      if (grp.position.x > 18) grp.position.x = -18;
      grp.position.y = clouds[i].y + Math.sin(t * 0.8 + i * 1.7) * 0.15;
    }

    if (sunRef.current) {
      sunRef.current.rotation.z = t * 0.15;
    }
  });

  return (
    <group>
      {/* Cheerful Toy Sun */}
      <group ref={sunRef} position={[-6.5, 11.5, -24]}>
        <mesh>
          <sphereGeometry args={[1.7, 20, 20]} />
          <meshBasicMaterial color="#fde047" fog={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[2.2, 20, 20]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={0.32}
            fog={false}
          />
        </mesh>
      </group>

      {/* Fluffy 3D Clouds */}
      {clouds.map((c, idx) => (
        <group
          key={c.id}
          ref={(el) => {
            cloudsRef.current[idx] = el;
          }}
          position={[c.x, c.y, c.z]}
          scale={c.scale}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.0, 12, 12]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
          <mesh position={[-0.95, -0.15, 0.1]}>
            <sphereGeometry args={[0.75, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
          <mesh position={[0.95, -0.1, -0.05]}>
            <sphereGeometry args={[0.8, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
          <mesh position={[0.25, 0.45, 0.15]}>
            <sphereGeometry args={[0.7, 10, 10]} />
            <meshStandardMaterial color="#ffffff" roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/**
 * Road & Vehicles 3D Backdrop Diorama.
 * Features undulating meadow hills, paved toy road with curbs & lane lines,
 * white picket fences, 3D trees, blooming 3D flowers, drifting clouds, and
 * Rapier fixed ground/boundary colliders.
 */
export function RoadVehiclesBackdrop({paused}: SceneBackdropProps) {
  // Procedural grass texture
  const grassTexture = useMemo(() => {
    return createProceduralTexture(
      (ctx, w, h) => {
        const rng = createSeededRandom(101);
        ctx.fillStyle = '#5bbf4e';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 6000; i++) {
          const x = rng() * w;
          const y = rng() * h;
          const sz = 1 + rng() * 3;
          const r = rng();
          ctx.fillStyle =
            r < 0.35 ? '#6dd15c' : r < 0.7 ? '#4aa73e' : '#7ae067';
          ctx.fillRect(x, y, sz, sz);
        }
        ctx.strokeStyle = '#7de66a';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 320; i++) {
          const x = rng() * w;
          const y = rng() * h;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + (rng() - 0.5) * 5, y - 5 - rng() * 8);
          ctx.stroke();
        }
      },
      512,
      10,
      10,
    );
  }, []);

  // Procedural asphalt road texture with crisp white edge stripes & center dashes
  const roadTexture = useMemo(() => {
    return createProceduralTexture(
      (ctx, w, h) => {
        const rng = createSeededRandom(202);
        ctx.fillStyle = '#475569';
        ctx.fillRect(0, 0, w, h);
        for (let i = 0; i < 5000; i++) {
          const x = rng() * w;
          const y = rng() * h;
          const shade = rng() > 0.5 ? '#526278' : '#3b485b';
          ctx.fillStyle = shade;
          ctx.fillRect(x, y, 2, 2);
        }
        // Crisp white edge shoulders
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(0, 14, w, 12);
        ctx.fillRect(0, h - 26, w, 12);
        // Warm sunny dashed center line
        ctx.fillStyle = '#fde68a';
        const dashW = w * 0.42;
        ctx.fillRect(w * 0.08, h * 0.5 - 10, dashW, 20);
        ctx.fillRect(w * 0.58, h * 0.5 - 10, dashW * 0.85, 20);
      },
      512,
      12,
      1,
    );
  }, []);

  useEffect(() => {
    return () => {
      grassTexture.dispose();
      roadTexture.dispose();
    };
  }, [grassTexture, roadTexture]);

  // Undulating meadow terrain (flat along the road corridor, gentle rolling hills outside)
  const terrainGeom = useMemo(() => {
    const geom = new THREE.PlaneGeometry(110, 110, 44, 44);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = -pos.getY(i); // Plane rotates -PI/2 on X, so local +Y maps to world -Z
      const roadClear = Math.abs(z);
      let h = -0.05;
      if (roadClear > 3.2) {
        const blend = Math.min(1, (roadClear - 3.2) / 5.5);
        const hills =
          (Math.sin(x * 0.14) * Math.cos(z * 0.12) * 1.45 +
            Math.sin(x * 0.07 + 1.2) * 1.15 +
            1.1) *
          blend;
        // Raise distant back hills slightly for warm diorama framing
        const backLift = z < -5 ? Math.min(3.0, (-z - 5) * 0.12) : 0;
        h += hills + backLift;
      }
      // Smooth outer skirt downward so ground melts into horizon haze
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

  // Deterministic seeded placement of 3D trees & 3D flowers flanking the road
  const {trees, flowers, shrubs, fencePosts} = useMemo(() => {
    const rng = createSeededRandom(7731);
    const treeList: TreePlacement[] = [];
    const flowerList: FlowerPlacement[] = [];
    const shrubList: Array<{
      id: number;
      x: number;
      z: number;
      scale: number;
      tint: string;
    }> = [];

    const oakGreens = ['#34a853', '#43b649', '#2e9e4b', '#52c453'];
    const pineGreens = ['#238748', '#2a9652', '#1f7a42'];
    // Soft pastel blossom colors so flowers add joyful charm without competing with the vivid vehicle
    const blossomColors = ['#fffbeb', '#fef08a', '#fbcfe8', '#ddd6fe', '#fed7aa'];

    const sampleHillY = (x: number, z: number): number => {
      const roadClear = Math.abs(z);
      if (roadClear <= 3.2) return 0;
      const blend = Math.min(1, (roadClear - 3.2) / 5.5);
      const hills =
        (Math.sin(x * 0.14) * Math.cos(z * 0.12) * 1.45 +
          Math.sin(x * 0.07 + 1.2) * 1.15 +
          1.1) *
        blend;
      const backLift = z < -5 ? Math.min(3.0, (-z - 5) * 0.12) : 0;
      return -0.05 + hills + backLift;
    };

    // Trees lining the back meadow behind the road (clearly visible in portrait framing)
    const backTreeCoords: Array<[number, number, 'oak' | 'pine']> = [
      [-6.8, -5.2, 'oak'],
      [-3.7, -5.6, 'pine'],
      [-0.8, -6.2, 'oak'],
      [2.5, -5.4, 'oak'],
      [5.6, -5.9, 'pine'],
      [8.4, -5.2, 'oak'],
      [-9.5, -7.8, 'pine'],
      [-5.4, -9.2, 'oak'],
      [-1.9, -10.5, 'pine'],
      [1.8, -9.8, 'pine'],
      [5.1, -9.4, 'oak'],
      [9.4, -8.5, 'pine'],
      [-12.5, -5.5, 'oak'],
      [12.2, -6.0, 'oak'],
      [-8.5, 4.4, 'oak'],
      [8.2, 4.5, 'oak'],
      [-11.5, 5.2, 'pine'],
      [11.4, 5.1, 'pine'],
    ];

    backTreeCoords.forEach(([tx, tz, kind], i) => {
      const x = tx + (rng() - 0.5) * 0.6;
      const z = tz + (rng() - 0.5) * 0.5;
      treeList.push({
        id: i,
        x,
        z,
        scale: 0.78 + rng() * 0.36,
        yaw: rng() * Math.PI * 2,
        kind,
        tint:
          kind === 'oak'
            ? oakGreens[Math.floor(rng() * oakGreens.length)]
            : pineGreens[Math.floor(rng() * pineGreens.length)],
      });
    });

    // Blooming 3D flowers along BOTH road verges (rich color & toy detail!)
    for (let i = 0; i < 38; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -11.5 + (i / 37) * 23 + (rng() - 0.5) * 0.8;
      // Keep foreground middle slightly lower/clearer so vehicle is never blocked
      const z =
        side === -1
          ? -2.75 - rng() * 1.15
          : 2.75 + rng() * (Math.abs(x) < 2.2 ? 0.45 : 1.05);
      flowerList.push({
        id: i,
        x,
        z,
        scale: 0.85 + rng() * 0.4,
        yaw: rng() * Math.PI * 2,
        petalColor: blossomColors[Math.floor(rng() * blossomColors.length)],
      });
    }

    // Soft green bushes dotted along the back edge
    for (let i = 0; i < 12; i++) {
      const x = -10.5 + i * 1.95 + (rng() - 0.5) * 0.5;
      const z = -4.2 - rng() * 1.8;
      shrubList.push({
        id: i,
        x,
        z,
        scale: 0.65 + rng() * 0.45,
        tint: oakGreens[Math.floor(rng() * oakGreens.length)],
      });
    }

    // Wooden fence posts behind the north curb
    const posts: number[] = [];
    for (let fx = -14; fx <= 14; fx += 2.0) {
      posts.push(fx);
    }

    return {
      trees: treeList.map((t) => ({...t, y: Math.max(0, sampleHillY(t.x, t.z) - 0.08)})),
      flowers: flowerList.map((f) => ({...f, y: Math.max(0, sampleHillY(f.x, f.z))})),
      shrubs: shrubList.map((s) => ({...s, y: Math.max(0, sampleHillY(s.x, s.z))})),
      fencePosts: posts,
    };
  }, []);

  return (
    <group>
      {/* Horizon Atmospheric Haze Cylinder */}
      <HazeWall radius={48} height={22} color="#bce6ff" />

      {/* Sky Clouds & Sun */}
      <SkyDecor paused={paused} />

      {/* Solid Flat Rapier Ground & Invisible World Boundary Colliders */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[55, 0.5, 55]} position={[0, -0.5, 0]} />
        <CuboidCollider args={[55, 10, 1]} position={[0, 5, -55]} />
        <CuboidCollider args={[55, 10, 1]} position={[0, 5, 55]} />
        <CuboidCollider args={[1, 10, 55]} position={[-55, 5, 0]} />
        <CuboidCollider args={[1, 10, 55]} position={[55, 5, 0]} />
      </RigidBody>

      {/* Undulating Grass Meadow Terrain */}
      <mesh
        geometry={terrainGeom}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow>
        <meshStandardMaterial
          map={grassTexture}
          roughness={0.92}
          metalness={0}
        />
      </mesh>

      {/* Toy Paved Road Strip (cleanly raised just above meadow floor at y = 0.01) */}
      <mesh position={[0, 0.01, 0]} receiveShadow>
        <boxGeometry args={[64, 0.04, 4.1]} />
        <meshStandardMaterial
          map={roadTexture}
          roughness={0.85}
          metalness={0.02}
        />
      </mesh>

      {/* Raised Light-Grey Toy Sidewalks / Curbs along Both Sides */}
      <mesh position={[0, 0.09, -2.35]} receiveShadow castShadow>
        <boxGeometry args={[64, 0.18, 0.65]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.82} />
      </mesh>
      <mesh position={[0, 0.09, 2.35]} receiveShadow castShadow>
        <boxGeometry args={[64, 0.18, 0.65]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.82} />
      </mesh>

      {/* Cute White Toy Picket Fence behind the Road */}
      <group position={[0, 0, -3.75]}>
        <mesh position={[0, 0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[28, 0.09, 0.08]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[28, 0.09, 0.08]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.7} />
        </mesh>
        {fencePosts.map((fx) => (
          <mesh key={fx} position={[fx, 0.38, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.14, 0.76, 0.14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.7} />
          </mesh>
        ))}
      </group>

      {/* 3D Trees Flanking the Road & Hills */}
      {trees.map((t) =>
        t.kind === 'oak' ? (
          <ToyOakTree
            key={t.id}
            position={[t.x, t.y, t.z]}
            scale={t.scale}
            yaw={t.yaw}
            tint={t.tint}
          />
        ) : (
          <ToyPineTree
            key={t.id}
            position={[t.x, t.y, t.z]}
            scale={t.scale}
            yaw={t.yaw}
            tint={t.tint}
          />
        ),
      )}

      {/* Soft Green Bushes */}
      {shrubs.map((s) => (
        <group
          key={s.id}
          position={[s.x, s.y, s.z]}
          scale={[s.scale * 1.15, s.scale * 0.85, s.scale]}>
          <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.55, 1]} />
            <meshStandardMaterial color={s.tint} roughness={0.85} flatShading />
          </mesh>
          <mesh position={[0.38, 0.25, 0.15]} castShadow>
            <dodecahedronGeometry args={[0.38, 1]} />
            <meshStandardMaterial color={s.tint} roughness={0.85} flatShading />
          </mesh>
        </group>
      ))}

      {/* Blooming 3D Wildflowers along Road Sides */}
      {flowers.map((f) => (
        <ToyFlower
          key={f.id}
          position={[f.x, f.y, f.z]}
          scale={f.scale}
          yaw={f.yaw}
          petalColor={f.petalColor}
        />
      ))}
    </group>
  );
}

// ============================================================================
// Dynamically Colored 3D Toy Vehicles (Authored Facing -Z, Wheels Touch y = 0)
// ============================================================================

const WHEEL_RADIUS = 0.42;

/** Reusable spinning toy wheel aligned so its bottom sits at local y = 0. */
function ToyWheel({
  position,
  wheelRef,
}: {
  position: [number, number, number];
  wheelRef: (el: THREE.Group | null) => void;
}) {
  return (
    <group position={position} ref={wheelRef}>
      {/* Rubber tire */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[WHEEL_RADIUS, WHEEL_RADIUS, 0.28, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} />
      </mesh>
      {/* Bright toy hubcap */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[WHEEL_RADIUS * 0.56, WHEEL_RADIUS * 0.56, 0.31, 12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.35} metalness={0.2} />
      </mesh>
      {/* Cross spoke so wheel spin is visibly joyful */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.33, WHEEL_RADIUS * 0.85, 0.08]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Playful rounded 3D Toy Car (faces -Z, bottom of wheels at y = 0). */
function ToyCarMesh({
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
      {/* Lower chunky chassis body */}
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.85, 0.68, 3.35]} />
        <meshStandardMaterial color={colorHex} roughness={0.34} metalness={0.08} />
      </mesh>
      {/* Rounded front nose hood */}
      <mesh position={[0, 0.78, -1.68]} scale={[1, 0.85, 0.55]} castShadow>
        <sphereGeometry args={[0.92, 14, 10]} />
        <meshStandardMaterial color={colorHex} roughness={0.34} metalness={0.08} />
      </mesh>
      {/* Upper cabin roof */}
      <mesh position={[0, 1.44, 0.16]} castShadow receiveShadow>
        <boxGeometry args={[1.56, 0.68, 1.82]} />
        <meshStandardMaterial color={colorHex} roughness={0.34} metalness={0.08} />
      </mesh>
      {/* Decorative accent stripe */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[1.9, 0.14, 2.85]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Front & rear windshields */}
      <mesh position={[0, 1.42, -0.76]} rotation={[-0.18, 0, 0]}>
        <boxGeometry args={[1.38, 0.5, 0.06]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.42, 1.08]} rotation={[0.16, 0, 0]}>
        <boxGeometry args={[1.36, 0.48, 0.06]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      {/* Side windows */}
      <mesh position={[0.79, 1.44, 0.16]}>
        <boxGeometry args={[0.04, 0.46, 1.44]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      <mesh position={[-0.79, 1.44, 0.16]}>
        <boxGeometry args={[0.04, 0.46, 1.44]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      {/* Bumpers */}
      <mesh position={[0, 0.46, -1.86]} castShadow>
        <boxGeometry args={[1.76, 0.2, 0.24]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.46, 1.72]} castShadow>
        <boxGeometry args={[1.78, 0.2, 0.22]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.3} />
      </mesh>
      {/* Headlights (-Z front) */}
      <mesh position={[-0.58, 0.84, -1.96]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.45}
        />
      </mesh>
      <mesh position={[0.58, 0.84, -1.96]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* Taillights (+Z back) */}
      <mesh position={[-0.6, 0.82, 1.69]}>
        <boxGeometry args={[0.3, 0.16, 0.08]} />
        <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0.6, 0.82, 1.69]}>
        <boxGeometry args={[0.3, 0.16, 0.08]} />
        <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={0.3} />
      </mesh>
      {/* 4 Spinning Wheels resting at y = 0 */}
      <ToyWheel position={[-0.95, WHEEL_RADIUS, -1.0]} wheelRef={setWheelRef(0)} />
      <ToyWheel position={[0.95, WHEEL_RADIUS, -1.0]} wheelRef={setWheelRef(1)} />
      <ToyWheel position={[-0.95, WHEEL_RADIUS, 1.0]} wheelRef={setWheelRef(2)} />
      <ToyWheel position={[0.95, WHEEL_RADIUS, 1.0]} wheelRef={setWheelRef(3)} />
    </group>
  );
}

/** Friendly chunky 3D Toy Bus (faces -Z, bottom of wheels at y = 0). */
function ToyBusMesh({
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
      {/* Tall boxy bus body */}
      <mesh position={[0, 1.24, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.95, 1.6, 4.35]} />
        <meshStandardMaterial color={colorHex} roughness={0.35} metalness={0.08} />
      </mesh>
      {/* Rounded roof cap */}
      <mesh position={[0, 2.08, 0]} castShadow>
        <boxGeometry args={[1.76, 0.18, 4.05]} />
        <meshStandardMaterial color={accentHex} roughness={0.4} />
      </mesh>
      {/* Side stripe */}
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[2.0, 0.16, 4.38]} />
        <meshStandardMaterial color={accentHex} roughness={0.42} />
      </mesh>
      {/* Front windshield (-Z) */}
      <mesh position={[0, 1.48, -2.19]}>
        <boxGeometry args={[1.66, 0.72, 0.05]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      {/* Side windows row (4 crisp windows each side) */}
      {[-1.32, -0.44, 0.44, 1.32].map((wz, i) => (
        <React.Fragment key={i}>
          <mesh position={[0.99, 1.5, wz]}>
            <boxGeometry args={[0.04, 0.62, 0.68]} />
            <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
          </mesh>
          <mesh position={[-0.99, 1.5, wz]}>
            <boxGeometry args={[0.04, 0.62, 0.68]} />
            <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
          </mesh>
        </React.Fragment>
      ))}
      {/* Bumpers */}
      <mesh position={[0, 0.48, -2.24]} castShadow>
        <boxGeometry args={[1.96, 0.22, 0.2]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.48, 2.24]} castShadow>
        <boxGeometry args={[1.96, 0.22, 0.2]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.3} />
      </mesh>
      {/* Headlights (-Z) */}
      <mesh position={[-0.64, 0.84, -2.2]}>
        <sphereGeometry args={[0.15, 10, 10]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.64, 0.84, -2.2]}>
        <sphereGeometry args={[0.15, 10, 10]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.45} />
      </mesh>
      {/* Taillights (+Z) */}
      <mesh position={[-0.68, 0.86, 2.19]}>
        <boxGeometry args={[0.28, 0.18, 0.06]} />
        <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0.68, 0.86, 2.19]}>
        <boxGeometry args={[0.28, 0.18, 0.06]} />
        <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={0.3} />
      </mesh>
      {/* 4 Spinning Wheels resting at y = 0 */}
      <ToyWheel position={[-0.98, WHEEL_RADIUS, -1.35]} wheelRef={setWheelRef(0)} />
      <ToyWheel position={[0.98, WHEEL_RADIUS, -1.35]} wheelRef={setWheelRef(1)} />
      <ToyWheel position={[-0.98, WHEEL_RADIUS, 1.35]} wheelRef={setWheelRef(2)} />
      <ToyWheel position={[0.98, WHEEL_RADIUS, 1.35]} wheelRef={setWheelRef(3)} />
    </group>
  );
}

/** Playful 3D Toy Cargo Truck (faces -Z, bottom of wheels at y = 0). */
function ToyTruckMesh({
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
      {/* Lower flatbed chassis */}
      <mesh position={[0, 0.62, 0.1]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 0.36, 4.1]} />
        <meshStandardMaterial color="#334155" roughness={0.7} />
      </mesh>
      {/* Front Cab (-Z) painted in dynamic color */}
      <mesh position={[0, 1.28, -1.22]} castShadow receiveShadow>
        <boxGeometry args={[1.84, 1.22, 1.48]} />
        <meshStandardMaterial color={colorHex} roughness={0.34} metalness={0.08} />
      </mesh>
      {/* Hood nose (-Z) */}
      <mesh position={[0, 0.96, -2.06]} castShadow>
        <boxGeometry args={[1.76, 0.6, 0.45]} />
        <meshStandardMaterial color={colorHex} roughness={0.34} metalness={0.08} />
      </mesh>
      {/* Big Cargo Box (+Z) painted boldly in dynamic color so the color is unmistakable */}
      <mesh position={[0, 1.56, 0.88]} castShadow receiveShadow>
        <boxGeometry args={[1.96, 1.54, 2.48]} />
        <meshStandardMaterial color={colorHex} roughness={0.36} metalness={0.06} />
      </mesh>
      {/* Accent trim band on cargo box */}
      <mesh position={[0, 1.56, 0.88]}>
        <boxGeometry args={[2.0, 0.2, 2.5]} />
        <meshStandardMaterial color={accentHex} roughness={0.42} />
      </mesh>
      {/* Front windshield & side cab windows */}
      <mesh position={[0, 1.48, -1.97]}>
        <boxGeometry args={[1.52, 0.56, 0.05]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      <mesh position={[0.93, 1.48, -1.24]}>
        <boxGeometry args={[0.04, 0.5, 0.95]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      <mesh position={[-0.93, 1.48, -1.24]}>
        <boxGeometry args={[0.04, 0.5, 0.95]} />
        <meshStandardMaterial color="#bae6fd" roughness={0.14} metalness={0.25} />
      </mesh>
      {/* Grille & bumper */}
      <mesh position={[0, 0.92, -2.3]}>
        <boxGeometry args={[1.05, 0.36, 0.06]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.52, -2.32]} castShadow>
        <boxGeometry args={[1.92, 0.22, 0.22]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.3} />
      </mesh>
      {/* Headlights */}
      <mesh position={[-0.68, 0.96, -2.3]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.45} />
      </mesh>
      <mesh position={[0.68, 0.96, -2.3]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.45} />
      </mesh>
      {/* 4 Spinning Wheels resting at y = 0 */}
      <ToyWheel position={[-0.98, WHEEL_RADIUS, -1.3]} wheelRef={setWheelRef(0)} />
      <ToyWheel position={[0.98, WHEEL_RADIUS, -1.3]} wheelRef={setWheelRef(1)} />
      <ToyWheel position={[-0.98, WHEEL_RADIUS, 1.25]} wheelRef={setWheelRef(2)} />
      <ToyWheel position={[0.98, WHEEL_RADIUS, 1.25]} wheelRef={setWheelRef(3)} />
    </group>
  );
}

/**
 * Animated moving vehicle controller for the Road & Vehicles scene.
 * Drives smoothly across the road over the 3-5s observation window, hides
 * during the memory recall question, and rolls back to center-stage on feedback.
 */
export function RoadVehiclesSubject({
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
  const bodyBounceRef = useRef<THREE.Group>(null);
  const wheelRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  const puffsRef = useRef<THREE.InstancedMesh>(null);
  const lastXRef = useRef(0);
  const wheelAngleRef = useRef(0);

  const puffState = useRef(
    Array.from({length: 8}, (_, i) => ({
      age: i / 8,
      x: 0,
      y: -10,
      z: 0,
      driftY: 0.4 + (i % 3) * 0.15,
    })),
  );

  const setWheelRef = (index: number) => (el: THREE.Group | null) => {
    wheelRefs.current[index] = el;
  };

  useFrame(({clock}, delta) => {
    const root = rootRef.current;
    if (!root) return;
    if (paused) return;

    const dt = Math.min(delta, 0.1);
    const t = clock.getElapsedTime();

    if (roundPhase === 'QUESTION' && !revealMode) {
      root.visible = false;
      if (puffsRef.current) puffsRef.current.visible = false;
      return;
    }

    root.visible = true;

    if (revealMode) {
      // Gently glide to center stage and show off the matching color
      root.position.x = THREE.MathUtils.lerp(root.position.x, 0, Math.min(1, dt * 8));
      root.position.y = 0.03;
      root.position.z = THREE.MathUtils.lerp(root.position.z, 0.15, Math.min(1, dt * 8));
      const showcaseYaw = direction === 1 ? -Math.PI / 2 + 0.35 : Math.PI / 2 - 0.35;
      root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, showcaseYaw, Math.min(1, dt * 6));

      if (bodyBounceRef.current) {
        if (isCorrectFeedback) {
          bodyBounceRef.current.position.y = Math.abs(Math.sin(t * 7.5)) * 0.24;
          bodyBounceRef.current.rotation.z = Math.sin(t * 7.5) * 0.05;
        } else {
          bodyBounceRef.current.position.y = Math.sin(t * 3.5) * 0.03;
          bodyBounceRef.current.rotation.z = 0;
        }
      }
      if (puffsRef.current) puffsRef.current.visible = false;
      return;
    }

    // OBSERVE phase: showcase cruise across the road (-10.5 to +10.5)
    // Smooth velocity curve slows gently at center so the color is super clear!
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1);
    const showcaseProgress = p + 0.075 * Math.sin(p * Math.PI * 2);
    const span = 21.0;
    const x = direction * (-span * 0.5 + span * showcaseProgress);

    const dx = Math.abs(x - lastXRef.current);
    lastXRef.current = x;
    wheelAngleRef.current += dx / WHEEL_RADIUS;

    root.position.set(x, 0.03, direction === 1 ? 0.55 : -0.55);
    // Vehicle models face -Z; rotY = -PI/2 aims -Z toward +X (right), +PI/2 toward -X (left)
    root.rotation.y = direction === 1 ? -Math.PI / 2 : Math.PI / 2;

    // Spin all 4 wheels forward (around local X axis; negative rotation rolls -Z forward)
    for (let i = 0; i < 4; i++) {
      const w = wheelRefs.current[i];
      if (w) w.rotation.x = -wheelAngleRef.current;
    }

    // Playful toy engine bob
    if (bodyBounceRef.current) {
      bodyBounceRef.current.position.y = Math.abs(Math.sin(t * 14)) * 0.045;
      bodyBounceRef.current.rotation.z = Math.sin(t * 7) * 0.015;
    }

    // Cute exhaust puffs trailing behind the vehicle
    if (puffsRef.current) {
      puffsRef.current.visible = true;
      const tailX = x - direction * 2.05;
      const tailZ = root.position.z;
      const puffs = puffState.current;
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        pf.age += dt * 1.45;
        if (pf.age >= 1) {
          pf.age = 0;
          pf.x = tailX;
          pf.y = 0.45;
          pf.z = tailZ + (i % 2 === 0 ? 0.25 : -0.25);
        } else {
          pf.x -= direction * dt * 1.2;
          pf.y += pf.driftY * dt;
        }
        const s = Math.sin(pf.age * Math.PI) * 0.24;
        _dummy.position.set(pf.x, pf.y, pf.z);
        _dummy.scale.setScalar(Math.max(0.001, s));
        _dummy.updateMatrix();
        puffsRef.current.setMatrixAt(i, _dummy.matrix);
      }
      puffsRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <group ref={rootRef} position={[-10.5 * direction, 0.03, 0]}>
        <group ref={bodyBounceRef}>
          {subjectId === 'bus' ? (
            <ToyBusMesh
              colorHex={colorHex}
              accentHex={accentHex}
              setWheelRef={setWheelRef}
            />
          ) : subjectId === 'truck' ? (
            <ToyTruckMesh
              colorHex={colorHex}
              accentHex={accentHex}
              setWheelRef={setWheelRef}
            />
          ) : (
            <ToyCarMesh
              colorHex={colorHex}
              accentHex={accentHex}
              setWheelRef={setWheelRef}
            />
          )}
        </group>
      </group>

      {/* Cute white exhaust puffs */}
      <instancedMesh ref={puffsRef} args={[undefined, undefined, 8]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshStandardMaterial
          color="#ffffff"
          transparent
          opacity={0.7}
          roughness={0.95}
        />
      </instancedMesh>
    </group>
  );
}

/** Registered Scene Theme #1: Road & Vehicles. */
export const ROAD_VEHICLES_SCENE: SceneThemeDefinition = {
  id: 'road-vehicles',
  name: 'Road & Vehicles',
  subtitle: 'Sunny Toy Town',
  skyColor: '#bce6ff',
  fogColor: '#bce6ff',
  hemiSkyColor: '#7dd3fc',
  hemiGroundColor: '#6ea858',
  subjects: [
    {
      id: 'car',
      label: 'Car',
      questionPrompt: 'What color was the Car?',
    },
    {
      id: 'bus',
      label: 'Bus',
      questionPrompt: 'What color was the Bus?',
    },
    {
      id: 'truck',
      label: 'Truck',
      questionPrompt: 'What color was the Truck?',
    },
  ],
  BackdropComponent: RoadVehiclesBackdrop,
  SubjectComponent: RoadVehiclesSubject,
};
