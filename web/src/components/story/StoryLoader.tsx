"use client";

import { useSyncExternalStore } from "react";
import type { WrappedStats } from "@/lib/stats";
import { LiveStory } from "./LiveStory";
import { Story } from "./Story";
import { Backdrop } from "@/components/glass/Backdrop";
import { StoryStage } from "./StoryPlayer";

const subscribe = () => () => {};
/** False during the server render and hydration, true once running in the browser. */
const useMounted = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

/** `who` is a g1 address or a username; `sample` is set for the built-in sample cards. */
export function StoryLoader({ who, sample }: { who: string; sample: WrappedStats | null }) {
  const mounted = useMounted();
  if (!mounted) return <EmptyFrame />;
  if (sample) return <Story stats={sample} />;
  return <LiveStory who={who} />;
}

function EmptyFrame() {
  return (
    <StoryStage mood="intro">
      <div className="story-frame">
        <Backdrop mood="intro" />
      </div>
    </StoryStage>
  );
}
