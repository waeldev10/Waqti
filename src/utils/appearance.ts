export type ColorPreset = 'waqti' | 'sage' | 'teal' | 'slate' | 'sand' | 'rose'
export type AppearanceTheme = 'light' | 'dark'

export interface ColorPresetDefinition {
  id: ColorPreset
  name: string
  light: string
  dark: string
}

export const COLOR_PRESETS: ColorPresetDefinition[] = [
  { id: 'waqti', name: 'أخضر وقتي', light: '#0C5548', dark: '#63B49A' },
  { id: 'sage', name: 'أخضر هادئ', light: '#557A63', dark: '#95C0A4' },
  { id: 'teal', name: 'فيروزي', light: '#3D7773', dark: '#7FC3BD' },
  { id: 'slate', name: 'أزرق رمادي', light: '#486A87', dark: '#93B2CC' },
  { id: 'sand', name: 'رملي', light: '#8D6740', dark: '#D3A978' },
  { id: 'rose', name: 'وردي ترابي', light: '#96576A', dark: '#DBA1B0' },
]

interface Rgb { r: number; g: number; b: number }

function normalizeHex(value: string): string | null {
  const trimmed = value.trim()
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed
    return ('#' + r + r + g + g + b + b).toLowerCase()
  }
  return null
}

function hexToRgb(hex: string): Rgb {
  const value = normalizeHex(hex) ?? '#0C5548'
  return {
    r: Number.parseInt(value.slice(1, 3), 16),
    g: Number.parseInt(value.slice(3, 5), 16),
    b: Number.parseInt(value.slice(5, 7), 16),
  }
}

function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (value: number) => Math.round(Math.max(0, Math.min(255, value))).toString(16).padStart(2, '0')
  return '#' + toHex(r) + toHex(g) + toHex(b)
}

function mix(color: string, target: string, amount: number): string {
  const first = hexToRgb(color)
  const second = hexToRgb(target)
  return rgbToHex({
    r: first.r + (second.r - first.r) * amount,
    g: first.g + (second.g - first.g) * amount,
    b: first.b + (second.b - first.b) * amount,
  })
}

function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex)
  const channel = (value: number) => {
    const normalized = value / 255
    return normalized <= 0.03928 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

export function resolveBrandColor(theme: AppearanceTheme, preset: ColorPreset, customColor: string | null): string {
  const custom = customColor ? normalizeHex(customColor) : null
  const definition = COLOR_PRESETS.find((entry) => entry.id === preset) ?? COLOR_PRESETS[0]
  const color = custom ?? (theme === 'dark' ? definition.dark : definition.light)
  return theme === 'dark' && relativeLuminance(color) < 0.22 ? mix(color, '#ffffff', 0.35) : color
}

export function applyAppearance(theme: AppearanceTheme, preset: ColorPreset, customColor: string | null): void {
  const brand = resolveBrandColor(theme, preset, customColor)
  const rgb = hexToRgb(brand)
  const hover = theme === 'dark' ? mix(brand, '#ffffff', 0.16) : mix(brand, '#0b1020', 0.14)
  const luminance = relativeLuminance(brand)
  const whiteContrast = 1.05 / (luminance + 0.05)
  const darkContrast = (luminance + 0.05) / 0.05
  const contrast = whiteContrast >= darkContrast ? '#ffffff' : '#111827'
  const alpha = theme === 'dark' ? 0.2 : 0.12
  const root = document.documentElement
  root.style.setProperty('--brand', brand)
  root.style.setProperty('--brand-hover', hover)
  root.style.setProperty('--brand-contrast', contrast)
  root.style.setProperty('--brand-soft', 'rgba(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ', ' + alpha + ')')

  const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  if (themeMeta) themeMeta.content = brand
}