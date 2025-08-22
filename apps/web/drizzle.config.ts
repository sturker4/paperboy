import { defineConfig } from 'drizzle-kit';
import 'dotenv/config'; // Make sure to install dotenv

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql', // 'postgresql' is the dialect for pg driver
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});