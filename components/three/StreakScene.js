"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { canvasProps } from "@/components/three/useScene3D";
import { GlbModel } from "@/components/three/GlbModel";

const GOLD = "#f5b83d";

function starShape(outer, inner, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

/** Procedural gold medal: coin, raised rim, star and ribbon. */
function Medal() {
  const star = useMemo(
    () =>
      new THREE.ExtrudeGeometry(starShape(0.5, 0.22), {
        depth: 0.07,
        bevelEnabled: true,
        bevelSize: 0.015,
        bevelThickness: 0.015,
        bevelSegments: 2,
      }),
    [],
  );
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1, 1, 0.16, 64]} />
        <meshStandardMaterial
          color={GOLD}
          emissive="#7a4d00"
          emissiveIntensity={0.7}
          metalness={0.8}
          roughness={0.28}
        />
      </mesh>
      <mesh rotation={[0, 0, 0]} position={[0, 0, 0.08]}>
        <torusGeometry args={[0.86, 0.045, 16, 80]} />
        <meshStandardMaterial
          color="#ffd978"
          emissive="#8a5a00"
          emissiveIntensity={0.6}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      <mesh rotation={[0, 0, 0]} position={[0, 0, -0.08]}>
        <torusGeometry args={[0.86, 0.045, 16, 80]} />
        <meshStandardMaterial
          color="#ffd978"
          emissive="#8a5a00"
          emissiveIntensity={0.6}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>
      <mesh geometry={star} position={[0, 0, 0.075]}>
        <meshStandardMaterial color="#ff5a36" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh geometry={star} position={[0, 0, -0.145]} rotation={[0, Math.PI, 0]}>
        <meshStandardMaterial color="#ff5a36" metalness={0.6} roughness={0.3} />
      </mesh>
      {/* ribbon */}
      <mesh position={[-0.28, 1.3, 0]} rotation={[0, 0, 0.32]}>
        <boxGeometry args={[0.36, 0.9, 0.04]} />
        <meshStandardMaterial color="#0d5c46" roughness={0.7} />
      </mesh>
      <mesh position={[0.28, 1.3, 0]} rotation={[0, 0, -0.32]}>
        <boxGeometry args={[0.36, 0.9, 0.04]} />
        <meshStandardMaterial color="#0a221a" roughness={0.7} />
      </mesh>
    </group>
  );
}

/** Confetti: small coloured squares that fall, spin and respawn at the top. */
// Small seeded generator: same confetti every time, and no impure calls while rendering.
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Confetti({ count, reduced }) {
  const mesh = useRef(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const parts = useMemo(() => {
    const rand = seeded(7);
    return Array.from({ length: count }, () => ({
      x: (rand() - 0.5) * 6,
      y: rand() * 6 - 1,
      z: (rand() - 0.5) * 3 - 1,
      speed: 0.6 + rand() * 0.9,
      spin: 1 + rand() * 3,
      phase: rand() * 6,
      color: ["#ff5a36", "#a7f3d0", "#f5b83d", "#ffb49e", "#ffffff"][Math.floor(rand() * 5)],
    }));
  }, [count]);
  const colors = useMemo(() => {
    const c = new Float32Array(count * 3);
    const tmp = new THREE.Color();
    parts.forEach((p, i) => tmp.set(p.color).toArray(c, i * 3));
    return c;
  }, [parts, count]);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const t = reduced ? 1 : clock.elapsedTime;
    parts.forEach((p, i) => {
      const y = 3.2 - (((t * p.speed + p.phase) % 6) + 0);
      dummy.position.set(p.x + Math.sin(t * p.spin + p.phase) * 0.15, y, p.z);
      dummy.rotation.set(t * p.spin, t * p.spin * 0.7, 0);
      dummy.scale.setScalar(0.07);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1.6]}>
        <instancedBufferAttribute attach="attributes-color" args={[colors, 3]} />
      </planeGeometry>
      <meshBasicMaterial vertexColors side={THREE.DoubleSide} toneMapped={false} />
    </instancedMesh>
  );
}

export default function StreakScene({ low = false, reduced = false, modelUrl }) {
  return (
    <Canvas {...canvasProps(low)} frameloop={reduced ? "demand" : "always"} style={{ touchAction: "none" }}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[3, 4, 5]} intensity={2} />
      <Suspense fallback={null}>
        {/* self-contained reflections: no HDR file to download */}
        <Environment resolution={128}>
          <Lightformer form="rect" intensity={10} position={[0, 3, 3]} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={2} color="#a7f3d0" position={[-4, 0, 2]} scale={[2, 5, 1]} />
          <Lightformer form="rect" intensity={2} color="#ff5a36" position={[4, 0, 2]} scale={[2, 5, 1]} />
        </Environment>
        <group position={[0, -0.3, 0]} scale={0.95}>
          {modelUrl ? <GlbModel url={modelUrl} /> : <Medal />}
        </group>
        <Confetti count={low ? 50 : 110} reduced={reduced} />
      </Suspense>
      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        enableZoom={false}
        enablePan={false}
        autoRotate={!reduced}
        autoRotateSpeed={2.2}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={(Math.PI * 2) / 3}
      />
    </Canvas>
  );
}
