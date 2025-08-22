// Helper to extract the first embedding vector from a variety of shapes
export function pickVector(data: any): number[] | null {
  const list =
    (Array.isArray(data?.embeddings) && data.embeddings) ||
    (Array.isArray(data?.vectors) && data.vectors) ||
    null;
  if (!list || !Array.isArray(list[0])) return null;
  return list[0] as number[];
}


