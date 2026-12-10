export type AppTheme = {
  bg: string;
  card: string;
  text: string;
  muted: string;
  line: string;
  accent: string;
  soft: string;
};

export const LIGHT_THEME: AppTheme = {
  bg: '#F6F5F0',
  card: '#FFFFFF',
  text: '#22251F',
  muted: '#77796F',
  line: '#E7E6DF',
  accent: '#55745B',
  soft: '#EAF0E8',
};

export const DARK_THEME: AppTheme = {
  bg: '#171A17',
  card: '#242924',
  text: '#F1F2EC',
  muted: '#ABB1A8',
  line: '#383F38',
  accent: '#A6C49F',
  soft: '#303A30',
};
