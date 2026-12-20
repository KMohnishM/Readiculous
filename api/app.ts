import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { ensureSchema, getSql } from './db.js';
import { getIstDateAndEdition, runIngestionPipeline } from './ingestEngine.js';
import { getVapidPublicKey, sendPushToAll } from './push.js';

export const app = new Hono().basePath('/api');

app.use('*', cors());

app.onError((err, c) => {
  console.error('[readiculous-api]', err);
  return c.json({ error: err?.message ?? 'Internal Server Error' }, 500);
});

app.use('*', async (c, next) => {
  await ensureSchema();
  return next();
});

function hydrateCluster(row: any) {
  return {
    id: row.id,
    title: row.title,
    geography: row.geography,
    subject: row.subject,
    is_serendipity: Boolean(row.is_serendipity),
    is_developing: Boolean(row.is_developing),
    is_longform: Boolean(row.is_longform),
    summary: row.summary,
    why_it_matters: row.why_it_matters,
    historical_context: row.historical_context,
    facts: safeJson(row.facts_json, []),
    analysis: safeJson(row.analysis_json, []),
    opinions: safeJson(row.opinions_json, []),
    speculation: safeJson(row.speculation_json, []),
    perspectives: safeJson(row.perspectives_json, []),
    timeline: safeJson(row.timeline_json, []),
    sources: safeJson(row.sources_json, []),
    why_recommended: row.why_recommended,
    reading_minutes: Number(row.reading_minutes) || 3,
    importance_score: Number(row.importance_score) || 50,
    published_at: row.published_at,
    created_at: row.created_at,
  };
}

function safeJson<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

app.get('/health', async (c) => {
  const sql = getSql();
  const res = await sql`SELECT current_database() AS db`;
  return c.json({
    status: 'ok',
    service: 'Readiculous',
    database: res[0]?.db ?? 'neondb',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    newsdataConfigured: Boolean(process.env.NEWSDATA_API_KEY),
  });
});

// TODAY: Finite Morning & Evening Editions
app.get('/today', async (c) => {
  const sql = getSql();
  const requestedType = c.req.query('edition') as 'morning' | 'evening' | undefined;
  const requestedDate = c.req.query('date');
  const { dateStr, editionType } = getIstDateAndEdition();
  const targetType = requestedType || editionType;
  const targetDate = requestedDate || dateStr;

  let editions = (await sql`
    SELECT * FROM editions
    WHERE edition_date = ${targetDate} AND edition_type = ${targetType}
    LIMIT 1
  `) as any[];

  if (editions.length === 0 && requestedDate) {
    editions = (await sql`
      SELECT * FROM editions
      WHERE edition_date = ${requestedDate}
      ORDER BY created_at DESC
      LIMIT 1
    `) as any[];
  }

  if (editions.length === 0 && !requestedDate) {
    editions = (await sql`
      SELECT * FROM editions
      ORDER BY edition_date DESC, created_at DESC
      LIMIT 1
    `) as any[];
  }

  let stories: any[] = [];
  let editionMeta: any = null;

  if (editions.length > 0) {
    editionMeta = editions[0];
    const ids = safeJson<string[]>(editionMeta.cluster_ids_json, []);
    if (ids.length > 0) {
      const rows = (await sql`
        SELECT * FROM story_clusters WHERE id = ANY(${ids})
      `) as any[];
      const map = new Map(rows.map((r) => [r.id, hydrateCluster(r)]));
      stories = ids.map((id) => map.get(id)).filter(Boolean);
    }
  }

  if (stories.length === 0) {
    const fallback = (await sql`
      SELECT * FROM story_clusters
      ORDER BY importance_score DESC, published_at DESC
      LIMIT 12
    `) as any[];
    stories = fallback.map(hydrateCluster);
  }

  const allEditions = (await sql`
    SELECT id, edition_date, edition_type, headline_note, created_at
    FROM editions
    ORDER BY edition_date DESC, created_at DESC
    LIMIT 180
  `) as any[];

  return c.json({
    edition: editionMeta
      ? {
          id: editionMeta.id,
          edition_date: editionMeta.edition_date,
          edition_type: editionMeta.edition_type,
          headline_note: editionMeta.headline_note,
          created_at: editionMeta.created_at,
        }
      : {
          id: `${dateStr}-${targetType}`,
          edition_date: dateStr,
          edition_type: targetType,
          headline_note: 'Curated briefing across Global, India, AP, Telangana, Hyderabad & Visakhapatnam.',
          created_at: new Date().toISOString(),
        },
    availableEditions: allEditions,
    stories,
  });
});

// EXPLORE: Finite on-demand browse by geography, subject, serendipity, search
app.get('/explore', async (c) => {
  const sql = getSql();
  const geography = c.req.query('geography') || 'all';
  const subject = c.req.query('subject') || 'all';
  const serendipity = c.req.query('serendipity') === 'true';
  const q = (c.req.query('q') || '').trim().toLowerCase();

  const rows = (await sql`
    SELECT * FROM story_clusters
    ORDER BY published_at DESC, importance_score DESC
    LIMIT 150
  `) as any[];

  let items = rows.map(hydrateCluster);
  if (geography !== 'all') items = items.filter((s) => s.geography === geography);
  if (subject !== 'all') items = items.filter((s) => s.subject === subject);
  if (serendipity) items = items.filter((s) => s.is_serendipity);
  if (q) {
    items = items.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.subject.toLowerCase().includes(q)
    );
  }

  // Finite cap of 24 items per Explore view (no infinite scroll)
  return c.json({
    totalMatches: items.length,
    stories: items.slice(0, 24),
  });
});

// PULSE: Developing stories, multi-source coverage, timelines & perspectives
app.get('/pulse', async (c) => {
  const sql = getSql();
  const rows = (await sql`
    SELECT * FROM story_clusters
    WHERE is_developing = TRUE OR importance_score >= 70
    ORDER BY published_at DESC, importance_score DESC
    LIMIT 24
  `) as any[];
  return c.json({ stories: rows.map(hydrateCluster) });
});

// READ: Long-form, explainers, research papers + queued items
app.get('/read', async (c) => {
  const sql = getSql();
  const [longformRows, queuedRows] = await Promise.all([
    sql`
      SELECT * FROM story_clusters
      WHERE is_longform = TRUE OR reading_minutes >= 5
      ORDER BY published_at DESC
      LIMIT 20
    `,
    sql`
      SELECT sc.*, li.highlights, li.personal_notes, li.collection_name, li.read_completed
      FROM library_items li
      JOIN story_clusters sc ON sc.id = li.cluster_id
      WHERE li.status = 'queued'
      ORDER BY li.created_at DESC
    `,
  ]);

  return c.json({
    queued: (queuedRows as any[]).map((r) => ({
      ...hydrateCluster(r),
      library: {
        highlights: r.highlights,
        personal_notes: r.personal_notes,
        collection_name: r.collection_name,
        read_completed: Boolean(r.read_completed),
      },
    })),
    longform: (longformRows as any[]).map(hydrateCluster),
  });
});

// LIBRARY: Bookmarks, saved stories, notes, highlights, collections
app.get('/library', async (c) => {
  const sql = getSql();
  const rows = (await sql`
    SELECT li.id AS library_id, li.status, li.highlights, li.personal_notes, li.collection_name,
           li.read_completed, li.created_at AS saved_at, li.updated_at, sc.*
    FROM library_items li
    JOIN story_clusters sc ON sc.id = li.cluster_id
    ORDER BY li.updated_at DESC
  `) as any[];

  return c.json({
    items: rows.map((r) => ({
      ...hydrateCluster(r),
      library: {
        id: r.library_id,
        status: r.status,
        highlights: r.highlights,
        personal_notes: r.personal_notes,
        collection_name: r.collection_name,
        read_completed: Boolean(r.read_completed),
        saved_at: r.saved_at,
        updated_at: r.updated_at,
      },
    })),
  });
});

app.post('/library', async (c) => {
  const body = await c.req.json();
  const sql = getSql();
  const now = new Date().toISOString();
  const id = crypto.randomUUID();

  const rows = (await sql`
    INSERT INTO library_items (id, cluster_id, status, highlights, personal_notes, collection_name, read_completed, created_at, updated_at)
    VALUES (
      ${id},
      ${body.cluster_id},
      ${body.status ?? 'saved'},
      ${body.highlights ?? ''},
      ${body.personal_notes ?? ''},
      ${body.collection_name ?? 'General'},
      ${Boolean(body.read_completed)},
      ${now},
      ${now}
    )
    ON CONFLICT (cluster_id) DO UPDATE SET
      status = COALESCE(${body.status ?? null}, library_items.status),
      highlights = COALESCE(${body.highlights ?? null}, library_items.highlights),
      personal_notes = COALESCE(${body.personal_notes ?? null}, library_items.personal_notes),
      collection_name = COALESCE(${body.collection_name ?? null}, library_items.collection_name),
      read_completed = COALESCE(${body.read_completed !== undefined ? Boolean(body.read_completed) : null}, library_items.read_completed),
      updated_at = ${now}
    RETURNING *
  `) as any[];

  return c.json(rows[0]);
});

app.delete('/library/:clusterId', async (c) => {
  const clusterId = c.req.param('clusterId');
  const sql = getSql();
  await sql`DELETE FROM library_items WHERE cluster_id = ${clusterId}`;
  return c.json({ ok: true });
});

// SOURCES MANAGEMENT
app.get('/sources', async (c) => {
  const sql = getSql();
  const rows = await sql`SELECT * FROM sources ORDER BY geography ASC, name ASC`;
  return c.json({ sources: rows });
});

app.post('/sources', async (c) => {
  const body = await c.req.json();
  const sql = getSql();
  const id = crypto.randomUUID();
  const rows = await sql`
    INSERT INTO sources (id, name, url, kind, geography, default_subject, is_active, is_serendipity, created_at)
    VALUES (
      ${id},
      ${body.name},
      ${body.url},
      ${body.kind ?? 'rss'},
      ${body.geography ?? 'global'},
      ${body.default_subject ?? 'Society & Current Affairs'},
      TRUE,
      ${Boolean(body.is_serendipity)},
      ${new Date().toISOString()}
    )
    RETURNING *
  `;
  return c.json(rows[0], 201);
});

app.patch('/sources/:id', async (c) => {
  const id = c.req.param('id');
  const body = await c.req.json();
  const sql = getSql();
  const rows = await sql`
    UPDATE sources SET is_active = ${Boolean(body.is_active)} WHERE id = ${id} RETURNING *
  `;
  return c.json(rows[0]);
});

app.delete('/sources/:id', async (c) => {
  const id = c.req.param('id');
  const sql = getSql();
  await sql`DELETE FROM sources WHERE id = ${id}`;
  return c.json({ ok: true });
});

// PREFERENCES
app.get('/preferences', async (c) => {
  const sql = getSql();
  const rows = (await sql`SELECT * FROM preferences WHERE id = 'default'`) as any[];
  const p = rows[0];
  return c.json({
    enabled_geographies: safeJson(p.enabled_geographies_json, []),
    subject_weights: safeJson(p.subject_weights_json, {}),
    morning_time: p.morning_time,
    evening_time: p.evening_time,
    serendipity_count: p.serendipity_count,
    edition_limit: p.edition_limit,
  });
});

app.put('/preferences', async (c) => {
  const body = await c.req.json();
  const sql = getSql();
  await sql`
    UPDATE preferences SET
      enabled_geographies_json = ${JSON.stringify(body.enabled_geographies ?? [])},
      subject_weights_json = ${JSON.stringify(body.subject_weights ?? {})},
      morning_time = ${body.morning_time ?? '07:00'},
      evening_time = ${body.evening_time ?? '19:00'},
      serendipity_count = ${Number(body.serendipity_count ?? 2)},
      edition_limit = ${Number(body.edition_limit ?? 12)},
      updated_at = ${new Date().toISOString()}
    WHERE id = 'default'
  `;
  return c.json({ ok: true });
});

// ON-DEMAND REFRESH / INGESTION
app.post('/ingest', async (c) => {
  const stats = await runIngestionPipeline({ maxAiCalls: 20 });
  return c.json(stats);
});

// PUSH NOTIFICATIONS
app.get('/push/public-key', (c) => {
  return c.json({ publicKey: getVapidPublicKey() });
});

app.post('/push/subscribe', async (c) => {
  const body = await c.req.json();
  const sql = getSql();
  if (!body?.endpoint || !body?.keys) {
    return c.json({ error: 'Invalid subscription' }, 400);
  }
  await sql`
    INSERT INTO push_subscriptions (endpoint, keys_json, created_at)
    VALUES (${body.endpoint}, ${JSON.stringify(body.keys)}, ${new Date().toISOString()})
    ON CONFLICT (endpoint) DO UPDATE SET keys_json = EXCLUDED.keys_json
  `;
  return c.json({ ok: true });
});

app.post('/push/unsubscribe', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const sql = getSql();
  if (body?.endpoint) {
    await sql`DELETE FROM push_subscriptions WHERE endpoint = ${body.endpoint}`;
  }
  return c.json({ ok: true });
});

app.post('/push/test', async (c) => {
  const result = await sendPushToAll({
    title: 'Readiculous',
    body: 'Edition alerts are active on this device.',
    url: '/',
  });
  return c.json(result);
});
