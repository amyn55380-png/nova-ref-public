/**
 * Reconcile the newest-first local evidence list with the previously observed IDs.
 * The first load establishes a baseline; later loads select the newest newly-added
 * case, otherwise preserving the current selection when it still exists.
 */
export function reconcileEvidenceSelection(foundIds, knownIds, selectedId) {
  const ids = Array.isArray(foundIds) ? foundIds.filter(id => typeof id === 'string') : [];
  const known = knownIds === null ? null : new Set(Array.isArray(knownIds) ? knownIds : []);
  if (known === null) {
    return Object.freeze({
      selectedId: selectedId && ids.includes(selectedId) ? selectedId : (ids[0] ?? null),
      knownIds: Object.freeze([...ids]),
      addedIds: Object.freeze([]),
    });
  }

  const addedIds = ids.filter(id => !known.has(id));
  for (const id of ids) known.add(id);
  const nextSelectedId = addedIds.length > 0
    ? addedIds[0]
    : (selectedId && ids.includes(selectedId) ? selectedId : (ids[0] ?? null));

  return Object.freeze({
    selectedId: nextSelectedId,
    knownIds: Object.freeze([...known]),
    addedIds: Object.freeze(addedIds),
  });
}
