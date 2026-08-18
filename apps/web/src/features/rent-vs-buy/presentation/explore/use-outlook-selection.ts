'use client';

import { useCallback, useMemo, useState } from 'react';

export type Mode = 'exp' | 'wealth';
export type Level = 'regions' | 'munis';

// What the rail currently reflects. Precedence: pinned muni → hovered shape →
// drilled-region context → nothing.
export type RailTarget =
  | { kind: 'region'; id: number; pinned: false; context: boolean }
  | { kind: 'muni'; slug: string; pinned: boolean }
  | null;

interface SelectionState {
  mode: Mode;
  level: Level;
  regionId: number | null; // region drilled into (munis level)
  pinSlug: string | null; // locked municipality (persists through hover)
  hoverKind: 'region' | 'muni' | null;
  hoverId: number | string | null; // regionId or slug
}

const INITIAL: SelectionState = {
  mode: 'exp',
  level: 'regions',
  regionId: null,
  pinSlug: null,
  hoverKind: null,
  hoverId: null,
};

export interface OutlookSelection {
  state: SelectionState;
  railTarget: RailTarget;
  setMode: (mode: Mode) => void;
  drillInto: (regionId: number) => void;
  backToRegions: () => void;
  hoverEnter: (kind: 'region' | 'muni', id: number | string) => void;
  hoverLeave: (kind: 'region' | 'muni', id: number | string) => void;
  activate: (kind: 'region' | 'muni', id: number | string) => void;
}

// Owns the entire map interaction state machine (ported from the approved
// wireframe). Renderer components stay dumb and receive derived data.
export function useOutlookSelection(): OutlookSelection {
  const [state, setState] = useState<SelectionState>(INITIAL);

  const setMode = useCallback((mode: Mode) => setState((s) => ({ ...s, mode })), []);

  const drillInto = useCallback((regionId: number) => {
    setState((s) => ({ ...s, level: 'munis', regionId, pinSlug: null, hoverKind: null, hoverId: null }));
  }, []);

  const backToRegions = useCallback(() => {
    setState((s) => ({ ...s, level: 'regions', regionId: null, pinSlug: null, hoverKind: null, hoverId: null }));
  }, []);

  const hoverEnter = useCallback((kind: 'region' | 'muni', id: number | string) => {
    setState((s) => ({ ...s, hoverKind: kind, hoverId: id }));
  }, []);

  const hoverLeave = useCallback((kind: 'region' | 'muni', id: number | string) => {
    setState((s) => (s.hoverKind === kind && s.hoverId === id ? { ...s, hoverKind: null, hoverId: null } : s));
  }, []);

  // Region → drill in. Municipality → toggle the persistent lock.
  const activate = useCallback(
    (kind: 'region' | 'muni', id: number | string) => {
      if (kind === 'region') {
        drillInto(id as number);
        return;
      }
      const slug = id as string;
      setState((s) => ({ ...s, pinSlug: s.pinSlug === slug ? null : slug }));
    },
    [drillInto],
  );

  const railTarget = useMemo<RailTarget>(() => {
    if (state.pinSlug) return { kind: 'muni', slug: state.pinSlug, pinned: true };
    if (state.hoverKind === 'muni') return { kind: 'muni', slug: state.hoverId as string, pinned: false };
    if (state.hoverKind === 'region') return { kind: 'region', id: state.hoverId as number, pinned: false, context: false };
    if (state.level === 'munis' && state.regionId != null) return { kind: 'region', id: state.regionId, pinned: false, context: true };
    return null;
  }, [state]);

  return { state, railTarget, setMode, drillInto, backToRegions, hoverEnter, hoverLeave, activate };
}
