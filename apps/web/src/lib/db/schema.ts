import {
  pgTable,
  text,
  jsonb,
  timestamp,
  varchar,
  customType,
  integer,
  boolean,
} from 'drizzle-orm/pg-core';

// pgvector helper for 1536-d vectors
// - Serializes JS number[] to bracketed form "[v1,v2,...]" for pgvector
// - Parses driver string output back to number[]; returns null if column is NULL
const vector1536 = customType<{ data: number[] | null; driverData: string | null }>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value) {
    // Accept null to store SQL NULL
    if (value == null) return null;
    return `[${value.join(',')}]`;
  },
  fromDriver(value) {
    if (value == null) return null;
    // pgvector may return bracket or parenthesis form depending on version
    // Normalize by stripping [] or () and splitting by comma
    const trimmed = value.trim().replace(/^\[|^\(|\]$|\)$/g, '');
    if (!trimmed) return [];
    return trimmed
      .split(',')
      .map((s) => Number.parseFloat(s.trim()))
      .filter((n) => Number.isFinite(n));
  },
});

// USERS TABLE
export const users = pgTable('users', {
  id: varchar('id', { length: 256 }).primaryKey(),
  whatsappNumber: text('whatsapp_number').notNull().unique(),
  onboardingData: jsonb('onboarding_data'),
  profileVector: vector1536('profile_vector'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  timezone: text('timezone'),
  sendHourLocal: integer('send_hour_local'),
  lastDigestAt: timestamp('last_digest_at'),
  isActive: boolean('is_active').default(true).notNull(),
});

// ARTICLES TABLE (unchanged)
export const articles = pgTable('articles', {
  id: varchar('id', { length: 256 }).primaryKey(),
  url: text('url').notNull().unique(),
  publisher: text('publisher'),
  publishedAt: timestamp('published_at'),
  title: text('title').notNull(),
  textContent: text('text_content').notNull(),
  embedding: vector1536('embedding'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

 // CTR LINK TABLE: maps a short token to the real URL and user/article IDs
 export const clickLinks = pgTable('click_links', {
   token: varchar('token', { length: 64 }).primaryKey(),
   userId: varchar('user_id', { length: 256 }).notNull(),
   articleId: varchar('article_id', { length: 256 }).notNull(),
   url: text('url').notNull(),
   createdAt: timestamp('created_at').defaultNow().notNull(),
 });
 
// CTR EVENT TABLE: one row per link click
 export const clickEvents = pgTable('click_events', {
   id: varchar('id', { length: 256 }).primaryKey(),
   token: varchar('token', { length: 64 }).notNull(),
   userId: varchar('user_id', { length: 256 }).notNull(),
   articleId: varchar('article_id', { length: 256 }).notNull(),
   userAgent: text('user_agent'),
   ipHash: text('ip_hash'),
   ts: timestamp('ts').defaultNow().notNull(),
   isPreview: boolean('is_preview').default(false).notNull(),
 });
 
 // USER SOURCES TABLE: domains the user follows
 export const userSources = pgTable('user_sources', {
   id: varchar('id', { length: 256 }).primaryKey(),
   userId: varchar('user_id', { length: 256 }).notNull(),
   domain: text('domain').notNull(),
   createdAt: timestamp('created_at').defaultNow().notNull(),
  });
 
 // USER CREATORS TABLE: authors/creators the user follows
 export const userCreators = pgTable('user_creators', {
   id: varchar('id', { length: 256 }).primaryKey(),
   userId: varchar('user_id', { length: 256 }).notNull(),
   name: text('name').notNull(),
   createdAt: timestamp('created_at').defaultNow().notNull(),
 });

// DIGEST MESSAGES TABLE: map Twilio message SIDs to (user, article)
export const digestMessages = pgTable('digest_messages', {
  id: varchar('id', { length: 256 }).primaryKey(),
  userId: varchar('user_id', { length: 256 }).notNull(),
  articleId: varchar('article_id', { length: 256 }).notNull(),
  messageSid: varchar('message_sid', { length: 64 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
