// Theme Customization Engine for Abuya's Closet
// 5 curated presets (including Velvet Espresso Dark Mode) + Custom Accent & Light/Dark base.

const THEME_STORAGE = 'abuyas_closet_theme';

export const THEME_PRESETS = [
  {
    id: 'teddy',
    name: 'Teddy Latte',
    mode: 'light',
    swatchBg: '#FBF7F2',
    accent: '#B08264',
    vars: {
      '--bg': '#FBF7F2',
      '--bg-soft': '#F3EBE2',
      '--bg-outer': '#EAE0D5',
      '--card-bg': '#FFFDFB',
      '--surface-muted': 'rgba(62, 43, 32, 0.055)',
      '--hairline': 'rgba(62, 43, 32, 0.085)',
      '--ink': '#35261E',
      '--ink-2': '#765D4E',
      '--ink-3': '#A38B7B',
      '--rose': '#B08264',
      '--rose-light': '#CDA589',
      '--rose-soft': 'rgba(176, 130, 100, 0.14)',
      '--hero-glow': 'rgba(222, 194, 168, 0.42)',
      '--header-bg': 'rgba(251, 247, 242, 0.84)',
      '--dock-bg': 'rgba(243, 235, 226, 0.84)',
      '--dock-slider-bg': '#FFFDFB',
      '--dock-fade': 'rgba(251, 247, 242, 0.96)',
      '--dock-fade-mid': 'rgba(251, 247, 242, 0.84)',
      '--dock-border': 'rgba(255, 253, 251, 0.92)',
      '--door-top': '#F6EEE5',
      '--door-bottom': '#EBDFD1',
      '--door-panel-top': '#F1E6DA',
      '--door-panel-bottom': '#E6D8C8',
      '--door-casing': '#DAC8B5',
      '--door-card-bg': 'rgba(255, 252, 248, 0.88)',
      '--door-glow': 'rgba(255, 248, 236, 0.92)'
    }
  },
  {
    id: 'rose',
    name: 'Rose Pearl',
    mode: 'light',
    swatchBg: '#FFFFFF',
    accent: '#DC6D93',
    vars: {
      '--bg': '#FFFFFF',
      '--bg-soft': '#FAF8F9',
      '--bg-outer': '#F3F0F2',
      '--card-bg': '#FFFFFF',
      '--surface-muted': 'rgba(29, 22, 26, 0.045)',
      '--hairline': 'rgba(29, 22, 26, 0.075)',
      '--ink': '#1D161A',
      '--ink-2': '#6D6167',
      '--ink-3': '#9C9096',
      '--rose': '#DC6D93',
      '--rose-light': '#EA97B4',
      '--rose-soft': 'rgba(220, 109, 147, 0.12)',
      '--hero-glow': 'rgba(246, 224, 232, 0.4)',
      '--header-bg': 'rgba(255, 255, 255, 0.8)',
      '--dock-bg': 'rgba(250, 248, 249, 0.82)',
      '--dock-slider-bg': '#FFFFFF',
      '--dock-fade': 'rgba(255, 255, 255, 0.96)',
      '--dock-fade-mid': 'rgba(255, 255, 255, 0.84)',
      '--dock-border': 'rgba(255, 255, 255, 0.94)',
      '--door-top': '#FBF7F8',
      '--door-bottom': '#F4ECEF',
      '--door-panel-top': '#F7F0F2',
      '--door-panel-bottom': '#F1E7EB',
      '--door-casing': '#E6DADF',
      '--door-card-bg': 'rgba(255, 253, 254, 0.88)',
      '--door-glow': 'rgba(255, 252, 244, 0.92)'
    }
  },
  {
    id: 'ivory',
    name: 'Swan Ivory',
    mode: 'light',
    swatchBg: '#FDFBF7',
    accent: '#B58F62',
    vars: {
      '--bg': '#FDFBF7',
      '--bg-soft': '#F5F1E9',
      '--bg-outer': '#ECE7DD',
      '--card-bg': '#FFFDF9',
      '--surface-muted': 'rgba(42, 33, 24, 0.05)',
      '--hairline': 'rgba(42, 33, 24, 0.08)',
      '--ink': '#261E16',
      '--ink-2': '#726455',
      '--ink-3': '#9F9182',
      '--rose': '#B58F62',
      '--rose-light': '#D4B68E',
      '--rose-soft': 'rgba(181, 143, 98, 0.14)',
      '--hero-glow': 'rgba(237, 224, 200, 0.44)',
      '--header-bg': 'rgba(253, 251, 247, 0.82)',
      '--dock-bg': 'rgba(245, 241, 233, 0.84)',
      '--dock-slider-bg': '#FFFDF9',
      '--dock-fade': 'rgba(253, 251, 247, 0.96)',
      '--dock-fade-mid': 'rgba(253, 251, 247, 0.84)',
      '--dock-border': 'rgba(255, 253, 249, 0.94)',
      '--door-top': '#FAF6EE',
      '--door-bottom': '#F0E9DD',
      '--door-panel-top': '#F5EFE4',
      '--door-panel-bottom': '#ECE4D6',
      '--door-casing': '#E0D6C6',
      '--door-card-bg': 'rgba(255, 253, 249, 0.88)',
      '--door-glow': 'rgba(255, 250, 234, 0.92)'
    }
  },
  {
    id: 'lavender',
    name: 'Lavender Mist',
    mode: 'light',
    swatchBg: '#FAF9FC',
    accent: '#8F70C2',
    vars: {
      '--bg': '#FAF9FC',
      '--bg-soft': '#F2EFF7',
      '--bg-outer': '#E9E5F0',
      '--card-bg': '#FFFFFF',
      '--surface-muted': 'rgba(32, 24, 46, 0.05)',
      '--hairline': 'rgba(32, 24, 46, 0.08)',
      '--ink': '#20182E',
      '--ink-2': '#665B78',
      '--ink-3': '#958AA8',
      '--rose': '#8F70C2',
      '--rose-light': '#B59CDB',
      '--rose-soft': 'rgba(143, 112, 194, 0.14)',
      '--hero-glow': 'rgba(220, 208, 244, 0.42)',
      '--header-bg': 'rgba(250, 249, 252, 0.82)',
      '--dock-bg': 'rgba(242, 239, 247, 0.84)',
      '--dock-slider-bg': '#FFFFFF',
      '--dock-fade': 'rgba(250, 249, 252, 0.96)',
      '--dock-fade-mid': 'rgba(250, 249, 252, 0.84)',
      '--dock-border': 'rgba(255, 255, 255, 0.92)',
      '--door-top': '#F6F3FA',
      '--door-bottom': '#ECE6F4',
      '--door-panel-top': '#F1ECF7',
      '--door-panel-bottom': '#E8E0F1',
      '--door-casing': '#DDD4E8',
      '--door-card-bg': 'rgba(252, 251, 255, 0.88)',
      '--door-glow': 'rgba(244, 238, 255, 0.92)'
    }
  },
  {
    id: 'matcha',
    name: 'Matcha Cream',
    mode: 'light',
    swatchBg: '#F9FAF7',
    accent: '#6E9578',
    vars: {
      '--bg': '#F9FAF7',
      '--bg-soft': '#EFF2EC',
      '--bg-outer': '#E6EAE2',
      '--card-bg': '#FFFFFF',
      '--surface-muted': 'rgba(26, 36, 28, 0.05)',
      '--hairline': 'rgba(26, 36, 28, 0.08)',
      '--ink': '#1B241D',
      '--ink-2': '#5B695E',
      '--ink-3': '#8A988D',
      '--rose': '#6E9578',
      '--rose-light': '#96B89F',
      '--rose-soft': 'rgba(110, 149, 120, 0.14)',
      '--hero-glow': 'rgba(210, 228, 212, 0.42)',
      '--header-bg': 'rgba(249, 250, 247, 0.82)',
      '--dock-bg': 'rgba(239, 242, 236, 0.84)',
      '--dock-slider-bg': '#FFFFFF',
      '--dock-fade': 'rgba(249, 250, 247, 0.96)',
      '--dock-fade-mid': 'rgba(249, 250, 247, 0.84)',
      '--dock-border': 'rgba(255, 255, 255, 0.92)',
      '--door-top': '#F3F6F0',
      '--door-bottom': '#E8EEE4',
      '--door-panel-top': '#EDF2EA',
      '--door-panel-bottom': '#E3EAE0',
      '--door-casing': '#D6DFD2',
      '--door-card-bg': 'rgba(251, 253, 250, 0.88)',
      '--door-glow': 'rgba(240, 248, 238, 0.92)'
    }
  },
  {
    id: 'espresso',
    name: 'Velvet Espresso',
    mode: 'dark',
    swatchBg: '#171215',
    accent: '#E786A7',
    vars: {
      '--bg': '#171215',
      '--bg-soft': '#241C21',
      '--bg-outer': '#0E0B0D',
      '--card-bg': '#2D2329',
      '--surface-muted': 'rgba(255, 245, 248, 0.08)',
      '--hairline': 'rgba(255, 245, 248, 0.1)',
      '--ink': '#FBF5F7',
      '--ink-2': '#CBB9C1',
      '--ink-3': '#96828B',
      '--rose': '#E786A7',
      '--rose-light': '#F0AEC5',
      '--rose-soft': 'rgba(231, 134, 167, 0.2)',
      '--hero-glow': 'rgba(231, 134, 167, 0.16)',
      '--header-bg': 'rgba(23, 18, 21, 0.84)',
      '--dock-bg': 'rgba(38, 30, 35, 0.82)',
      '--dock-slider-bg': 'rgba(255, 245, 248, 0.14)',
      '--dock-fade': 'rgba(23, 18, 21, 0.96)',
      '--dock-fade-mid': 'rgba(23, 18, 21, 0.82)',
      '--dock-border': 'rgba(255, 245, 248, 0.12)',
      '--door-top': '#211A1E',
      '--door-bottom': '#191316',
      '--door-panel-top': '#261E23',
      '--door-panel-bottom': '#1E171B',
      '--door-casing': '#140F12',
      '--door-card-bg': 'rgba(34, 26, 31, 0.9)',
      '--door-glow': 'rgba(231, 134, 167, 0.22)'
    }
  }
];

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return [176, 130, 100];
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lightenHex(hex, amount = 0.28) {
  const [r, g, b] = hexToRgb(hex);
  const mix = (c) => Math.min(255, Math.round(c + (255 - c) * amount));
  const toHex = (c) => c.toString(16).padStart(2, '0');
  return `#${toHex(mix(r))}${toHex(mix(g))}${toHex(mix(b))}`;
}

export function getTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem(THEME_STORAGE) || 'null');
    if (!saved) return { presetId: 'teddy', customAccent: null, mode: 'light' };
    return {
      presetId: saved.presetId || 'teddy',
      customAccent: saved.customAccent || null,
      mode: saved.mode === 'dark' ? 'dark' : 'light'
    };
  } catch {
    return { presetId: 'teddy', customAccent: null, mode: 'light' };
  }
}

export function saveTheme(patch) {
  const current = getTheme();
  const next = { ...current, ...patch };
  try {
    localStorage.setItem(THEME_STORAGE, JSON.stringify(next));
  } catch {}
  applyTheme(next);
  return next;
}

export function applyTheme(theme = getTheme()) {
  const isCustom = theme.presetId === 'custom';
  const preset = isCustom
    ? THEME_PRESETS.find((p) => p.id === (theme.mode === 'dark' ? 'espresso' : 'teddy')) || THEME_PRESETS[0]
    : THEME_PRESETS.find((p) => p.id === theme.presetId) || THEME_PRESETS[0];

  const vars = { ...preset.vars };
  const activeMode = isCustom ? theme.mode : preset.mode;

  if (theme.customAccent) {
    const [r, g, b] = hexToRgb(theme.customAccent);
    vars['--rose'] = theme.customAccent;
    vars['--rose-light'] = lightenHex(theme.customAccent, 0.28);
    vars['--rose-soft'] = `rgba(${r}, ${g}, ${b}, ${activeMode === 'dark' ? 0.22 : 0.13})`;
    vars['--hero-glow'] = `rgba(${r}, ${g}, ${b}, ${activeMode === 'dark' ? 0.18 : 0.15})`;
  }

  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
  root.style.colorScheme = activeMode === 'dark' ? 'dark' : 'light';
  root.dataset.themeMode = activeMode;
  root.dataset.themePreset = preset.id;

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', vars['--bg']);
}
