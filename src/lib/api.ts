import { EditionMeta, SourceItem, StoryCluster, UserPreferences } from '../types';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const msg = await res.text().catch(() => res.statusText);
    throw new Error(msg || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getToday: (edition?: 'morning' | 'evening', date?: string) => {
    const params = new URLSearchParams();
    if (edition) params.set('edition', edition);
    if (date) params.set('date', date);
    const qs = params.toString();
    return req<{ edition: EditionMeta; availableEditions: EditionMeta[]; stories: StoryCluster[] }>(
      qs ? `/today?${qs}` : '/today'
    );
  },

  explore: (params: { geography?: string; subject?: string; serendipity?: boolean; q?: string }) => {
    const sp = new URLSearchParams();
    if (params.geography && params.geography !== 'all') sp.set('geography', params.geography);
    if (params.subject && params.subject !== 'all') sp.set('subject', params.subject);
    if (params.serendipity) sp.set('serendipity', 'true');
    if (params.q) sp.set('q', params.q);
    return req<{ totalMatches: number; stories: StoryCluster[] }>(`/explore?${sp.toString()}`);
  },

  getPulse: () => req<{ stories: StoryCluster[] }>('/pulse'),
  getRead: () => req<{ queued: StoryCluster[]; longform: StoryCluster[] }>('/read'),
  getLibrary: () => req<{ items: StoryCluster[] }>('/library'),

  saveLibraryItem: (data: {
    cluster_id: string;
    status?: 'queued' | 'saved' | 'archived';
    highlights?: string;
    personal_notes?: string;
    collection_name?: string;
    read_completed?: boolean;
  }) => req('/library', { method: 'POST', body: JSON.stringify(data) }),

  removeLibraryItem: (clusterId: string) =>
    req<{ ok: boolean }>(`/library/${clusterId}`, { method: 'DELETE' }),

  getSources: () => req<{ sources: SourceItem[] }>('/sources'),
  addSource: (data: Partial<SourceItem>) =>
    req<SourceItem>('/sources', { method: 'POST', body: JSON.stringify(data) }),
  toggleSource: (id: string, is_active: boolean) =>
    req<SourceItem>(`/sources/${id}`, { method: 'PATCH', body: JSON.stringify({ is_active }) }),
  deleteSource: (id: string) => req<{ ok: boolean }>(`/sources/${id}`, { method: 'DELETE' }),

  getPreferences: () => req<UserPreferences>('/preferences'),
  savePreferences: (prefs: UserPreferences) =>
    req<{ ok: boolean }>('/preferences', { method: 'PUT', body: JSON.stringify(prefs) }),

  triggerIngest: () =>
    req<{
      sourcesScanned: number;
      rawFetched: number;
      clustersProcessed: number;
      aiSynthesized: number;
      editionId: string;
      editionCount: number;
    }>('/ingest', { method: 'POST' }),

  getVapidPublicKey: () => req<{ publicKey: string }>('/push/public-key'),
  subscribePush: (sub: PushSubscriptionJSON) =>
    req<{ ok: boolean }>('/push/subscribe', { method: 'POST', body: JSON.stringify(sub) }),
  unsubscribePush: (endpoint: string) =>
    req<{ ok: boolean }>('/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    }),
  testPush: () => req<{ sent: number; total?: number }>('/push/test', { method: 'POST' }),
};
