"use client";

import { useGLTF } from "@react-three/drei";

/**
 * Drop-in for a custom .glb (e.g. from Meshy): put the file in /public/models and pass its URL.
 *   <GlbModel url="/models/study-book.glb" scale={1.2} />
 * Call GlbModel.preload("/models/study-book.glb") early to start the download sooner.
 */
export function GlbModel({ url, ...props }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} {...props} />;
}
GlbModel.preload = (url) => useGLTF.preload(url);
