'use client';
import dynamic from 'next/dynamic';

const ScrollStory = dynamic(() => import('@/components/scroll-story'), { ssr: false, loading: () => <main><p className="muted">Loading the story…</p></main> });

export default function StoryPage() {
  return (
    <>
      <a className="btn story-back" href="/">← Back</a>
      <ScrollStory />
    </>
  );
}
