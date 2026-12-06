import React from 'react';
import { Sun, MoonStar, CheckCircle2, RefreshCw } from 'lucide-react';
import { EditionMeta, StoryCluster } from '../types';
import StoryCard from '../components/StoryCard';

interface Props {
  edition: EditionMeta | null;
  stories: StoryCluster[];
  selectedType: 'morning' | 'evening';
  onSelectType: (type: 'morning' | 'evening') => void;
  savedMap: Map<string, string>;
  onOpenStory: (story: StoryCluster) => void;
  onSaveStory: (story: StoryCluster, status: 'saved' | 'queued') => void;
  onRefresh: () => void;
  refreshing: boolean;
}

export default function TodayView({
  edition,
  stories,
  selectedType,
  onSelectType,
  savedMap,
  onOpenStory,
  onSaveStory,
  onRefresh,
  refreshing,
}: Props) {
  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            {edition?.edition_date ?? new Date().toISOString().slice(0, 10)} · Finite Daily Briefing
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight mt-1">
            Today&apos;s Edition
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {edition?.headline_note ||
              'Curated developments across Global, India, AP, Telangana, Hyderabad & Visakhapatnam.'}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex p-1 rounded-xl bg-white dark:bg-night-card border border-hairline dark:border-night-border">
            <button
              type="button"
              onClick={() => onSelectType('morning')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedType === 'morning'
                  ? 'bg-terracotta text-white'
                  : 'text-slate-500 hover:text-ink dark:hover:text-white'
              }`}
            >
              <Sun size={13} /> Morning
            </button>
            <button
              type="button"
              onClick={() => onSelectType('evening')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                selectedType === 'evening'
                  ? 'bg-terracotta text-white'
                  : 'text-slate-500 hover:text-ink dark:hover:text-white'
              }`}
            >
              <MoonStar size={13} /> Evening
            </button>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={onRefresh}
            title="Fetch fresh stories & rebuild edition"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-night-card border border-hairline dark:border-night-border text-xs font-medium hover:border-terracotta disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Stories Grid */}
      {stories.length === 0 ? (
        <div className="editorial-card p-10 text-center space-y-3">
          <p className="text-sm text-slate-500">
            No stories in this edition yet. Click <strong>Refresh</strong> above to ingest your feeds.
          </p>
        </div>
      ) : (
        <>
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

          {/* Natural Stopping Point */}
          <div className="editorial-card p-6 text-center bg-sage-soft/40 dark:bg-sage/10 border-sage/30 space-y-1.5">
            <CheckCircle2 size={22} className="mx-auto text-sage" />
            <h3 className="font-editorial text-lg font-medium">
              You&apos;re caught up for this edition.
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {stories.length} stories · No infinite feed. Step away or explore a specific topic when curious.
            </p>
          </div>
        </>
      )}
    </div>
  );
}
