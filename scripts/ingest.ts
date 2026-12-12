import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import { runIngestionPipeline } from '../api/ingestEngine.js';
import { sendPushToAll } from '../api/push.js';

async function main() {
  console.log('[Readiculous] Starting content ingestion & intelligence pipeline...');
  const stats = await runIngestionPipeline({ maxAiCalls: 16 });
  console.log('[Readiculous] Ingestion complete:', stats);

  const label = stats.editionId.endsWith('morning') ? 'Morning' : 'Evening';
  const pushRes = await sendPushToAll({
    title: `Readiculous · ${label} Edition`,
    body: `${stats.editionCount} curated stories ready across Global, India, AP, Telangana, Hyd & Vizag.`,
    url: '/',
  });
  console.log('[Readiculous] Push notification result:', pushRes);
  process.exit(0);
}

main().catch((err) => {
  console.error('[Readiculous] Ingestion failed:', err);
  process.exit(1);
});
