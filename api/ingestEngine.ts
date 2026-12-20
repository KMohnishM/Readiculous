import { XMLParser } from 'fast-xml-parser';
import { ensureSchema, getSql } from './db.js';
import { GeographyId, SUBJECTS, SubjectName } from './constants.js';

export interface RawItem {
  title: string;
  url: string;
  publisher: string;
  description: string;
  publishedAt: string;
  geography: GeographyId;
  subject: SubjectName;
  isSerendipity: boolean;
  isLongform: boolean;
}

export interface ClusterDraft {
  dedupeKey: string;
  title: string;
  geography: GeographyId;
  subject: SubjectName;
  isSerendipity: boolean;
  isLongform: boolean;
  isDeveloping: boolean;
  descriptions: string[];
  sources: { publisher: string; title: string; url: string; published_at: string }[];
  publishedAt: string;
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
});

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with',
  'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'has', 'have', 'had',
  'that', 'this', 'it', 'its', 'after', 'over', 'into', 'says', 'new', 'amid', 'how',
  'why', 'what', 'when', 'who', 'will', 'may', 'can', 'india', 'news',
]);

function stripHtml(raw: string): string {
  return String(raw || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

function jaccard(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function inferGeography(text: string, fallback: GeographyId): GeographyId {
  const lower = text.toLowerCase();
  if (lower.includes('visakhapatnam') || lower.includes('vizag')) return 'visakhapatnam';
  if (lower.includes('hyderabad') || lower.includes('cyberabad') || lower.includes('ghmc')) return 'hyderabad';
  if (lower.includes('andhra pradesh') || lower.includes('amaravati') || lower.includes('vijayawada') || lower.includes('tirupati')) return 'ap';
  if (lower.includes('telangana') || lower.includes('warangal') || lower.includes('khammam')) return 'telangana';
  return fallback;
}

function inferSubject(text: string, fallback: SubjectName): SubjectName {
  const l = text.toLowerCase();
  if (/\b(ai|artificial intelligence|llm|startup|software|tech|semiconductor|cyber)\b/.test(l)) return 'Technology, AI & Startups';
  if (/\b(space|isro|nasa|quantum|physics|biology|research|arxiv|study|scientist)\b/.test(l)) return 'Science, Research & Space';
  if (/\b(rbi|bank|banking|corporate|merger|ipo|revenue|profit|fintech)\b/.test(l)) return 'Business, Banking & Finance';
  if (/\b(gdp|inflation|economy|market|sensex|nifty|tariff|trade|fiscal|rupee)\b/.test(l)) return 'Economics & Financial Markets';
  if (/\b(election|parliament|minister|cabinet|diplomacy|geopolitics|bill|supreme court|summit)\b/.test(l)) return 'Politics & Geopolitics';
  if (/\b(university|iit|scholarship|exam|fellowship|education|students|campus)\b/.test(l)) return 'Education & Research Opportunities';
  if (/\b(hospital|vaccine|disease|cancer|medical|health|clinical|who|doctor)\b/.test(l)) return 'Healthcare & Medical';
  if (/\b(climate|solar|renewable|carbon|pollution|flood|monsoon|forest|sustainability)\b/.test(l)) return 'Environment & Sustainability';
  if (/\b(philosophy|psychology|cognitive|ethics|consciousness|stoic|mental)\b/.test(l)) return 'Philosophy & Psychology';
  if (/\b(history|archaeolog|ancient|heritage|museum|century|excavation)\b/.test(l)) return 'History & Discoveries';
  if (/\b(cricket|football|olympic|badminton|chess|ipl|tournament|match)\b/.test(l)) return 'Sports';
  if (/\b(cinema|film|book|novel|music|theatre|festival|art|oscars)\b/.test(l)) return 'Arts, Cinema & Books';
  if (/\b(culture|tradition|language|cuisine|literature)\b/.test(l)) return 'Culture & General Knowledge';
  return fallback;
}

async function fetchRssOrAtom(source: {
  id?: string;
  name: string;
  url: string;
  kind: string;
  geography: GeographyId;
  default_subject: SubjectName;
  is_serendipity: boolean;
}): Promise<RawItem[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(source.url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Readiculous/1.0 (+personal-reader)' },
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const xml = await res.text();
    const parsed = xmlParser.parse(xml);

    const items: RawItem[] = [];

    // RSS 2.0
    const rssItems = parsed?.rss?.channel?.item;
    if (rssItems) {
      const arr = Array.isArray(rssItems) ? rssItems : [rssItems];
      for (const it of arr.slice(0, 10)) {
        const title = stripHtml(it.title ?? '');
        const link = typeof it.link === 'string' ? it.link : it.link?.['@_href'] ?? '';
        const desc = stripHtml(it.description ?? it['content:encoded'] ?? '');
        const pub = it.pubDate ? new Date(it.pubDate).toISOString() : new Date().toISOString();
        if (!title || !link) continue;
        const combined = `${title} ${desc}`;
        items.push({
          title,
          url: link,
          publisher: source.name.split('—')[0].trim(),
          description: desc.slice(0, 700),
          publishedAt: isNaN(Date.parse(pub)) ? new Date().toISOString() : pub,
          geography: inferGeography(combined, source.geography),
          subject: inferSubject(combined, source.default_subject),
          isSerendipity: Boolean(source.is_serendipity),
          isLongform: source.id === 'aeon-essays' || source.id === 'smithsonian-history' || desc.length > 500,
        });
      }
      return items;
    }

    // Atom (arXiv or standard Atom)
    const entries = parsed?.feed?.entry;
    if (entries) {
      const arr = Array.isArray(entries) ? entries : [entries];
      for (const en of arr.slice(0, 8)) {
        const title = stripHtml(en.title?.['#text'] ?? en.title ?? '');
        let link = '';
        if (Array.isArray(en.link)) {
          link = en.link.find((l: any) => l['@_rel'] === 'alternate')?.['@_href'] ?? en.link[0]?.['@_href'] ?? '';
        } else if (typeof en.link === 'object') {
          link = en.link?.['@_href'] ?? '';
        } else if (typeof en.link === 'string') {
          link = en.link;
        }
        const desc = stripHtml(en.summary?.['#text'] ?? en.summary ?? en.content ?? '');
        const pub = en.published || en.updated || new Date().toISOString();
        if (!title || !link) continue;
        items.push({
          title,
          url: link,
          publisher: source.kind === 'arxiv' ? 'arXiv' : source.name.split('—')[0].trim(),
          description: desc.slice(0, 750),
          publishedAt: isNaN(Date.parse(pub)) ? new Date().toISOString() : new Date(pub).toISOString(),
          geography: source.geography,
          subject: inferSubject(`${title} ${desc}`, source.default_subject),
          isSerendipity: Boolean(source.is_serendipity),
          isLongform: source.kind === 'arxiv' || desc.length > 450,
        });
      }
    }

    return items;
  } catch {
    return [];
  }
}

async function fetchNewsData(source: { url: string; geography: GeographyId; default_subject: SubjectName }): Promise<RawItem[]> {
  const apiKey = process.env.NEWSDATA_API_KEY;
  if (!apiKey) return [];
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch(`${source.url}&apikey=${encodeURIComponent(apiKey)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: any[] };
    const results = json.results ?? [];
    return results.slice(0, 10).map((r) => {
      const title = stripHtml(r.title ?? '');
      const desc = stripHtml(r.description ?? r.content ?? '');
      const combined = `${title} ${desc}`;
      return {
        title,
        url: r.link ?? '',
        publisher: r.source_name || r.source_id || 'NewsData',
        description: desc.slice(0, 700),
        publishedAt: r.pubDate ? new Date(r.pubDate).toISOString() : new Date().toISOString(),
        geography: inferGeography(combined, source.geography),
        subject: inferSubject(combined, source.default_subject),
        isSerendipity: false,
        isLongform: false,
      };
    }).filter((x) => x.title && x.url);
  } catch {
    return [];
  }
}

function isEnglishTitle(title: string): boolean {
  const asciiLetters = (title.match(/[a-zA-Z]/g) || []).length;
  return title.length > 0 && asciiLetters / title.length >= 0.45;
}

function clusterItems(rawItems: RawItem[]): ClusterDraft[] {
  const clusters: { tokens: string[]; draft: ClusterDraft }[] = [];

  for (const item of rawItems) {
    if (!isEnglishTitle(item.title)) continue;
    const tokens = tokenize(item.title);
    if (tokens.length < 2) continue;
    const dedupeKey = tokens.slice(0, 8).join('-');
    let matched = false;

    for (const c of clusters) {
      const sameUrl = c.draft.sources.some((s) => s.url === item.url);
      const sim = jaccard(tokens, c.tokens);
      if (sameUrl || sim >= 0.45) {
        if (!sameUrl) {
          c.draft.sources.push({
            publisher: item.publisher,
            title: item.title,
            url: item.url,
            published_at: item.publishedAt,
          });
        }
        if (item.description) c.draft.descriptions.push(item.description);
        c.draft.isDeveloping = c.draft.sources.length >= 2;
        if (item.geography === 'hyderabad' || item.geography === 'visakhapatnam' || item.geography === 'ap' || item.geography === 'telangana') {
          c.draft.geography = item.geography;
        }
        matched = true;
        break;
      }
    }

    if (!matched) {
      clusters.push({
        tokens,
        draft: {
          dedupeKey,
          title: item.title,
          geography: item.geography,
          subject: item.subject,
          isSerendipity: item.isSerendipity,
          isLongform: item.isLongform,
          isDeveloping: false,
          descriptions: item.description ? [item.description] : [],
          sources: [
            {
              publisher: item.publisher,
              title: item.title,
              url: item.url,
              published_at: item.publishedAt,
            },
          ],
          publishedAt: item.publishedAt,
        },
      });
    }
  }

  return clusters.map((c) => c.draft);
}

interface AiSynthesis {
  subject?: SubjectName;
  summary: string;
  why_it_matters: string;
  historical_context: string;
  facts: string[];
  analysis: string[];
  opinions: string[];
  speculation: string[];
  perspectives: string[];
  reading_minutes: number;
  importance_score: number;
  why_recommended: string;
}

async function synthesizeWithGemini(draft: ClusterDraft): Promise<AiSynthesis | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const sourceBlock = draft.sources
    .map((s, i) => `Source ${i + 1} (${s.publisher}): ${s.title}`)
    .join('\n');
  const contextBlock = draft.descriptions.slice(0, 3).join('\n---\n').slice(0, 1800);

  const prompt = `You are an objective, calm editorial intelligence assistant for a personal reader.
Analyze this story cluster and return ONLY valid JSON with these exact keys:
{
  "subject": "Pick the single best match from: ${SUBJECTS.join(' | ')}",
  "summary": "2-3 concise, factual sentences summarizing the core development without clickbait.",
  "why_it_matters": "1-2 sentences explaining why this development is significant.",
  "historical_context": "1-2 sentences of relevant background or historical context.",
  "facts": ["1-3 verified facts directly supported by the sources"],
  "analysis": ["1-2 analytical takeaways"],
  "opinions": ["any opinionated claims if present, else empty array"],
  "speculation": ["any unconfirmed speculation/projections if present, else empty array"],
  "perspectives": ["if 2+ sources exist, list distinct viewpoints; if single source, return ['Single source — additional perspectives unavailable']"],
  "reading_minutes": 3,
  "importance_score": 70,
  "why_recommended": "1 short phrase explaining relevance (e.g. 'Key Hyderabad infrastructure update' or 'Outside-bubble science insight')"
}

Title: ${draft.title}
Geography: ${draft.geography}
Default Subject: ${draft.subject}
Sources:
${sourceBlock}

Excerpts:
${contextBlock}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as any;
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;
    const parsed = JSON.parse(text);
    const validSubject = (SUBJECTS as readonly string[]).includes(parsed.subject)
      ? (parsed.subject as SubjectName)
      : draft.subject;
    return {
      subject: validSubject,
      summary: String(parsed.summary || draft.descriptions[0] || draft.title),
      why_it_matters: String(parsed.why_it_matters || ''),
      historical_context: String(parsed.historical_context || ''),
      facts: Array.isArray(parsed.facts) ? parsed.facts.map(String) : [],
      analysis: Array.isArray(parsed.analysis) ? parsed.analysis.map(String) : [],
      opinions: Array.isArray(parsed.opinions) ? parsed.opinions.map(String) : [],
      speculation: Array.isArray(parsed.speculation) ? parsed.speculation.map(String) : [],
      perspectives: Array.isArray(parsed.perspectives) ? parsed.perspectives.map(String) : [],
      reading_minutes: Number(parsed.reading_minutes) || (draft.isLongform ? 7 : 3),
      importance_score: Math.min(100, Math.max(10, Number(parsed.importance_score) || 60)),
      why_recommended: String(parsed.why_recommended || `${draft.subject} · ${draft.geography}`),
    };
  } catch {
    return null;
  }
}

function buildFallbackSynthesis(draft: ClusterDraft): AiSynthesis {
  const baseDesc = draft.descriptions[0] || draft.title;
  const multi = draft.sources.length >= 2;
  return {
    summary: baseDesc.length > 260 ? `${baseDesc.slice(0, 257)}...` : baseDesc,
    why_it_matters: `Relevant ${draft.subject.toLowerCase()} development in ${draft.geography.toUpperCase()}.`,
    historical_context: 'Summarized directly from the original publisher feed.',
    facts: [draft.title],
    analysis: multi ? [`Covered across ${draft.sources.length} sources (${draft.sources.map((s) => s.publisher).join(', ')}).`] : [],
    opinions: [],
    speculation: [],
    perspectives: multi
      ? draft.sources.map((s) => `${s.publisher}: ${s.title}`)
      : ['Single source — additional perspectives unavailable'],
    reading_minutes: draft.isLongform ? 7 : 3,
    importance_score: Math.min(95, 55 + draft.sources.length * 12 + (draft.geography === 'hyderabad' || draft.geography === 'visakhapatnam' ? 10 : 0)),
    why_recommended: draft.isSerendipity
      ? `Outside-bubble discovery in ${draft.subject}`
      : `Matches your ${draft.geography} & ${draft.subject} focus`,
  };
}

export function getIstDateAndEdition(): { dateStr: string; editionType: 'morning' | 'evening' } {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 3600 * 1000;
  const ist = new Date(istMs);
  const dateStr = ist.toISOString().slice(0, 10);
  const hour = ist.getUTCHours();
  return {
    dateStr,
    editionType: hour < 14 ? 'morning' : 'evening',
  };
}

export async function runIngestionPipeline(options?: { maxAiCalls?: number }) {
  await ensureSchema();
  const sql = getSql();
  // Purge legacy broken empty-dedupeKey clusters if any
  await sql`DELETE FROM story_clusters WHERE dedupe_key = '' OR length(dedupe_key) < 3`;

  const maxAiCalls = options?.maxAiCalls ?? 22;

  const activeSources = (await sql`SELECT * FROM sources WHERE is_active = TRUE`) as any[];

  const fetchedBatches = await Promise.all(
    activeSources.map((src) => {
      if (src.kind === 'newsdata') return fetchNewsData(src);
      return fetchRssOrAtom(src);
    })
  );

  const allRaw = fetchedBatches.flat();
  const clusters = clusterItems(allRaw);

  // Sort by multi-source signal + recency
  clusters.sort((a, b) => {
    const scoreA = a.sources.length * 20 + Date.parse(a.publishedAt) / 1e11;
    const scoreB = b.sources.length * 20 + Date.parse(b.publishedAt) / 1e11;
    return scoreB - scoreA;
  });

  // Select up to 30 diverse clusters: balance across Geographies, Subjects, and Serendipity
  const selected: ClusterDraft[] = [];
  const usedKeys = new Set<string>();
  const subjectCounts = new Map<string, number>();

  const pickNext = (predicate: (c: ClusterDraft) => boolean): ClusterDraft | null => {
    // Prefer a subject with the lowest count so topics are broadly distributed
    const candidates = clusters.filter((c) => !usedKeys.has(c.dedupeKey) && predicate(c));
    if (!candidates.length) return null;
    candidates.sort((a, b) => (subjectCounts.get(a.subject) ?? 0) - (subjectCounts.get(b.subject) ?? 0));
    const chosen = candidates[0];
    usedKeys.add(chosen.dedupeKey);
    subjectCounts.set(chosen.subject, (subjectCounts.get(chosen.subject) ?? 0) + 1);
    return chosen;
  };

  // 1. Reserve 3 serendipity / outside-bubble slots first
  for (let i = 0; i < 3; i++) {
    const s = pickNext((c) => c.isSerendipity);
    if (s) selected.push(s);
  }

  // 2. Round-robin across all 6 geographies while preferring underrepresented subjects
  const geoOrder: GeographyId[] = ['global', 'national', 'ap', 'telangana', 'hyderabad', 'visakhapatnam'];
  for (let round = 0; round < 5 && selected.length < 30; round++) {
    for (const g of geoOrder) {
      if (selected.length >= 30) break;
      const item = pickNext((c) => c.geography === g);
      if (item) selected.push(item);
    }
  }

  // 3. Fill any remaining slots up to 30 with underrepresented subjects
  while (selected.length < 30) {
    const extra = pickNext(() => true);
    if (!extra) break;
    selected.push(extra);
  }

  let aiCalls = 0;
  let aiSuccesses = 0;
  const savedClusterIds: string[] = [];
  const nowIso = new Date().toISOString();

  for (const draft of selected) {
    // Check if dedupe_key already exists recently (last 48h)
    const existing = (await sql`
      SELECT id, sources_json, timeline_json FROM story_clusters
      WHERE dedupe_key = ${draft.dedupeKey}
      LIMIT 1
    `) as any[];

    if (existing.length > 0) {
      const cur = existing[0];
      const existingSources = JSON.parse(cur.sources_json || '[]');
      const mergedUrls = new Set(existingSources.map((s: any) => s.url));
      let added = false;
      for (const s of draft.sources) {
        if (!mergedUrls.has(s.url)) {
          existingSources.push(s);
          added = true;
        }
      }
      if (added) {
        const timeline = JSON.parse(cur.timeline_json || '[]');
        timeline.push({
          time: nowIso,
          note: `New coverage added from ${draft.sources[0]?.publisher}`,
        });
        await sql`
          UPDATE story_clusters
          SET sources_json = ${JSON.stringify(existingSources)},
              is_developing = TRUE,
              timeline_json = ${JSON.stringify(timeline)}
          WHERE id = ${cur.id}
        `;
      }
      savedClusterIds.push(cur.id);
      continue;
    }

    let synth: AiSynthesis | null = null;
    if (aiCalls < maxAiCalls) {
      aiCalls++;
      synth = await synthesizeWithGemini(draft);
      if (synth) aiSuccesses++;
    }
    if (!synth) {
      synth = buildFallbackSynthesis(draft);
    }

    const id = crypto.randomUUID();
    const timeline = draft.sources.map((s) => ({
      time: s.published_at,
      note: `${s.publisher}: ${s.title}`,
    }));

    const finalSubject = synth.subject ?? draft.subject;

    await sql`
      INSERT INTO story_clusters (
        id, title, dedupe_key, geography, subject, is_serendipity, is_developing, is_longform,
        summary, why_it_matters, historical_context, facts_json, analysis_json, opinions_json,
        speculation_json, perspectives_json, timeline_json, sources_json, why_recommended,
        reading_minutes, importance_score, published_at, created_at
      ) VALUES (
        ${id}, ${draft.title}, ${draft.dedupeKey}, ${draft.geography}, ${finalSubject},
        ${draft.isSerendipity}, ${draft.isDeveloping}, ${draft.isLongform},
        ${synth.summary}, ${synth.why_it_matters}, ${synth.historical_context},
        ${JSON.stringify(synth.facts)}, ${JSON.stringify(synth.analysis)},
        ${JSON.stringify(synth.opinions)}, ${JSON.stringify(synth.speculation)},
        ${JSON.stringify(synth.perspectives)}, ${JSON.stringify(timeline)},
        ${JSON.stringify(draft.sources)}, ${synth.why_recommended},
        ${synth.reading_minutes}, ${synth.importance_score}, ${draft.publishedAt}, ${nowIso}
      )
    `;
    savedClusterIds.push(id);
  }

  // Build Today's finite Morning or Evening Edition (deduplicated)
  const prefsRows = (await sql`SELECT * FROM preferences WHERE id = 'default'`) as any[];
  const editionLimit = prefsRows[0]?.edition_limit ?? 20;
  const editionClusterIds = Array.from(new Set(savedClusterIds)).slice(0, editionLimit);
  const { dateStr, editionType } = getIstDateAndEdition();
  const editionId = `${dateStr}-${editionType}`;

  await sql`
    INSERT INTO editions (id, edition_date, edition_type, cluster_ids_json, headline_note, created_at)
    VALUES (
      ${editionId},
      ${dateStr},
      ${editionType},
      ${JSON.stringify(editionClusterIds)},
      ${`${editionType === 'morning' ? 'Morning' : 'Evening'} Briefing · ${editionClusterIds.length} curated stories across Global, India, AP, Telangana, Hyderabad & Visakhapatnam.`},
      ${nowIso}
    )
    ON CONFLICT (edition_date, edition_type) DO UPDATE SET
      cluster_ids_json = EXCLUDED.cluster_ids_json,
      headline_note = EXCLUDED.headline_note,
      created_at = EXCLUDED.created_at
  `;

  // Auto-prune editions and unbookmarked clusters older than 90 days to stay well within Neon free tier
  const cutoff = new Date(Date.now() - 90 * 86400_000);
  const cutoffDate = cutoff.toISOString().slice(0, 10);
  const cutoffIso = cutoff.toISOString();
  await sql`DELETE FROM editions WHERE edition_date < ${cutoffDate}`;
  await sql`
    DELETE FROM story_clusters
    WHERE created_at < ${cutoffIso}
      AND id NOT IN (SELECT cluster_id FROM library_items)
  `;

  return {
    sourcesScanned: activeSources.length,
    rawFetched: allRaw.length,
    clustersProcessed: selected.length,
    aiSynthesized: aiSuccesses,
    editionId,
    editionCount: editionClusterIds.length,
  };
}
