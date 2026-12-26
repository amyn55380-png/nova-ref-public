export function reconcileEvidenceSelection(
  foundIds: string[],
  knownIds: string[] | null,
  selectedId: string | null,
): {
  selectedId: string | null;
  knownIds: readonly string[];
  addedIds: readonly string[];
};
