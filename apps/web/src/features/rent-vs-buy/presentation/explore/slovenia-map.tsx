'use client';

import { memo } from 'react';

export interface MapShape {
  key: string;
  kind: 'region' | 'muni';
  id: number | string; // regionId or slug
  d: string;
  fill: string;
  interactive: boolean; // false ⇒ greyed / inert (no local data)
  pinned: boolean;
  hovered: boolean;
  title: string; // accessible name + native tooltip
}

export interface MapLabel {
  key: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
}

interface SloveniaMapProps {
  viewBox: string;
  shapes: MapShape[];
  labels: MapLabel[];
  reducedMotion: boolean;
  onEnter: (kind: 'region' | 'muni', id: number | string) => void;
  onLeave: (kind: 'region' | 'muni', id: number | string) => void;
  onActivate: (kind: 'region' | 'muni', id: number | string) => void;
}

function strokeFor(s: MapShape): { stroke: string; width: number; opacity: number } {
  if (!s.interactive) return { stroke: '#cbd5e1', width: 0.8, opacity: 0.6 };
  if (s.pinned) return { stroke: '#0f172a', width: 2.6, opacity: 1 };
  if (s.hovered) return { stroke: '#0f172a', width: 1.8, opacity: 0.9 };
  return { stroke: '#334155', width: 1, opacity: 0.55 };
}

function fillOpacityFor(s: MapShape): number {
  if (!s.interactive) return 0.5;
  if (s.pinned) return 1;
  if (s.hovered) return 0.95;
  return 0.85;
}

const LABEL_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-sans)',
  fontWeight: 600,
  fill: '#ffffff',
  paintOrder: 'stroke',
  stroke: 'rgba(15,23,42,.78)',
  strokeLinejoin: 'round',
  pointerEvents: 'none',
  userSelect: 'none',
};

// Pure SVG renderer — no business logic. Receives fully-resolved shapes/labels
// and reports interaction intents upward.
export const SloveniaMap = memo(function SloveniaMap({
  viewBox,
  shapes,
  labels,
  reducedMotion,
  onEnter,
  onLeave,
  onActivate,
}: SloveniaMapProps) {
  const transition = reducedMotion
    ? undefined
    : 'fill .15s ease, fill-opacity .15s ease, stroke .12s ease, stroke-width .12s ease, stroke-opacity .12s ease';

  return (
    <svg
      viewBox={viewBox}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Map of Slovenia"
      style={{ display: 'block', width: '100%', height: 'auto' }}
    >
      {shapes.map((s) => {
        const st = strokeFor(s);
        const interactive = s.interactive;
        return (
          <path
            key={s.key}
            d={s.d}
            fill={s.fill}
            fillOpacity={fillOpacityFor(s)}
            stroke={st.stroke}
            strokeWidth={st.width}
            strokeOpacity={st.opacity}
            vectorEffect="non-scaling-stroke"
            tabIndex={interactive ? 0 : undefined}
            role={interactive ? 'button' : undefined}
            aria-label={interactive ? s.title : undefined}
            style={{ cursor: interactive ? 'pointer' : 'default', outline: 'none', transition }}
            onMouseEnter={interactive ? () => onEnter(s.kind, s.id) : undefined}
            onMouseLeave={interactive ? () => onLeave(s.kind, s.id) : undefined}
            onFocus={interactive ? () => onEnter(s.kind, s.id) : undefined}
            onBlur={interactive ? () => onLeave(s.kind, s.id) : undefined}
            onClick={interactive ? () => onActivate(s.kind, s.id) : undefined}
            onKeyDown={
              interactive
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onActivate(s.kind, s.id);
                    }
                  }
                : undefined
            }
          >
            <title>{s.title}</title>
          </path>
        );
      })}
      {labels.map((l) => (
        <text
          key={l.key}
          x={l.x}
          y={l.y}
          fontSize={l.fontSize}
          textAnchor="middle"
          dominantBaseline="central"
          style={{ ...LABEL_STYLE, strokeWidth: l.fontSize * 0.34 }}
        >
          {l.text}
        </text>
      ))}
    </svg>
  );
});
