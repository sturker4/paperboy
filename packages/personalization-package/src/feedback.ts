import type { UserState } from "./types";
import { l2Normalize } from "./math";

export function recomputeUserVector(user: UserState): number[] {
  const base = user.base_vector ?? user.vector;
  const dim = base.length;
  const out = new Array(dim).fill(0);

  const wBase = 0.8;
  const wPlus = 0.7;
  const wMinus = 0.6;

  for (let i = 0; i < dim; i++) out[i] += wBase * base[i];

  if (user.v_plus.length) {
    for (let i = 0; i < dim; i++) {
      let sum = 0;
      for (const v of user.v_plus) sum += v[i];
      out[i] += wPlus * (sum / user.v_plus.length);
    }
  }

  if (user.v_minus.length) {
    for (let i = 0; i < dim; i++) {
      let sum = 0;
      for (const v of user.v_minus) sum += v[i];
      out[i] -= wMinus * (sum / user.v_minus.length);
    }
  }

  return l2Normalize(out);
}

export function like(user: UserState, itemVector: number[]): UserState {
  const v_plus = [...user.v_plus, itemVector].slice(-3);
  const next: UserState = {
    ...user,
    v_plus,
    vector: recomputeUserVector({ ...user, v_plus }),
  };
  return next;
}

// Strong-like helper: boosts the user's vector strongly toward the item's embedding.
// Reuses existing like() mechanics by scaling the item vector by a weight.
// Default weight = 1.0 for a stronger pull than normal clicks.
export function strongLike(user: UserState, itemVector: number[], weight = 0.9): UserState {
  const scaled = itemVector.map((v) => v * weight);
  return like(user, scaled);
}

export function dislike(user: UserState, itemId: string, itemVector: number[]): UserState {
  const v_minus = [...user.v_minus, itemVector].slice(-3);
  const blockedIds = Array.from(new Set([...(user.blockedIds || []), itemId])).slice(-20);
  const next: UserState = {
    ...user,
    v_minus,
    blockedIds,
    vector: recomputeUserVector({ ...user, v_minus }),
  };
  return next;
}

/**
 * Softly nudge the user's vector toward the article on a click.
 * `weight` controls how strong the click signal is; default 0.3.
 */
export function click(
  user: UserState,
  itemVector: number[],
  weight = 0.3
): UserState {
  // Scale the article vector
  const scaled = itemVector.map((v) => v * weight);

  // Ensure v_plus exists
  const v_plus_old = Array.isArray(user.v_plus) ? user.v_plus : [];
  const v_plus = [...v_plus_old, scaled].slice(-3);

  const next: UserState = {
    ...user,
    v_plus,
    vector: recomputeUserVector({ ...user, v_plus }),
  };
  return next;
}