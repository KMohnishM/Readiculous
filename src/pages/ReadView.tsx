import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { StoryCluster } from '../types';
import { api } from '../lib/api';
import StoryCard from '../components/StoryCard';

interface Props {
  savedMap: Map<string, string>;
  onOpenStory: (story: StoryCluster) => void;
  onSaveStory: (story: StoryCluster, status: 'saved' | 'queued') => void;
  refreshTrigger: number;
}

export default function ReadView({ savedMap, onOpenStory, onSaveStory, refreshTrigger }: Props) {
  const [queued, setQueued] = useState<StoryCluster[]>([]);
  const [longform, setLongform] = useState<StoryCluster[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getRead()
      .then((res) => {
        setQueued(res.queued);
        setLongform(res.longform);
      })
      .finally(() => setLoading(false));
  }, [refreshTrigger]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-slatepill">
          In-Depth Understanding
        </p>
        <h1 className="font-editorial text-3xl font-medium mt-1">Read</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Your saved reading queue, long-form essays, explainers, and research papers.
        </p>
      </div>

      {/* Saved Reading Queue */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen size={16} className="text-slatepill" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Saved Reading Queue ({queued.length})
          </h2>
        </div>

        {loading ? (
          <div className="editorial-card p-6 text-sm text-slate-400">Loading queue...</div>
        ) : queued.length === 0 ? (
          <div className="editorial-card p-6 text-sm text-slate-400">
            Your reading queue is clear. Click <strong>Queue</strong> on any story to read it later without rush.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {queued.map((s) => (
              <StoryCard
                key={s.id}
                story={s}
                savedStatus="queued"
                onOpen={onOpenStory}
                onSave={onSaveStory}
              />
            ))}
          </div>
        )}
      </section>

      {/* Long-form & Research */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Clock size={16} className="text-terracotta" />
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Essays, Explainers &amp; Research ({longform.length})
          </h2>
        </div>

        {longform.length === 0 ? (
          <div className="editorial-card p-6 text-sm text-slate-400">
            Long-form essays and arXiv papers will appear here after ingestion.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {longform.map((s) => (
              <StoryCard
                key={s.id}
                story={s}
                savedStatus={savedMap.get(s.id)}
                onOpen={onOpenStory}
                onSave={onSaveStory}
              />
            ))}
          </div>
        )}
      </section>

      {longform.length > 0 && (
        <div className="text-center text-xs text-slate-400 flex items-center justify-center gap-1.5 pt-2">
          <CheckCircle2 size={14} className="text-sage" /> Finite shelf · Read deeply, not rapidly.
        </div>
      )}
    </div>
  );
}
