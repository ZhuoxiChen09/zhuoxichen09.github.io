import type { Archive, Mode } from '../engine/Archive';
import { createContext, useContext } from 'react';
import type { MouseEvent, RefObject } from 'react';
export interface ArchiveVisit {
  slug: string;
  windowY: number;
  shelfX: number;
  session: string;
}
export interface ArchiveNavigation {
  open: (slug: string, source: HTMLElement) => void;
  close: () => void;
}
export const ArchiveContext = createContext<ArchiveNavigation | null>(null);
export function useArchive() {
  const value = useContext(ArchiveContext);
  if (!value) throw Error('Archive context missing');
  return value;
}
export function ordinary(event: MouseEvent) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export const ArchiveBridge = createContext<{
  engine: RefObject<Archive | null>;
  onMode: (mode: Mode, index: number) => void;
} | null>(null);
