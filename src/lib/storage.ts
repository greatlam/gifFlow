import {
  DEFAULT_COLOR_ADJUSTMENTS,
  FACTORY_DEFAULT_CONFIG,
  HSL_BANDS,
  cloneColor,
  createEmptyHsl,
  type ColorAdjustments,
  type SavedConversionConfig,
  type ThemeMode,
} from "../types/giflow";

const CONFIG_KEY = "giflow_saved_conversion_config_v1";
const THEME_KEY = "giflow_theme_v1";

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== "number" || Number.isNaN(val)) return fallback;
  return Math.round(Math.max(min, Math.min(max, val)));
}

function normalizeColor(raw: Partial<ColorAdjustments> | undefined): ColorAdjustments {
  const hsl = createEmptyHsl();
  if (!raw || typeof raw !== "object") return cloneColor(DEFAULT_COLOR_ADJUSTMENTS);
  const rawHsl = raw.hsl && typeof raw.hsl === "object" ? raw.hsl : undefined;
  if (rawHsl) {
    for (const { key } of HSL_BANDS) {
      const band = rawHsl[key];
      if (band && typeof band === "object") {
        hsl[key] = {
          h: clampInt(band.h, -100, 100, 0),
          s: clampInt(band.s, -100, 100, 0),
          l: clampInt(band.l, -100, 100, 0),
        };
      }
    }
  }
  return {
    contrast: clampInt(raw.contrast, -100, 100, 0),
    saturation: clampInt(raw.saturation, -100, 100, 0),
    blackLevel: clampInt(raw.blackLevel, 0, 100, 0),
    hsl,
  };
}

export function loadSavedConfig(): SavedConversionConfig {
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return { ...FACTORY_DEFAULT_CONFIG, color: cloneColor(DEFAULT_COLOR_ADJUSTMENTS) };
    const parsed = JSON.parse(raw) as Partial<SavedConversionConfig>;
    return {
      sizePreset:
        typeof parsed.sizePreset === "string" && parsed.sizePreset
          ? parsed.sizePreset
          : FACTORY_DEFAULT_CONFIG.sizePreset,
      width:
        parsed.width === null
          ? null
          : clampInt(parsed.width, 2, 4096, FACTORY_DEFAULT_CONFIG.width ?? 240),
      height:
        parsed.height === null
          ? null
          : clampInt(parsed.height, 2, 4096, FACTORY_DEFAULT_CONFIG.height ?? 240),
      usePercent:
        typeof parsed.usePercent === "boolean"
          ? parsed.usePercent
          : FACTORY_DEFAULT_CONFIG.usePercent,
      percent:
        parsed.percent === null
          ? null
          : clampInt(parsed.percent, 1, 400, 100),
      fps: clampInt(parsed.fps, 1, 60, FACTORY_DEFAULT_CONFIG.fps),
      quality: clampInt(parsed.quality, 0, 100, FACTORY_DEFAULT_CONFIG.quality),
      loop:
        typeof parsed.loop === "boolean" ? parsed.loop : FACTORY_DEFAULT_CONFIG.loop,
      applySizeToAll:
        typeof parsed.applySizeToAll === "boolean"
          ? parsed.applySizeToAll
          : FACTORY_DEFAULT_CONFIG.applySizeToAll,
      applyTimeToAll:
        typeof parsed.applyTimeToAll === "boolean"
          ? parsed.applyTimeToAll
          : FACTORY_DEFAULT_CONFIG.applyTimeToAll,
      outputMode:
        parsed.outputMode === "downloadsDir" ||
        parsed.outputMode === "sourceDir" ||
        parsed.outputMode === "customDir"
          ? parsed.outputMode
          : FACTORY_DEFAULT_CONFIG.outputMode,
      customOutputDir:
        typeof parsed.customOutputDir === "string"
          ? parsed.customOutputDir
          : FACTORY_DEFAULT_CONFIG.customOutputDir,
      outputFormat:
        parsed.outputFormat === "webp" || parsed.outputFormat === "gif"
          ? parsed.outputFormat
          : FACTORY_DEFAULT_CONFIG.outputFormat,
      autoSaveConfig:
        typeof parsed.autoSaveConfig === "boolean"
          ? parsed.autoSaveConfig
          : FACTORY_DEFAULT_CONFIG.autoSaveConfig,
      color: normalizeColor(parsed.color),
    };
  } catch {
    return { ...FACTORY_DEFAULT_CONFIG, color: cloneColor(DEFAULT_COLOR_ADJUSTMENTS) };
  }
}

export function persistSavedConfig(config: SavedConversionConfig): void {
  try {
    window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    /* ignore storage quota errors */
  }
}

export function loadTheme(): ThemeMode {
  try {
    const t = window.localStorage.getItem(THEME_KEY);
    return t === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function persistTheme(theme: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}
