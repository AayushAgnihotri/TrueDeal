import {
  DependencyIssue,
  LifeMapDecisionEntry,
  LifeMapSources,
} from './types';

export function isEntryIncluded(entry: LifeMapDecisionEntry): boolean {
  return entry.status !== 'rejected' && entry.status !== 'cancelled';
}

/**
 * Prevents double-counting when both a Studio decision and its linked Twin are present,
 * and checks dependency ordering between decisions.
 */
export function resolveDependenciesAndDeduplicate(
  entries: LifeMapDecisionEntry[],
  sources: LifeMapSources,
): {
  includedEntries: LifeMapDecisionEntry[];
  skippedDoubleCountedTitles: string[];
  dependencyIssues: DependencyIssue[];
} {
  const activeOrPlanned = entries.filter(isEntryIncluded);

  // Collect studioWorkspaceIds represented by included Twin simulations
  const twinLinkedStudioIds = new Set<string>();
  for (const entry of activeOrPlanned) {
    if (entry.sourceKind === 'twin') {
      const twin = sources.twins.find((t) => t.id === entry.sourceId);
      if (twin?.studioWorkspaceId) {
        twinLinkedStudioIds.add(twin.studioWorkspaceId);
      }
    }
  }

  const includedEntries: LifeMapDecisionEntry[] = [];
  const skippedDoubleCountedTitles: string[] = [];

  for (const entry of activeOrPlanned) {
    if (
      entry.sourceKind === 'studio' &&
      twinLinkedStudioIds.has(entry.sourceId)
    ) {
      skippedDoubleCountedTitles.push(entry.title);
      continue;
    }
    includedEntries.push(entry);
  }

  const dependencyIssues: DependencyIssue[] = [];
  for (const entry of activeOrPlanned) {
    if (!entry.dependsOnEntryId) continue;
    const parent = entries.find((e) => e.id === entry.dependsOnEntryId);
    if (!parent) continue;
    if (!isEntryIncluded(parent)) {
      dependencyIssues.push({
        entryId: entry.id,
        entryTitle: entry.title,
        dependsOnTitle: parent.title,
        reason: `${entry.title} depends on ${parent.title}, which is currently ${parent.status}.`,
      });
    } else if (entry.startMonth < parent.startMonth) {
      dependencyIssues.push({
        entryId: entry.id,
        entryTitle: entry.title,
        dependsOnTitle: parent.title,
        reason: `${entry.title} starts in month ${entry.startMonth}, before prerequisite ${parent.title} (month ${parent.startMonth}).`,
      });
    }
  }

  return {
    includedEntries,
    skippedDoubleCountedTitles,
    dependencyIssues,
  };
}
