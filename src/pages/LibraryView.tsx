import React, { useEffect, useMemo, useState } from 'react';
import { Bookmark, Check, Trash2, FolderOpen } from 'lucide-react';
import { GEOGRAPHY_LABELS, StoryCluster } from '../types';
import { api } from '../lib/api';

interface Props {
  onOpenStory: (story: StoryCluster) => void;
  refreshTrigger: number;
  onLibraryChanged: () => void;
}

export default function LibraryView({ onOpenStory, refreshTrigger, onLibraryChanged }: Props) {
  const [items, setItems] = useState<StoryCluster[]>([]);
  const [collectionFilter, setCollectionFilter] = useState('All');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getLibrary()
      .then((res) => setItems(res.items))
      .finally(() => setLoading(false));
  }, [refreshTrigger]);

  const collections = useMemo(() => {
    const set = new Set<string>(['All']);
    items.forEach((it) => {
      if (it.library?.collection_name) set.add(it.library.collection_name);
    });
    return Array.from(set);
  }, [items]);

  const filtered = useMemo(() => {
    if (collectionFilter === 'All') return items;
    return items.filter((it) => it.library?.collection_name === collectionFilter);
  }, [items, collectionFilter]);

  const toggleRead = async (story: StoryCluster) => {
    await api.saveLibraryItem({
      cluster_id: story.id,
      read_completed: !story.library?.read_completed,
    });
    onLibraryChanged();
  };

  const removeItem = async (clusterId: string) => {
    await api.removeLibraryItem(clusterId);
    onLibraryChanged();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sage">
            Personal Knowledge Collection
          </p>
          <h1 className="font-editorial text-3xl font-medium mt-1">Library</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bookmarked stories, highlights, personal notes, and curated collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {collections.map((col) => (
            <button
              key={col}
              type="button"
              onClick={() => setCollectionFilter(col)}
              className={`px-3 py-1 rounded-full text-xs transition-colors ${
                collectionFilter === col
                  ? 'bg-ink text-white dark:bg-slate-100 dark:text-ink font-medium'
                  : 'bg-white dark:bg-night-card border border-hairline dark:border-night-border text-slate-500'
              }`}
            >
              {col}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="editorial-card p-10 text-center text-sm text-slate-400">
          Loading your library...
        </div>
      ) : filtered.length === 0 ? (
        <div className="editorial-card p-10 text-center text-sm text-slate-400 space-y-2">
          <Bookmark size={22} className="mx-auto opacity-50" />
          <p>No saved stories yet. Save briefings or highlights from any story to build your collection.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <div key={item.id} className="editorial-card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-sage-soft text-sage font-medium">
                      {GEOGRAPHY_LABELS[item.geography] ?? item.geography}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slatepill-soft text-slatepill font-medium">
                      {item.subject}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <FolderOpen size={11} /> {item.library?.collection_name || 'General'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenStory(item)}
                    className="text-left block"
                  >
                    <h3 className="font-editorial text-lg font-medium hover:text-terracotta transition-colors">
                      {item.title}
                    </h3>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleRead(item)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs border transition-colors ${
                      item.library?.read_completed
                        ? 'bg-sage-soft border-sage/40 text-sage font-medium'
                        : 'border-hairline dark:border-night-border text-slate-500'
                    }`}
                  >
                    <Check size={12} /> {item.library?.read_completed ? 'Read' : 'Mark Read'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600"
                    title="Remove from Library"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              {(item.library?.highlights || item.library?.personal_notes) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {item.library?.highlights && (
                    <div className="rounded-xl bg-ochre-soft/50 dark:bg-ochre/10 border border-ochre/25 p-3 text-xs">
                      <span className="font-semibold text-ochre block mb-1">Highlight</span>
                      {item.library.highlights}
                    </div>
                  )}
                  {item.library?.personal_notes && (
                    <div className="rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border p-3 text-xs">
                      <span className="font-semibold text-slate-500 block mb-1">My Notes</span>
                      {item.library.personal_notes}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
