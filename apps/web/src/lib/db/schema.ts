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

// existing vector1536 definition
// Ensure pgvector receives bracketed representation: [v1,v2,...]
const vector1536 = customType<{ data: number[]; driverData: string }>({
  dataType() {
    return 'vector(1536)';
  },
  toDriver(value) {
    return `[${value.join(',')}]`;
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
