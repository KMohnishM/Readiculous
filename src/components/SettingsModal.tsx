import React, { useEffect, useState } from 'react';
import { X, Plus, Trash2, Bell } from 'lucide-react';
import {
  GEOGRAPHY_LABELS,
  GeographyId,
  SourceItem,
  SUBJECTS,
  UserPreferences,
} from '../types';
import { api } from '../lib/api';
import {
  getCurrentPushSubscription,
  isPushSupported,
  subscribePushManager,
} from '../lib/push';

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SettingsModal({ open, onClose }: Props) {
  const [prefs, setPrefs] = useState<UserPreferences | null>(null);
  const [sources, setSources] = useState<SourceItem[]>([]);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newGeo, setNewGeo] = useState<GeographyId>('hyderabad');
  const [newSub, setNewSub] = useState<string>(SUBJECTS[0]);
  const [saving, setSaving] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushMsg, setPushMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    api.getPreferences().then(setPrefs);
    api.getSources().then((r) => setSources(r.sources));
    if (isPushSupported()) {
      getCurrentPushSubscription().then((s) => setPushSubscribed(Boolean(s)));
    }
  }, [open]);

  if (!open) return null;

  const handleTogglePush = async () => {
    if (!isPushSupported()) {
      setPushMsg('Push notifications are not supported in this browser.');
      return;
    }
    setPushBusy(true);
    setPushMsg(null);
    try {
      if (pushSubscribed) {
        const sub = await getCurrentPushSubscription();
        if (sub) {
          await api.unsubscribePush(sub.endpoint);
          await sub.unsubscribe();
        }
        setPushSubscribed(false);
        setPushMsg('Edition alerts disabled.');
      } else {
        const { publicKey } = await api.getVapidPublicKey();
        if (!publicKey) throw new Error('VAPID key not configured.');
        const sub = await subscribePushManager(publicKey);
        await api.subscribePush(sub.toJSON());
        setPushSubscribed(true);
        setPushMsg('Edition alerts enabled!');
      }
    } catch (err: any) {
      setPushMsg(err?.message || 'Failed to update notifications.');
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    setPushBusy(true);
    try {
      const res = await api.testPush();
      setPushMsg(`Sent test alert (${res.sent} device${res.sent === 1 ? '' : 's'}).`);
    } catch (err: any) {
      setPushMsg(err?.message || 'Failed to send test alert.');
    } finally {
      setPushBusy(false);
    }
  };

  const toggleGeo = (g: GeographyId) => {
    if (!prefs) return;
    const exists = prefs.enabled_geographies.includes(g);
    const next = exists
      ? prefs.enabled_geographies.filter((x) => x !== g)
      : [...prefs.enabled_geographies, g];
    setPrefs({ ...prefs, enabled_geographies: next });
  };

  const handleSavePrefs = async () => {
    if (!prefs) return;
    setSaving(true);
    try {
      await api.savePreferences(prefs);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleAddSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newUrl.trim()) return;
    const created = await api.addSource({
      name: newName.trim(),
      url: newUrl.trim(),
      kind: 'rss',
      geography: newGeo,
      default_subject: newSub,
    });
    setSources((prev) => [...prev, created]);
    setNewName('');
    setNewUrl('');
  };

  const handleToggleSource = async (s: SourceItem) => {
    const updated = await api.toggleSource(s.id, !s.is_active);
    setSources((prev) => prev.map((x) => (x.id === s.id ? updated : x)));
  };

  const handleDeleteSource = async (id: string) => {
    await api.deleteSource(id);
    setSources((prev) => prev.filter((x) => x.id !== id));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto editorial-card p-6 space-y-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl font-medium">Preferences &amp; Sources</h2>
            <p className="text-xs text-slate-400">Configure geography, edition limits, and RSS feeds</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>

        {prefs && (
          <div className="space-y-4">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Enabled Geographies
              </h3>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(GEOGRAPHY_LABELS) as GeographyId[]).map((g) => {
                  const active = prefs.enabled_geographies.includes(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleGeo(g)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        active
                          ? 'bg-sage text-white'
                          : 'bg-paper dark:bg-night border border-hairline dark:border-night-border text-slate-500'
                      }`}
                    >
                      {GEOGRAPHY_LABELS[g]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Morning Edition</label>
                <input
                  type="time"
                  value={prefs.morning_time}
                  onChange={(e) => setPrefs({ ...prefs, morning_time: e.target.value })}
                  className="editorial-input w-full"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Evening Edition</label>
                <input
                  type="time"
                  value={prefs.evening_time}
                  onChange={(e) => setPrefs({ ...prefs, evening_time: e.target.value })}
                  className="editorial-input w-full"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Max Stories / Edition</label>
                <input
                  type="number"
                  min={4}
                  max={24}
                  value={prefs.edition_limit}
                  onChange={(e) => setPrefs({ ...prefs, edition_limit: Number(e.target.value) })}
                  className="editorial-input w-full"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Serendipity Picks</label>
                <input
                  type="number"
                  min={0}
                  max={6}
                  value={prefs.serendipity_count}
                  onChange={(e) => setPrefs({ ...prefs, serendipity_count: Number(e.target.value) })}
                  className="editorial-input w-full"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline/60 dark:border-night-border">
              <div className="flex items-center gap-2 text-xs">
                <Bell size={14} className="text-terracotta" />
                <span>Edition Push Alerts</span>
                {pushSubscribed && (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={handleTestPush}
                    className="px-2 py-0.5 rounded-lg border border-hairline dark:border-night-border"
                  >
                    Test
                  </button>
                )}
                <button
                  type="button"
                  disabled={pushBusy}
                  onClick={handleTogglePush}
                  className={`px-2.5 py-0.5 rounded-full font-medium ${
                    pushSubscribed
                      ? 'bg-sage text-white'
                      : 'bg-paper dark:bg-night border border-hairline dark:border-night-border'
                  }`}
                >
                  {pushSubscribed ? 'Enabled' : 'Enable'}
                </button>
                {pushMsg && <span className="text-sage">{pushMsg}</span>}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={handleSavePrefs}
                className="px-4 py-2 rounded-xl bg-terracotta text-white text-xs font-medium hover:opacity-90"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </div>
        )}

        {/* Source Manager */}
        <div className="pt-4 border-t border-hairline dark:border-night-border space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Configured Sources ({sources.length})
          </h3>

          <form onSubmit={handleAddSource} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Source name"
              className="editorial-input text-xs"
            />
            <input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="RSS / Atom URL"
              className="editorial-input text-xs"
            />
            <select
              value={newGeo}
              onChange={(e) => setNewGeo(e.target.value as GeographyId)}
              className="editorial-input text-xs"
            >
              {(Object.keys(GEOGRAPHY_LABELS) as GeographyId[]).map((g) => (
                <option key={g} value={g}>
                  {GEOGRAPHY_LABELS[g]}
                </option>
              ))}
            </select>
            <div className="flex gap-1.5">
              <select
                value={newSub}
                onChange={(e) => setNewSub(e.target.value)}
                className="editorial-input text-xs flex-1 min-w-0"
              >
                {SUBJECTS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-sage text-white text-xs font-medium"
                title="Add RSS Source"
              >
                <Plus size={14} />
              </button>
            </div>
          </form>

          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {sources.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-paper dark:bg-night border border-hairline dark:border-night-border text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium truncate">{s.name}</p>
                  <p className="text-[11px] text-slate-400">
                    {GEOGRAPHY_LABELS[s.geography]} · {s.default_subject}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleSource(s)}
                    className={`px-2.5 py-1 rounded-lg font-medium ${
                      s.is_active
                        ? 'bg-sage-soft text-sage'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}
                  >
                    {s.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSource(s.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
