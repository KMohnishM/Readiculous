import React, { useEffect, useState } from 'react';
import { Activity, Layers, Scale } from 'lucide-react';
import { GEOGRAPHY_LABELS, StoryCluster } from '../types';
import { api } from '../lib/api';

interface Props {
  onOpenStory: (story: StoryCluster) => void;
}

export default function PulseView({ onOpenStory }: Props) {
  const [stories, setStories] = useState<StoryCluster[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPulse()
      .then((res) => setStories(res.stories))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
          Developing &amp; Multi-Perspective Coverage
        </p>
        <h1 className="font-editorial text-3xl font-medium mt-1">Pulse</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Ongoing events, story timelines, and multiple viewpoints side by side.
        </p>
      </div>

      {loading ? (
        <div className="editorial-card p-10 text-center text-sm text-slate-400">
          Loading developing stories...
        </div>
      ) : stories.length === 0 ? (
        <div className="editorial-card p-10 text-center text-sm text-slate-400">
          <Activity size={20} className="mx-auto mb-2 opacity-50" />
          No developing story clusters yet. Refresh your edition to cluster incoming coverage.
        </div>
      ) : (
        <div className="space-y-5">
          {stories.map((story) => (
            <div key={story.id} className="editorial-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-sage-soft text-sage dark:bg-sage/20 font-medium">
                    {GEOGRAPHY_LABELS[story.geography] ?? story.geography}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slatepill-soft text-slatepill dark:bg-slatepill/20 font-medium">
                    {story.subject}
                  </span>
                  {story.sources.length > 1 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-terracotta-soft text-terracotta font-medium">
                      <Layers size={11} /> {story.sources.length} outlets clustered
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onOpenStory(story)}
                  className="text-xs font-medium text-terracotta hover:underline"
                >
                  Open Full Brief →
                </button>
              </div>

              <button type="button" onClick={() => onOpenStory(story)} className="text-left block">
                <h2 className="font-editorial text-xl font-medium hover:text-terracotta transition-colors">
                  {story.title}
                </h2>
              </button>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {story.summary}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {/* Timeline */}
                {story.timeline.length > 0 && (
                  <div className="rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border p-3.5 space-y-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Coverage Timeline
                    </h3>
                    <div className="space-y-1.5 text-xs">
                      {story.timeline.slice(0, 4).map((t, i) => (
                        <div key={i} className="flex items-start gap-2">
                          <span className="text-slate-400 shrink-0 tabular-nums">
                            {new Date(t.time).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          <span className="text-slate-600 dark:text-slate-300">{t.note}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Perspectives */}
                {story.perspectives.length > 0 && (
                  <div className="rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border p-3.5 space-y-2">
                    <h3 className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <Scale size={12} /> Perspectives
                    </h3>
                    <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      {story.perspectives.slice(0, 3).map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
