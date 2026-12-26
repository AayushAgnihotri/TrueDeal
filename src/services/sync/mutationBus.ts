import { SyncOperationType, SyncRecordKind } from './types';

export interface DomainMutationEvent {
  recordKind: SyncRecordKind;
  localId: string;
  title: string;
  operation: SyncOperationType;
  payload: unknown;
  archived?: boolean;
}

type MutationListener = (event: DomainMutationEvent) => void;

const listeners = new Set<MutationListener>();

export function registerMutationListener(fn: MutationListener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function emitDomainMutation(event: DomainMutationEvent): void {
  for (const fn of listeners) {
    fn(event);
  }
}
