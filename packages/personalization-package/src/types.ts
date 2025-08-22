// Core types used by the personalization package

export type Article = {
  id: string;
  url: string;
  publisher?: string;
  publishedAt?: string;
  title: string;
  text: string;
  embedding: number[];
};

export type ContentItem = {
  id: string;
  type: "news" | "promo" | "travel" | "local";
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
  hobby?: string;
  pet?: string;
  city?: string;
  tripDest?: string;
  tripDate?: string;
  interests?: string; // comma-separated list
};

export type UserState = {
  profileText?: string;
  base_vector: number[]; // starting vector from embedding the profile
  vector: number[];      // live vector (base + feedback)
  context: UserContext;
  v_plus: number[][];    // recent liked item vectors
  v_minus: number[][];   // recent disliked item vectors
  blockedIds?: string[]; // ids hidden by feedback
};


