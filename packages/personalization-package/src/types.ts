// Core types used by the personalization package

// Alias for clarity when referring to user/embedding vectors.
export type UserVector = number[];

// Modernized onboarding input capturing fields collected via Web and WhatsApp.
export interface OnboardingInput {
  firstName?: string;      // collected on the web
  lastName?: string;       // collected on the web
  age?: number;            // collected on the web
  phoneNumber?: string;    // collected on the web (E.164)
  timezone?: string;       // collected on the web (IANA TZ)
  city?: string;           // collected via WhatsApp
  occupation?: string;     // via WhatsApp
  interests?: string[];    // via WhatsApp
  hobbies?: string[];      // via WhatsApp
  websites?: string[];     // via WhatsApp (favorite news domains)
  creators?: string[];     // via WhatsApp (favorite authors/podcasters)
  sendHourLocal?: number;  // minutes after midnight, via WhatsApp
}

// Refined article type used by ranking.
export interface Article {
  id: string;
  title: string;
  url: string;
  publishedAt: Date | string; // accept string for backwards-compat
  domain?: string;            // hostname (e.g., "nytimes.com")
  author?: string;
  topics?: string[];          // categories like ["World", "Technology"]
  type?: 'news' | 'analysis' | 'opinion' | 'blog' | 'promo' | 'social';
  language?: string;
  embedding: number[];
  isPromo?: boolean;          // light penalty if needed
}

// Optional user preferences for boosting known domains/authors.
export interface UserPreferences {
  favoriteDomains?: Record<string, number>; // domain → weight (0–1)
  favoriteAuthors?: Record<string, number>; // author → weight (0–1)
}

// Historical result item shape retained for backwards compatibility with callers.
export type ContentItem = {
  id: string;
  type: 'news' | 'analysis' | 'opinion' | 'blog' | 'promo' | 'social' | 'local';
  title: string;
  summary: string;
  tags: string[];
  region?: string;
  date?: string;
  vector: number[];
  url: string;
  publisher?: string;
};

export type UserContext = {
  city?: string;
  interests?: string; // comma-separated list
};

export type UserState = {
  profileText?: string;
  base_vector: UserVector; // starting vector from embedding the profile
  vector: UserVector;      // live vector (base + feedback)
  context: UserContext;
  v_plus: UserVector[];    // recent liked item vectors
  v_minus: UserVector[];   // recent disliked item vectors
  blockedIds?: string[];   // ids hidden by feedback
};


