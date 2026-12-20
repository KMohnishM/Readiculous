import { neon, neonConfig } from '@neondatabase/serverless';
import dns from 'node:dns';
import https from 'node:https';
import { DEFAULT_SOURCES, GEOGRAPHIES, SUBJECTS } from './constants.js';

// Fallback DNS resolution for local environments where ISP/router DNS blocks Neon CNAMEs
const resolver = new dns.Resolver();
resolver.setServers(['8.8.8.8', '1.1.1.1']);

neonConfig.fetchFunction = async (url: string, init?: RequestInit) => {
  try {
    return await fetch(url, init);
  } catch (err: any) {
    if (err?.cause?.code !== 'ENOTFOUND') throw err;
    const parsed = new URL(url);
    const ips = await new Promise<string[]>((resolve, reject) => {
      resolver.resolve4(parsed.hostname, (e, addresses) => (e ? reject(e) : resolve(addresses)));
    });
    const ip = ips[0];
    return new Promise<Response>((resolve, reject) => {
      const req = https.request(
        {
          host: ip,
          port: 443,
          path: parsed.pathname + parsed.search,
          method: init?.method || 'POST',
          servername: parsed.hostname,
          headers: {
            ...(init?.headers as Record<string, string>),
            Host: parsed.hostname,
          },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => {
            const body = Buffer.concat(chunks);
            resolve(
              new Response(body, {
                status: res.statusCode || 200,
                headers: res.headers as Record<string, string>,
              })
            );
          });
        }
      );
      req.on('error', reject);
      if (init?.body) req.write(init.body);
      req.end();
    });
  }
};

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');
  return neon(url);
}

let schemaPromise: Promise<void> | null = null;

export function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      const sql = getSql();

      await sql`
        CREATE TABLE IF NOT EXISTS sources (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          url TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'rss',
          geography TEXT NOT NULL DEFAULT 'global',
          default_subject TEXT NOT NULL DEFAULT 'Society & Current Affairs',
          is_active BOOLEAN NOT NULL DEFAULT TRUE,
          is_serendipity BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TEXT NOT NULL
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS story_clusters (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          dedupe_key TEXT NOT NULL,
          geography TEXT NOT NULL,
          subject TEXT NOT NULL,
          is_serendipity BOOLEAN NOT NULL DEFAULT FALSE,
          is_developing BOOLEAN NOT NULL DEFAULT FALSE,
          is_longform BOOLEAN NOT NULL DEFAULT FALSE,
          summary TEXT NOT NULL,
          why_it_matters TEXT NOT NULL DEFAULT '',
          historical_context TEXT NOT NULL DEFAULT '',
          facts_json TEXT NOT NULL DEFAULT '[]',
          analysis_json TEXT NOT NULL DEFAULT '[]',
          opinions_json TEXT NOT NULL DEFAULT '[]',
          speculation_json TEXT NOT NULL DEFAULT '[]',
          perspectives_json TEXT NOT NULL DEFAULT '[]',
          timeline_json TEXT NOT NULL DEFAULT '[]',
          sources_json TEXT NOT NULL DEFAULT '[]',
          why_recommended TEXT NOT NULL DEFAULT '',
          reading_minutes INTEGER NOT NULL DEFAULT 3,
          importance_score INTEGER NOT NULL DEFAULT 50,
          published_at TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS editions (
          id TEXT PRIMARY KEY,
          edition_date TEXT NOT NULL,
          edition_type TEXT NOT NULL,
          cluster_ids_json TEXT NOT NULL DEFAULT '[]',
          headline_note TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL,
          UNIQUE(edition_date, edition_type)
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS library_items (
          id TEXT PRIMARY KEY,
          cluster_id TEXT NOT NULL REFERENCES story_clusters(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'saved',
          highlights TEXT NOT NULL DEFAULT '',
          personal_notes TEXT NOT NULL DEFAULT '',
          collection_name TEXT NOT NULL DEFAULT 'General',
          read_completed BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          UNIQUE(cluster_id)
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS preferences (
          id TEXT PRIMARY KEY,
          enabled_geographies_json TEXT NOT NULL,
          subject_weights_json TEXT NOT NULL,
          morning_time TEXT NOT NULL DEFAULT '07:00',
          evening_time TEXT NOT NULL DEFAULT '19:00',
          serendipity_count INTEGER NOT NULL DEFAULT 3,
          edition_limit INTEGER NOT NULL DEFAULT 20,
          updated_at TEXT NOT NULL
        )
      `;

      await sql`
        CREATE TABLE IF NOT EXISTS push_subscriptions (
          endpoint TEXT PRIMARY KEY,
          keys_json TEXT NOT NULL,
          created_at TEXT NOT NULL
        )
      `;

      // Ensure all default sources exist (idempotent)
      const now = new Date().toISOString();
      for (const s of DEFAULT_SOURCES) {
        await sql`
          INSERT INTO sources (id, name, url, kind, geography, default_subject, is_active, is_serendipity, created_at)
          VALUES (${s.id}, ${s.name}, ${s.url}, ${s.kind}, ${s.geography}, ${s.default_subject}, TRUE, ${Boolean(s.is_serendipity)}, ${now})
          ON CONFLICT (id) DO NOTHING
        `;
      }

      // Seed default preferences if empty, or upgrade legacy 12-limit to 20
      const existingPrefs = await sql`SELECT id, edition_limit FROM preferences WHERE id = 'default'`;
      if (existingPrefs.length === 0) {
        const weights: Record<string, number> = {};
        SUBJECTS.forEach((sub) => {
          weights[sub] = 3;
        });
        await sql`
          INSERT INTO preferences (id, enabled_geographies_json, subject_weights_json, morning_time, evening_time, serendipity_count, edition_limit, updated_at)
          VALUES (
            'default',
            ${JSON.stringify(GEOGRAPHIES.map((g) => g.id))},
            ${JSON.stringify(weights)},
            '07:00',
            '19:00',
            3,
            20,
            ${new Date().toISOString()}
          )
        `;
      } else if (existingPrefs[0]?.edition_limit === 12) {
        await sql`UPDATE preferences SET edition_limit = 20, serendipity_count = 3 WHERE id = 'default'`;
      }
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}
