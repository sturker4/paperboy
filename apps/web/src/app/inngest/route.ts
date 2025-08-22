import { serve } from 'inngest/next';
import { inngest } from '@/inngest/client';
import { ingestContent, generateUserDigests } from '@/inngest/functions';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    ingestContent,
    generateUserDigests,
  ],
});