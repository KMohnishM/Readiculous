import React, { useEffect, useState } from 'react';
import { Compass, Search, Sparkles } from 'lucide-react';
import { GEOGRAPHY_LABELS, GeographyId, StoryCluster, SUBJECTS } from '../types';
import { api } from '../lib/api';
import StoryCard from '../components/StoryCard';

interface Props {
  savedMap: Map<string, string>;
  onOpenStory: (story: StoryCluster) => void;
  onSaveStory: (story: StoryCluster, status: 'saved' | 'queued') => void;
}

export default function ExploreView({ savedMap, onOpenStory, onSaveStory }: Props) {
  const [geography, setGeography] = useState<string>('all');
  const [subject, setSubject] = useState<string>('all');
  const [serendipity, setSerendipity] = useState(false);
  const [q, setQ] = useState('');
  const [stories, setStories] = useState<StoryCluster[]>([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .explore({ geography, subject, serendipity, q })
      .then((res) => {
        if (!active) return;
        setStories(res.stories);
        setTotalMatches(res.totalMatches);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [geography, subject, serendipity, q]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-sage">
          On-Demand Discovery
        </p>
        <h1 className="font-editorial text-3xl font-medium mt-1">Explore</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Browse by geography, 14 subject areas, or step outside your usual interests.
        </p>
      </div>

      {/* Filters */}
      <div className="editorial-card p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search topics, cities, ideas..."
              className="editorial-input w-full pl-9"
            />
          </div>

          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className="editorial-input text-xs"
          >
            <option value="all">All 14 Subjects</option>
            {SUBJECTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSerendipity((s) => !s)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors ${
              serendipity
                ? 'bg-ochre-soft border-ochre/40 text-ochre'
                : 'border-hairline dark:border-night-border text-slate-500 hover:border-ochre'
            }`}
          >
            <Sparkles size={13} /> Outside Your Bubble
          </button>
        </div>

        {/* Geography Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setGeography('all')}
            className={`px-3 py-1 rounded-full text-xs transition-colors ${
              geography === 'all'
                ? 'bg-ink text-white dark:bg-slate-100 dark:text-ink font-medium'
                : 'bg-paper dark:bg-night text-slate-500 hover:text-ink'
            }`}
          >
            All Geographies
          </button>
          {(Object.keys(GEOGRAPHY_LABELS) as GeographyId[]).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGeography(g)}
              className={`px-3 py-1 rounded-full text-xs transition-colors ${
                geography === g
                  ? 'bg-sage text-white font-medium'
                  : 'bg-paper dark:bg-night text-slate-500 hover:text-ink'
              }`}
            >
              {GEOGRAPHY_LABELS[g]}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="editorial-card p-10 text-center text-sm text-slate-400">
          Loading curated stories...
        </div>
      ) : stories.length === 0 ? (
        <div className="editorial-card p-10 text-center text-sm text-slate-400 space-y-2">
          <Compass size={20} className="mx-auto opacity-50" />
          <p>No stories matched these filters yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-slate-400">
            Showing {stories.length} of {totalMatches} matching stories (finite view)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {stories.map((s) => (
              <StoryCard
                key={s.id}
                story={s}
                savedStatus={savedMap.get(s.id)}
                onOpen={onOpenStory}
                onSave={onSaveStory}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
