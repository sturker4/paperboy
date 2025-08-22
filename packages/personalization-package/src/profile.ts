import type { UserState } from "./types";

export type OnboardingInput = {
  name?: string;
  age?: string;
  city?: string;
  interests?: string[];
  about?: string;
};

export function buildProfileText(input: OnboardingInput = {}): string {
  const interestsStr = (input.interests || []).join(", ");
  return `Name: ${input.name || ""}\nAge: ${input.age || ""}\nCity: ${input.city || ""}\nInterests: ${interestsStr}\nAbout: ${input.about || ""}`;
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


