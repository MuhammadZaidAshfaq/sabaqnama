"use client";

import dynamic from "next/dynamic";
import { SceneSkeleton, useScene3D } from "@/components/three/useScene3D";

const ExamRadarScene = dynamic(() => import("@/components/three/ExamRadarScene"), {
  ssr: false,
  loading: () => <SceneSkeleton className="h-full w-full" label="Loading the 3D Exam Radar" />,
});

/**
 * Interactive 3D topic constellation. Bigger, warmer (amber) nodes are asked more often.
 *   <ExamRadar3D topics={radar.topics} paperCount={n} selectedId={id} onSelectTopic={setId} />
 * Hover (or tap) a node for its name, how many papers asked it and its average marks; click calls
 * onSelectTopic(topicId), and clicking empty space calls onSelectTopic(null).
 */
export function ExamRadar3D({ topics, paperCount, selectedId, onSelectTopic, className = "h-[420px]" }) {
  const scene = useScene3D();
  if (scene.ready && !scene.ok)
    return (
      <div
        className={`flex items-center justify-center rounded-2xl bg-ink/5 p-6 text-center text-[14px] text-ink-2 ${className}`}
      >
        3D view is not available on this device. The heatmap below shows the same data.
      </div>
    );
  return (
    <div className={`overflow-hidden rounded-2xl bg-gradient-to-br from-paper to-marker/30 ${className}`}>
      {scene.ready ? (
        <ExamRadarScene
          topics={topics}
          paperCount={paperCount}
          selectedId={selectedId}
          onSelectTopic={onSelectTopic}
          low={scene.low}
          reduced={scene.reduced}
        />
      ) : (
        <SceneSkeleton className="h-full w-full" />
      )}
    </div>
  );
}
