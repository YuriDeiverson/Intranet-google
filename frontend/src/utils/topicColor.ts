import type React from 'react';

const LEGACY_TOPIC_HEX: Record<string, string> = {
  blue: '#1d4ed8',
  red: '#dc2626',
  slate: '#0f172a',
  emerald: '#059669',
  amber: '#d97706',
};

export function resolveTopicHex(color?: string): string {
  if (!color) return '#1d4ed8';
  if (LEGACY_TOPIC_HEX[color]) return LEGACY_TOPIC_HEX[color];
  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(color)) return color;
  return '#1d4ed8';
}

export function getTopicChipStyle(color?: string): React.CSSProperties {
  const hex = resolveTopicHex(color);
  return {
    color: hex,
    backgroundColor: `${hex}14`,
    borderColor: `${hex}40`,
  };
}
