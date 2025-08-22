## Paperboy Personalization (UI-agnostic)

Small TypeScript library packaging user modeling and ranking logic so you can swap UIs freely.

- Build a `UserState` from onboarding inputs and an embedding vector
- Recompute user vector with feedback (likes/dislikes)
- Score and rank articles by user preference
- Bring-your-own embedding provider

### API

```ts
import {
  type Article,
  type ContentItem,
  type UserState,
  type OnboardingInput,
  buildProfileText,
  makeUserState,
  recomputeUserVector,
  like,
  dislike,
  rankFromArticles,
} from "paperboy-personalization";
```

### Typical flow

```ts
// 1) Build canonical profile text from UI inputs
const profileText = buildProfileText({ name, age, city, interests, about });

// 2) Embed with your provider → vector: number[]
const vector = await embed([profileText]); // you provide

// 3) Create user state
let user = makeUserState(vector, { name, age, city, interests, about });

// 4) Rank content
const items = rankFromArticles(articles, user);

// 5) Feedback
user = like(user, items[0].vector);
user = dislike(user, items[1].id, items[1].vector);
```


