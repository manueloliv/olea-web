export const colors = {
  cream: '#faf6ee',
  paper: '#fffdf8',
  ink: '#343d2b',
  muted: '#5f6251',
  olive: '#485538',
  onOlive: '#fffaf0',
  clay: '#a34834',
  onClay: '#fffaf3',
  clayHover: '#8a3a2a',
  accent: '#923c2c',
  sage: '#e4ead9',
  rose: '#f4e0d8',
  beige: '#f3e9d7',
  line: '#aaa390',
  softLine: '#dfd5c6',
} as const;

export const darkColors = {
  cream: '#22251c',
  paper: '#2d3025',
  ink: '#f1eddd',
  muted: '#d2ccb7',
  olive: '#566744',
  onOlive: '#fffbef',
  clay: '#a94e39',
  onClay: '#fffaf3',
  clayHover: '#923f2f',
  accent: '#ffb49e',
  sage: '#374431',
  rose: '#503731',
  beige: '#40392b',
  line: '#8b8874',
  softLine: '#545344',
} as const;

export type ColorName = keyof typeof colors;
