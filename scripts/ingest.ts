import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import { runIngestionPipeline } from '../api/ingestEngine.js';

async function main() {
  console.log('[Readiculous] Starting content ingestion & intelligence pipeline...');
  const stats = await runIngestionPipeline({ maxAiCalls: 16 });
  console.log('[Readiculous] Ingestion complete:', stats);
  process.exit(0);
}

main().catch((err) => {
  console.error('[Readiculous] Ingestion failed:', err);
  process.exit(1);
});
