import React from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  ExternalLink,
  Layers,
  Sparkles,
} from 'lucide-react';
import { GEOGRAPHY_LABELS, StoryCluster } from '../types';

interface Props {
  story: StoryCluster;
  savedStatus?: string;
  onOpen: (story: StoryCluster) => void;
  onSave: (story: StoryCluster, status: 'saved' | 'queued') => void;
}

export default function StoryCard({ story, savedStatus, onOpen, onSave }: Props) {
  const primarySource = story.sources[0];

  return (
    <article className="editorial-card p-5 flex flex-col justify-between gap-4 hover:border-terracotta/50">
      <div className="space-y-2.5">
        {/* Top Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-sage-soft text-sage dark:bg-sage/20 font-medium">
              {GEOGRAPHY_LABELS[story.geography] ?? story.geography}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-slatepill-soft text-slatepill dark:bg-slatepill/20 font-medium">
              {story.subject}
            </span>
            {story.is_serendipity && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-ochre-soft text-ochre dark:bg-ochre/20 font-medium">
                <Sparkles size={11} /> Outside Bubble
              </span>
            )}
            {story.sources.length > 1 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-terracotta-soft text-terracotta dark:bg-terracotta/20 font-medium">
                <Layers size={11} /> {story.sources.length} sources
              </span>
            )}
          </div>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Clock size={12} /> {story.reading_minutes} min read
          </span>
        </div>

        {/* Title */}
        <button
          type="button"
          onClick={() => onOpen(story)}
          className="text-left block w-full group"
        >
          <h3 className="font-editorial text-lg sm:text-xl font-medium leading-snug group-hover:text-terracotta transition-colors">
            {story.title}
          </h3>
        </button>

        {/* Summary */}
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
          {story.summary}
        </p>

        {/* Why it matters */}
        {story.why_it_matters && (
          <div className="rounded-xl bg-paper dark:bg-night px-3 py-2 border border-hairline/70 dark:border-night-border text-xs text-slate-600 dark:text-slate-300">
            <span className="font-semibold text-terracotta">Why it matters: </span>
            {story.why_it_matters}
          </div>
        )}
      </div>

      {/* Footer: Source traceability + Actions */}
      <div className="pt-3 border-t border-hairline/70 dark:border-night-border flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 text-slate-400 min-w-0">
          {primarySource && (
            <a
              href={primarySource.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-terracotta truncate max-w-[200px]"
            >
              {primarySource.publisher}
              <ExternalLink size={11} />
            </a>
          )}
          <span>·</span>
          <span>
            {new Date(story.published_at).toLocaleDateString(undefined, {
              month: 'short',
              day: 'numeric',
            })}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSave(story, 'queued')}
            title="Add to Read Queue"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border transition-colors ${
              savedStatus === 'queued'
                ? 'bg-slatepill-soft border-slatepill/40 text-slatepill font-medium'
                : 'border-hairline dark:border-night-border text-slate-500 hover:border-slatepill'
            }`}
          >
            <BookOpen size={12} /> Queue
          </button>
          <button
            type="button"
            onClick={() => onSave(story, 'saved')}
            title="Save to Library"
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border transition-colors ${
              savedStatus === 'saved'
                ? 'bg-terracotta-soft border-terracotta/40 text-terracotta font-medium'
                : 'border-hairline dark:border-night-border text-slate-500 hover:border-terracotta'
            }`}
          >
            <Bookmark size={12} /> {savedStatus === 'saved' ? 'Saved' : 'Save'}
          </button>
          <button
            type="button"
            onClick={() => onOpen(story)}
            className="px-3 py-1 rounded-lg bg-ink text-white dark:bg-slate-100 dark:text-ink font-medium hover:opacity-90 transition-opacity"
          >
            Read Brief
          </button>
        </div>
      </div>
    </article>
  );
}
