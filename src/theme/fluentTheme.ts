import { createLightTheme, createDarkTheme, type BrandVariants, type Theme } from '@fluentui/react-components';

const evergreenBrand: BrandVariants = {
  10: '#010e0d',
  20: '#011a18',
  30: '#012523',
  40: '#013d37',
  50: '#01564d',
  60: '#005d57',
  70: '#005d57',
  80: '#005d57',
  90: '#00a897',
  100: '#26b9a9',
  110: '#4dcabb',
  120: '#73dbce',
  130: '#99ece0',
  140: '#b3f2eb',
  150: '#c6f5f0',
  160: '#d9f7f3',
};

// WinUI 3 / Windows 11 metrics and typography layered over the Evergreen brand
export const winuiFontFamily = "'Segoe UI Variable', 'Segoe UI', system-ui, -apple-system, sans-serif";

export const chromeColors = { light: '#0F7B6C', dark: '#0B3D36' } as const;

const winuiOverrides: Partial<Theme> = {
  fontFamilyBase: winuiFontFamily,
  borderRadiusNone: '0',
  borderRadiusSmall: '2px',
  borderRadiusMedium: '4px',
  borderRadiusLarge: '8px',
  borderRadiusXLarge: '8px',
  durationFaster: '83ms',
  durationFast: '167ms',
  curveDecelerateMid: 'cubic-bezier(0, 0, 0, 1)',
};

export const evergreenLightTheme: Theme = { ...createLightTheme(evergreenBrand), ...winuiOverrides };
export const evergreenDarkTheme: Theme = { ...createDarkTheme(evergreenBrand), ...winuiOverrides };
