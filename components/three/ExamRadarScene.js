"use client";

import { Suspense, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { canvasProps } from "@/components/three/useScene3D";

// rarely asked -> blue, sometimes -> teal, often -> amber (three stops so the blend stays vivid)
const STOPS = ["#3b82f6", "#14b8a6", "#ffb020"].map((c) => new THREE.Color(c));
function heat(l) {
  const x = Math.min(1, Math.max(0, l)) * 2;
  return x < 1 ? STOPS[0].clone().lerp(STOPS[1], x) : STOPS[1].clone().lerp(STOPS[2], x - 1);
}
const UNSEEN = new THREE.Color("#8a948f");

/** Spread topics over a sphere; the more likely a topic, the closer to the centre. */
function layout(topics) {
  const n = topics.length;
  return topics.map((t, i) => {
    const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const a = i * Math.PI * (3 - Math.sqrt(5));
    const r = 3.1 - t.likelihood * 1.2;
    const color = t.likelihood > 0 ? heat(t.likelihood) : UNSEEN;
    return {
      topic: t,
      pos: [Math.cos(a) * ring * r, y * r * 0.85, Math.sin(a) * ring * r],
      size: 0.14 + t.likelihood * 0.34,
      color,
      glow: t.likelihood > 0 ? 0.1 + t.likelihood * 0.7 : 0,
    };
  });
}

function Node({ node, paperCount, selected, hovered, onHover, onSelect }) {
  const t = node.topic;
  const asked = t.marksByPaper.filter(Boolean).length;
  const show = hovered || selected;
  return (
    <group position={node.pos}>
      <mesh
        scale={selected || hovered ? 1.25 : 1}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHover(t.topicId);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = "";
        }}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(t.topicId);
        }}
      >
        <sphereGeometry args={[node.size, 24, 24]} />
        <meshStandardMaterial
          color={node.color}
          emissive={node.color}
          emissiveIntensity={node.glow}
          roughness={0.35}
        />
      </mesh>
      {show && (
        <Html center position={[0, node.size + 0.35, 0]} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-xl bg-deep px-3 py-2 text-left text-[13px] text-paper shadow-xl">
            <div className="font-semibold">{t.name}</div>
            <div className="text-white/70">
              {asked}/{paperCount} papers · ~{t.avgMarks} marks
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

export default function ExamRadarScene({
  topics,
  paperCount,
  selectedId,
  onSelectTopic,
  low = false,
  reduced = false,
}) {
  const [hovered, setHovered] = useState(null);
  const nodes = useMemo(() => layout(topics), [topics]);
  const spokes = useMemo(() => {
    const pts = [];
    nodes.forEach((n) => {
      if (n.topic.likelihood > 0) pts.push(0, 0, 0, ...n.pos);
    });
    return new Float32Array(pts);
  }, [nodes]);

  return (
    <Canvas
      {...canvasProps(low)}
      camera={{ position: [0, 0.6, 8.2], fov: 40 }}
      frameloop={reduced ? "demand" : "always"}
      style={{ touchAction: "pan-y" }}
      onPointerMissed={() => onSelectTopic(null)}
    >
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 5, 5]} intensity={22} />
      <Suspense fallback={null}>
        <lineSegments>
          <bufferGeometry>
            <bufferAttribute attach="attributes-position" args={[spokes, 3]} />
          </bufferGeometry>
          <lineBasicMaterial color="#0d5c46" transparent opacity={0.18} />
        </lineSegments>
        <mesh>
          <sphereGeometry args={[0.22, 20, 20]} />
          <meshStandardMaterial color="#0d5c46" emissive="#0d5c46" emissiveIntensity={0.6} />
        </mesh>
        {nodes.map((n) => (
          <Node
            key={n.topic.topicId}
            node={n}
            paperCount={paperCount}
            selected={selectedId === n.topic.topicId}
            hovered={hovered === n.topic.topicId}
            onHover={setHovered}
            onSelect={onSelectTopic}
          />
        ))}
      </Suspense>
      <OrbitControls
        enableDamping
        dampingFactor={0.08}
        enableZoom={false}
        enablePan={false}
        autoRotate={!reduced}
        autoRotateSpeed={0.7}
      />
    </Canvas>
  );
}
