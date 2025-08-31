import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { ingestContent, generateUserDigests, cleanupOldDigestMessages } from '@/inngest/functions';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    ingestContent,
    generateUserDigests,
    cleanupOldDigestMessages,
  ],
});

