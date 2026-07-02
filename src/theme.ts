export const theme = {
  colors: {
    bg: '#0B1020',
    bgElevated: '#141A2E',
    surface: '#1B2240',
    border: '#2A3358',
    text: '#F5F7FF',
    textMuted: '#8C95B8',
    accent: '#7C5CFF',
    accentSoft: '#5641D6',
    success: '#34D399',
    danger: '#F87171',
    white: '#FFFFFF',
    black: '#000000',
  },
  radius: {
    sm: 8,
    md: 14,
    lg: 22,
    xl: 28,
  },
  spacing: {
    xs: 6,
    sm: 10,
    md: 16,
    lg: 24,
    xl: 32,
  },
} as const;

export const QR_PRESETS: { fg: string; bg: string; label: string }[] = [
  { fg: '#0B1020', bg: '#FFFFFF', label: 'Classic' },
  { fg: '#FFFFFF', bg: '#0B1020', label: 'Inverted' },
  { fg: '#7C5CFF', bg: '#FFFFFF', label: 'Violet' },
  { fg: '#34D399', bg: '#0B1020', label: 'Mint' },
  { fg: '#F472B6', bg: '#FFFFFF', label: 'Pink' },
  { fg: '#F59E0B', bg: '#0B1020', label: 'Amber' },
];
