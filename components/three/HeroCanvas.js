"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float } from "@react-three/drei";
import * as THREE from "three";
import { canvasProps } from "@/components/three/useScene3D";
import { GlbModel } from "@/components/three/GlbModel";

const MINT = "#a7f3d0";
const PAPER = "#f6f5f0";
const CORAL = "#ff5a36";

/** Procedural open book (used until a custom .glb is supplied). */
function Book() {
  return (
    <group rotation={[0.35, 0, 0]}>
      {/* cover */}
      <mesh position={[-0.74, -0.06, 0]} rotation={[0, 0, 0.16]}>
        <boxGeometry args={[1.5, 0.08, 2.05]} />
        <meshStandardMaterial color="#0d5c46" roughness={0.55} />
      </mesh>
      <mesh position={[0.74, -0.06, 0]} rotation={[0, 0, -0.16]}>
        <boxGeometry args={[1.5, 0.08, 2.05]} />
        <meshStandardMaterial color="#0d5c46" roughness={0.55} />
      </mesh>
      {/* pages */}
      <mesh position={[-0.72, 0.03, 0]} rotation={[0, 0, 0.16]}>
        <boxGeometry args={[1.4, 0.1, 1.92]} />
        <meshStandardMaterial color={PAPER} emissive={PAPER} emissiveIntensity={0.3} roughness={0.9} />
      </mesh>
      <mesh position={[0.72, 0.03, 0]} rotation={[0, 0, -0.16]}>
        <boxGeometry args={[1.4, 0.1, 1.92]} />
        <meshStandardMaterial color={PAPER} emissive={PAPER} emissiveIntensity={0.3} roughness={0.9} />
      </mesh>
      {/* ruled lines + a highlighted answer */}
      {[-0.6, -0.25, 0.1, 0.45].map((z) => (
        <group key={z}>
          <mesh position={[-0.72, 0.092, z]} rotation={[0, 0, 0.16]}>
            <boxGeometry args={[1.0, 0.008, 0.06]} />
            <meshStandardMaterial color="#c9ccc4" />
          </mesh>
          <mesh position={[0.72, 0.092, z]} rotation={[0, 0, -0.16]}>
            <boxGeometry args={[1.0, 0.008, 0.06]} />
            <meshStandardMaterial color="#c9ccc4" />
          </mesh>
        </group>
      ))}
      <mesh position={[0.72, 0.098, 0.78]} rotation={[0, 0, -0.16]}>
        <boxGeometry args={[0.8, 0.012, 0.16]} />
        <meshStandardMaterial color={MINT} emissive={MINT} emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

/** Orbiting topic nodes and radar rings above the book. */
function Constellation({ count, reduced }) {
  const group = useRef(null);
  const nodes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2;
        const r = 1.3 + (i % 3) * 0.28;
        return {
          pos: [Math.cos(a) * r, 1.15 + Math.sin(i * 1.7) * 0.35, Math.sin(a) * r],
          size: i % 3 === 0 ? 0.14 : 0.08,
          hot: i % 3 === 0,
        };
      }),
    [count],
  );
  useFrame((_, dt) => {
    if (group.current && !reduced) group.current.rotation.y += dt * 0.3;
  });
  return (
    <group ref={group} position={[0, 0.5, 0]}>
      {[1.35, 1.9].map((r, i) => (
        <mesh key={r} rotation={[Math.PI / 2 + i * 0.12, 0, i * 0.2]} position={[0, 0.65, 0]}>
          <torusGeometry args={[r, 0.008, 8, 96]} />
          <meshBasicMaterial color={i ? MINT : CORAL} transparent opacity={0.75} />
        </mesh>
      ))}
      {nodes.map((n, i) => (
        <mesh key={i} position={n.pos}>
          <sphereGeometry args={[n.size, 20, 20]} />
          <meshStandardMaterial
            color={n.hot ? CORAL : MINT}
            emissive={n.hot ? CORAL : MINT}
            emissiveIntensity={n.hot ? 1.6 : 0.8}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/** Tilts the whole scene a little toward the pointer (mouse parallax). */
function Rig({ children, reduced }) {
  const ref = useRef(null);
  useFrame((state, dt) => {
    if (!ref.current || reduced) return;
    const { x, y } = state.pointer;
    ref.current.rotation.y = THREE.MathUtils.damp(ref.current.rotation.y, x * 0.55, 3, dt);
    ref.current.rotation.x = THREE.MathUtils.damp(ref.current.rotation.x, -y * 0.25, 3, dt);
  });
  return <group ref={ref}>{children}</group>;
}

/**
 * Hero visual: a floating open book with a radar constellation.
 * Pass `modelUrl` (a .glb in /public/models) to replace the procedural book.
 */
export default function HeroCanvas({ active = true, low = false, reduced = false, modelUrl, onReady }) {
  return (
    <Canvas
      {...canvasProps(low)}
      camera={{ position: [0, 0.9, 7.2], fov: 38 }}
      frameloop={active ? (reduced ? "demand" : "always") : "never"}
      onCreated={() => onReady?.()}
      style={{ touchAction: "pan-y" }}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[3, 5, 4]} intensity={1.4} />
      <pointLight position={[0, 2.2, 2.4]} intensity={6} color={CORAL} />
      <Suspense fallback={null}>
        <Rig reduced={reduced}>
          <Float speed={reduced ? 0 : 1.6} rotationIntensity={0.25} floatIntensity={0.9}>
            {modelUrl ? <GlbModel url={modelUrl} /> : <Book />}
            <Constellation count={low ? 6 : 10} reduced={reduced} />
          </Float>
        </Rig>
        <ContactShadows
          position={[0, -1.25, 0]}
          opacity={0.5}
          scale={5}
          blur={2.6}
          far={3}
          resolution={low ? 256 : 512}
          frames={1}
          color="#000000"
        />
      </Suspense>
    </Canvas>
  );
}
