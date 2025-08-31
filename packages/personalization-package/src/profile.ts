import type { UserState, OnboardingInput } from "./types";

// Build a compact profile text from WhatsApp-collected fields for embedding.
// Joins known fields with commas; skips empty/undefined values.
export function buildProfileText(input: OnboardingInput = {}): string {
  const parts: string[] = [];
  const pushList = (xs?: string[]) => {
    if (xs && xs.length) parts.push(xs.join(", "));
  };
  if (input.city) parts.push(input.city);
  if (input.occupation) parts.push(input.occupation);
  pushList(input.interests);
  pushList(input.hobbies);
  pushList(input.websites);
  pushList(input.creators);
  return parts.join(", ");
}

export function makeUserState(vector: number[], input: OnboardingInput = {}): UserState {
  const interestsStr = (input.interests || []).join(", ");
  return {
    profileText: buildProfileText(input),
    base_vector: vector,
    vector,
    context: { city: input.city, interests: interestsStr },
    v_plus: [],
    v_minus: [],
    blockedIds: [],
  };
}

// Helper to append websites to onboarding profile (deduped)
export function addWebsitesToProfile(profile: OnboardingInput, sites: string[]): OnboardingInput {
  const existing = profile.websites ?? [];
  return { ...profile, websites: Array.from(new Set([...existing, ...sites])) };
}

// Helper to append creators to onboarding profile (deduped)
export function addCreatorsToProfile(profile: OnboardingInput, creators: string[]): OnboardingInput {
  const existing = profile.creators ?? [];
  return { ...profile, creators: Array.from(new Set([...existing, ...creators])) };
}


