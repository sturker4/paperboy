import { pgTable, text, jsonb, timestamp, varchar, customType } from 'drizzle-orm/pg-core';

// Note: You need to enable the pgvector extension in your Neon DB settings.
// In the Neon SQL Editor, run: CREATE EXTENSION IF NOT EXISTS vector;
// We use a simple custom type to map to the Postgres "vector" type for typing support.
// This fixes the Drizzle type error caused by using raw SQL in column definitions.
const vector1536 = customType<{ data: number[] }>({
  dataType() {
    // Postgres pgvector type with 1536 dimensions
    return 'vector(1536)';
  },
});

export const users = pgTable('users', {
  id: varchar('id', { length: 256 }).primaryKey(), // Clerk User ID
  whatsappNumber: text('whatsapp_number').notNull().unique(),
  onboardingData: jsonb('onboarding_data'), // Store interests, city, etc.
  // OpenAI's text-embedding-3-small has 1536 dimensions
  profileVector: vector1536('profile_vector'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const articles = pgTable('articles', {
  id: varchar('id', { length: 256 }).primaryKey(), // e.g., a CUID
  url: text('url').notNull().unique(),
  publisher: text('publisher'),
  publishedAt: timestamp('published_at'),
  title: text('title').notNull(),
  textContent: text('text_content').notNull(),
  embedding: vector1536('embedding'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});