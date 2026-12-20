import React, { useCallback, useEffect, useState } from 'react';
import {
  Newspaper,
  Compass,
  Activity,
  BookOpen,
  Bookmark,
  Sun,
  Moon,
  Settings,
} from 'lucide-react';
import { ActiveSection, EditionMeta, StoryCluster } from './types';
import { api } from './lib/api';
import TodayView from './pages/TodayView';
import ExploreView from './pages/ExploreView';
import PulseView from './pages/PulseView';
import ReadView from './pages/ReadView';
import LibraryView from './pages/LibraryView';
import StoryDetailModal from './components/StoryDetailModal';
import SettingsModal from './components/SettingsModal';

export default function App() {
  const [section, setSection] = useState<ActiveSection>('today');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('readiculous_theme');
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  const [editionType, setEditionType] = useState<'morning' | 'evening'>(() => {
    const h = new Date().getHours();
    return h < 14 ? 'morning' : 'evening';
  });
  const [selectedDate, setSelectedDate] = useState<string | undefined>(undefined);
  const [edition, setEdition] = useState<EditionMeta | null>(null);
  const [availableEditions, setAvailableEditions] = useState<EditionMeta[]>([]);
  const [todayStories, setTodayStories] = useState<StoryCluster[]>([]);
  const [savedMap, setSavedMap] = useState<Map<string, string>>(new Map());
  const [selectedStory, setSelectedStory] = useState<StoryCluster | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [libraryTrigger, setLibraryTrigger] = useState(0);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('readiculous_theme', theme);
  }, [theme]);

  const loadLibraryIndex = useCallback(async () => {
    try {
      const res = await api.getLibrary();
      const map = new Map<string, string>();
      res.items.forEach((it) => {
        if (it.library?.status) map.set(it.id, it.library.status);
      });
      setSavedMap(map);
    } catch {
      // ignore initial error
    }
  }, []);

  const loadToday = useCallback(async (type: 'morning' | 'evening', date?: string) => {
    try {
      const res = await api.getToday(type, date);
      setEdition(res.edition);
      setAvailableEditions(res.availableEditions ?? []);
      setTodayStories(res.stories);
    } catch (err) {
      console.error('Failed to load today edition:', err);
    }
  }, []);

  useEffect(() => {
    loadToday(editionType, selectedDate);
    loadLibraryIndex();
  }, [editionType, selectedDate, loadToday, loadLibraryIndex]);

  const handleSaveStory = async (story: StoryCluster, status: 'saved' | 'queued') => {
    await api.saveLibraryItem({ cluster_id: story.id, status });
    setSavedMap((prev) => {
      const next = new Map(prev);
      next.set(story.id, status);
      return next;
    });
    setLibraryTrigger((t) => t + 1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await api.triggerIngest();
      setSelectedDate(undefined);
      await loadToday(editionType, undefined);
    } finally {
      setRefreshing(false);
    }
  };

  const navItems: { id: ActiveSection; label: string; icon: React.ReactNode }[] = [
    { id: 'today', label: 'Today', icon: <Newspaper size={15} /> },
    { id: 'explore', label: 'Explore', icon: <Compass size={15} /> },
    { id: 'pulse', label: 'Pulse', icon: <Activity size={15} /> },
    { id: 'read', label: 'Read', icon: <BookOpen size={15} /> },
    { id: 'library', label: 'Library', icon: <Bookmark size={15} /> },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-paper dark:bg-night text-ink dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-paper/90 dark:bg-night/90 border-b border-hairline dark:border-night-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-terracotta/15 border border-terracotta/30 flex items-center justify-center text-terracotta font-editorial font-semibold text-lg">
              R
            </div>
            <div>
              <span className="font-editorial text-xl font-medium tracking-tight">Readiculous</span>
              <span className="hidden lg:inline text-[11px] text-slate-400 ml-2.5">
                Stay informed · Respect your time
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 p-1 rounded-2xl bg-white dark:bg-night-card border border-hairline dark:border-night-border">
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    active
                      ? 'bg-ink text-white dark:bg-slate-100 dark:text-ink'
                      : 'text-slate-500 hover:text-ink dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Preferences & Sources"
              className="p-2 rounded-xl bg-white dark:bg-night-card border border-hairline dark:border-night-border text-slate-500 hover:text-terracotta transition-colors"
            >
              <Settings size={16} />
            </button>
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
              title="Toggle Theme"
              className="p-2 rounded-xl bg-white dark:bg-night-card border border-hairline dark:border-night-border text-slate-500 hover:text-terracotta transition-colors"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-7 pb-24 md:pb-12">
        {section === 'today' && (
          <TodayView
            edition={edition}
            availableEditions={availableEditions}
            stories={todayStories}
            selectedType={editionType}
            selectedDate={selectedDate}
            onSelectType={setEditionType}
            onSelectDate={setSelectedDate}
            savedMap={savedMap}
            onOpenStory={setSelectedStory}
            onSaveStory={handleSaveStory}
            onRefresh={handleRefresh}
            refreshing={refreshing}
          />
        )}
        {section === 'explore' && (
          <ExploreView
            savedMap={savedMap}
            onOpenStory={setSelectedStory}
            onSaveStory={handleSaveStory}
          />
        )}
        {section === 'pulse' && <PulseView onOpenStory={setSelectedStory} />}
        {section === 'read' && (
          <ReadView
            savedMap={savedMap}
            onOpenStory={setSelectedStory}
            onSaveStory={handleSaveStory}
            refreshTrigger={libraryTrigger}
          />
        )}
        {section === 'library' && (
          <LibraryView
            onOpenStory={setSelectedStory}
            refreshTrigger={libraryTrigger}
            onLibraryChanged={() => {
              loadLibraryIndex();
              setLibraryTrigger((t) => t + 1);
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-night-card/95 backdrop-blur-md border-t border-hairline dark:border-night-border flex justify-around py-2 px-1">
        {navItems.map((item) => {
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
                active ? 'text-terracotta' : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <StoryDetailModal
        story={selectedStory}
        onClose={() => setSelectedStory(null)}
        onLibraryUpdated={() => {
          loadLibraryIndex();
          setLibraryTrigger((t) => t + 1);
        }}
      />

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
