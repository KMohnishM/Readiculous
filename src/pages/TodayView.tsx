import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sun,
  MoonStar,
  CheckCircle2,
  RefreshCw,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { EditionMeta, StoryCluster } from '../types';
import StoryCard from '../components/StoryCard';

interface Props {
  edition: EditionMeta | null;
  availableEditions: EditionMeta[];
  stories: StoryCluster[];
  selectedType: 'morning' | 'evening';
  selectedDate?: string;
  onSelectType: (type: 'morning' | 'evening') => void;
  onSelectDate: (date?: string) => void;
  savedMap: Map<string, string>;
  onOpenStory: (story: StoryCluster) => void;
  onSaveStory: (story: StoryCluster, status: 'saved' | 'queued') => void;
  onRefresh: () => void;
  refreshing: boolean;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function formatShortDate(iso?: string): string {
  if (!iso) return 'Today';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export default function TodayView({
  edition,
  availableEditions,
  stories,
  selectedType,
  selectedDate,
  onSelectType,
  onSelectDate,
  savedMap,
  onOpenStory,
  onSaveStory,
  onRefresh,
  refreshing,
}: Props) {
  const activeDate = edition?.edition_date ?? selectedDate ?? new Date().toISOString().slice(0, 10);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [viewMonth, setViewMonth] = useState(() => {
    const [y, m] = activeDate.split('-').map(Number);
    return { year: y || new Date().getFullYear(), month: (m || new Date().getMonth() + 1) - 1 };
  });

  useEffect(() => {
    const [y, m] = activeDate.split('-').map(Number);
    if (y && m) setViewMonth({ year: y, month: m - 1 });
  }, [activeDate]);

  useEffect(() => {
    if (!calendarOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setCalendarOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCalendarOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [calendarOpen]);

  const savedDates = useMemo(() => {
    const set = new Set<string>();
    for (const ed of availableEditions) {
      if (ed.edition_date) set.add(ed.edition_date);
    }
    return set;
  }, [availableEditions]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1).getDay();
    const daysInMonth = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      const mm = String(viewMonth.month + 1).padStart(2, '0');
      const dd = String(day).padStart(2, '0');
      cells.push(`${viewMonth.year}-${mm}-${dd}`);
    }
    return cells;
  }, [viewMonth]);

  const monthLabel = new Date(viewMonth.year, viewMonth.month, 1).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div className="space-y-6">
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
            {activeDate} · Finite Daily Briefing
          </p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-medium tracking-tight mt-1">
            {selectedDate ? `Edition · ${formatShortDate(selectedDate)}` : "Today's Edition"}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {edition?.headline_note ||
              'Curated developments across Global, India, AP, Telangana, Hyderabad & Visakhapatnam.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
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

          <div className="relative" ref={popoverRef}>
            <button
              type="button"
              onClick={() => setCalendarOpen((v) => !v)}
              title="Browse past editions by date"
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-night-card border text-xs font-medium transition-colors ${
                selectedDate
                  ? 'border-terracotta text-terracotta'
                  : 'border-hairline dark:border-night-border hover:border-terracotta'
              }`}
            >
              <CalendarDays size={13} />
              <span>{selectedDate ? formatShortDate(selectedDate) : 'Archive'}</span>
            </button>

            {calendarOpen && (
              <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white dark:bg-night-card border border-hairline dark:border-night-border shadow-xl p-4 z-40">
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => shiftMonth(-1)}
                    aria-label="Previous month"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-ink dark:hover:text-white hover:bg-paper dark:hover:bg-night"
                  >
                    <ChevronLeft size={15} />
                  </button>
                  <span className="text-xs font-semibold tracking-wide text-ink dark:text-slate-100">
                    {monthLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => shiftMonth(1)}
                    aria-label="Next month"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-ink dark:hover:text-white hover:bg-paper dark:hover:bg-night"
                  >
                    <ChevronRight size={15} />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center mb-1">
                  {WEEKDAYS.map((d) => (
                    <span key={d} className="text-[10px] font-medium text-slate-400 py-1">
                      {d}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {calendarCells.map((cellDate, idx) => {
                    if (!cellDate) return <div key={`empty-${idx}`} />;
                    const hasEdition = savedDates.has(cellDate);
                    const isSelected = cellDate === activeDate;
                    const dayNum = Number(cellDate.slice(8, 10));
                    return (
                      <button
                        key={cellDate}
                        type="button"
                        disabled={!hasEdition}
                        onClick={() => {
                          onSelectDate(cellDate);
                          setCalendarOpen(false);
                        }}
                        className={`relative h-8 rounded-lg text-xs flex flex-col items-center justify-center transition-colors ${
                          isSelected
                            ? 'bg-terracotta text-white font-semibold'
                            : hasEdition
                              ? 'text-ink dark:text-slate-100 hover:bg-paper dark:hover:bg-night font-medium'
                              : 'text-slate-300 dark:text-slate-600 cursor-default'
                        }`}
                      >
                        <span>{dayNum}</span>
                        {hasEdition && !isSelected && (
                          <span className="w-1 h-1 rounded-full bg-terracotta mt-0.5" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedDate && (
                  <div className="mt-3 pt-2.5 border-t border-hairline dark:border-night-border flex justify-between items-center">
                    <span className="text-[11px] text-slate-400">90-day edition archive</span>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectDate(undefined);
                        setCalendarOpen(false);
                      }}
                      className="text-xs font-medium text-terracotta hover:underline"
                    >
                      Back to latest
                    </button>
                  </div>
                )}
              </div>
            )}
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
