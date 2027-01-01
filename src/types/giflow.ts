export type PageId = "convert" | "queue" | "patch" | "settings";
export type OutputMode = "downloadsDir" | "sourceDir" | "customDir";
export type OutputFormat = "gif" | "webp";
export type ThemeMode = "light" | "dark";

export interface SizeIntentFields {
  sizePreset: string;
  width: number | null;
  height: number | null;
  usePercent: boolean;
  percent: number | null;
}

export type HslBandKey =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "cyan"
  | "blue"
  | "purple"
  | "magenta";

export interface HslBandAdjust {
  h: number; // -100 ~ 100
  s: number; // -100 ~ 100
  l: number; // -100 ~ 100
}

export type HslAdjustments = Record<HslBandKey, HslBandAdjust>;

export interface ColorAdjustments {
  contrast: number;   // -100 ~ 100
  saturation: number; // -100 ~ 100
  blackLevel: number; // 0 ~ 100
  hsl: HslAdjustments;
}

export interface SavedConversionConfig extends SizeIntentFields {
  fps: number;
  quality: number;
  loop: boolean;
  applySizeToAll: boolean;
  applyTimeToAll: boolean;
  outputMode: OutputMode;
  customOutputDir: string;
  outputFormat: OutputFormat;
  autoSaveConfig: boolean;
  color: ColorAdjustments;
}

export interface ConversionParams extends SizeIntentFields {
  fps: number;
  quality: number;
  loop: boolean;
  outputMode: OutputMode;
  customOutputDir: string;
  outputFormat: OutputFormat;
  inPointSeconds: number;
  outPointSeconds: number;
  color: ColorAdjustments;
}

export interface PendingVideo {
  id: string;
  file: File;
  objectUrl: string;
  displayName: string;
  fileSize: number;
  thumbnailUrl: string | null;
  durationSeconds: number;
  sourceWidth: number;
  sourceHeight: number;
  warningOutOfRange: boolean;
  params: ConversionParams;
}

export type TaskStatus = "pending" | "processing" | "completed" | "failed" | "cancelled";

export interface ConversionTask {
  id: string;
  sourceName: string;
  outputName: string;
  format: OutputFormat;
  width: number;
  height: number;
  fps: number;
  quality: number;
  loop: boolean;
  durationSec: number;
  status: TaskStatus;
  progress: number;
  outputUrl: string | null;
  outputBytes: number;
  error: string | null;
  createdAt: number;
}

export const SIZE_PRESETS: Record<string, string> = {
  custom: "自定义",
  original: "原始宽高",
  width800: "800 × 自动高度",
  width600: "600 × 自动高度",
  width540: "540 × 自动高度",
  width500: "500 × 自动高度",
  width480: "480 × 自动高度",
  width400: "400 × 自动高度",
  width320: "320 × 自动高度",
  width240: "240 × 自动高度",
  height720: "自动宽度 × 720",
  height480: "自动宽度 × 480",
  height360: "自动宽度 × 360",
  height320: "自动宽度 × 320",
};

export const WIDTH_PRESET_TO_PX: Record<string, number> = {
  width800: 800,
  width600: 600,
  width540: 540,
  width500: 500,
  width480: 480,
  width400: 400,
  width320: 320,
  width240: 240,
};

export const HEIGHT_PRESET_TO_PX: Record<string, number> = {
  height720: 720,
  height480: 480,
  height360: 360,
  height320: 320,
};

export const PERCENT_PRESETS: Record<string, string> = {
  pct100: "100%",
  pct80: "80%",
  pct60: "60%",
  pct50: "50%",
  pct30: "30%",
};

export const PERCENT_PRESET_TO_VALUE: Record<string, number> = {
  pct100: 100,
  pct80: 80,
  pct60: 60,
  pct50: 50,
  pct30: 30,
};

export const HSL_BANDS: { key: HslBandKey; label: string; color: string }[] = [
  { key: "red", label: "红", color: "#ef4444" },
  { key: "orange", label: "橙", color: "#f97316" },
  { key: "yellow", label: "黄", color: "#eab308" },
  { key: "green", label: "绿", color: "#22c55e" },
  { key: "cyan", label: "青", color: "#06b6d4" },
  { key: "blue", label: "蓝", color: "#3b82f6" },
  { key: "purple", label: "紫", color: "#8b5cf6" },
  { key: "magenta", label: "洋红", color: "#ec4899" },
];

export function createEmptyHsl(): HslAdjustments {
  return {
    red: { h: 0, s: 0, l: 0 },
    orange: { h: 0, s: 0, l: 0 },
    yellow: { h: 0, s: 0, l: 0 },
    green: { h: 0, s: 0, l: 0 },
    cyan: { h: 0, s: 0, l: 0 },
    blue: { h: 0, s: 0, l: 0 },
    purple: { h: 0, s: 0, l: 0 },
    magenta: { h: 0, s: 0, l: 0 },
  };
}

export function cloneColor(c: ColorAdjustments): ColorAdjustments {
  return {
    contrast: c.contrast,
    saturation: c.saturation,
    blackLevel: c.blackLevel,
    hsl: {
      red: { ...c.hsl.red },
      orange: { ...c.hsl.orange },
      yellow: { ...c.hsl.yellow },
      green: { ...c.hsl.green },
      cyan: { ...c.hsl.cyan },
      blue: { ...c.hsl.blue },
      purple: { ...c.hsl.purple },
      magenta: { ...c.hsl.magenta },
    },
  };
}

export const DEFAULT_COLOR_ADJUSTMENTS: ColorAdjustments = {
  contrast: 0,
  saturation: 0,
  blackLevel: 0,
  hsl: createEmptyHsl(),
};

export interface ColorPresetItem {
  id: string;
  label: string;
  values: ColorAdjustments;
}

export const COLOR_PRESETS: ColorPresetItem[] = [
  { id: "original", label: "原色", values: cloneColor(DEFAULT_COLOR_ADJUSTMENTS) },
  {
    id: "sticker",
    label: "表情包通透",
    values: {
      contrast: 18,
      saturation: 18,
      blackLevel: 20,
      hsl: {
        ...createEmptyHsl(),
        red: { h: 0, s: 25, l: 8 },
        orange: { h: 0, s: 10, l: 12 },
        yellow: { h: 0, s: -12, l: 10 },
      },
    },
  },
  {
    id: "vivid",
    label: "鲜艳增强",
    values: {
      contrast: 15,
      saturation: 40,
      blackLevel: 10,
      hsl: {
        ...createEmptyHsl(),
        blue: { h: 0, s: 25, l: 0 },
        green: { h: 0, s: 20, l: 0 },
        cyan: { h: 0, s: 20, l: 0 },
      },
    },
  },
  {
    id: "cool",
    label: "清凉青调",
    values: {
      contrast: 10,
      saturation: 10,
      blackLevel: 8,
      hsl: {
        ...createEmptyHsl(),
        yellow: { h: 0, s: -35, l: 5 },
        cyan: { h: 0, s: 40, l: 8 },
        blue: { h: -10, s: 25, l: 0 },
      },
    },
  },
  {
    id: "bw",
    label: "黑白高反差",
    values: {
      contrast: 38,
      saturation: -100,
      blackLevel: 28,
      hsl: createEmptyHsl(),
    },
  },
];

export function hasHslAdjust(c: ColorAdjustments): boolean {
  return HSL_BANDS.some(({ key }) => {
    const b = c.hsl[key];
    return b.h !== 0 || b.s !== 0 || b.l !== 0;
  });
}

export function isDefaultColor(c: ColorAdjustments): boolean {
  return (
    c.contrast === 0 &&
    c.saturation === 0 &&
    c.blackLevel === 0 &&
    !hasHslAdjust(c)
  );
}

export const FACTORY_DEFAULT_CONFIG: SavedConversionConfig = {
  sizePreset: "custom",
  width: 240,
  height: 240,
  usePercent: false,
  percent: null,
  fps: 20,
  quality: 40,
  loop: true,
  applySizeToAll: true,
  applyTimeToAll: false,
  outputMode: "sourceDir",
  customOutputDir: "",
  outputFormat: "gif",
  autoSaveConfig: true,
  color: cloneColor(DEFAULT_COLOR_ADJUSTMENTS),
};

export function pickSizeIntent(p: SizeIntentFields): SizeIntentFields {
  return {
    sizePreset: p.sizePreset,
    width: p.width,
    height: p.height,
    usePercent: p.usePercent,
    percent: p.percent,
  };
}

function clampEvenPx(n: number): number {
  const rounded = Math.max(2, Math.min(4096, Math.round(n)));
  return Math.max(2, rounded - (rounded % 2));
}

export function resolveOutputSize(
  intent: SizeIntentFields,
  sourceWidth?: number | null,
  sourceHeight?: number | null
): { width: number; height: number } {
  if (intent.usePercent && intent.percent != null && sourceWidth && sourceHeight) {
    return {
      width: clampEvenPx((sourceWidth * intent.percent) / 100),
      height: clampEvenPx((sourceHeight * intent.percent) / 100),
    };
  }
  if (intent.sizePreset === "original" && sourceWidth && sourceHeight) {
    return { width: clampEvenPx(sourceWidth), height: clampEvenPx(sourceHeight) };
  }
  const presetW = WIDTH_PRESET_TO_PX[intent.sizePreset];
  if (presetW != null) {
    const h =
      sourceWidth && sourceHeight ? (sourceHeight * presetW) / sourceWidth : (presetW * 9) / 16;
    return { width: clampEvenPx(presetW), height: clampEvenPx(h) };
  }
  const presetH = HEIGHT_PRESET_TO_PX[intent.sizePreset];
  if (presetH != null) {
    const w =
      sourceWidth && sourceHeight ? (sourceWidth * presetH) / sourceHeight : (presetH * 16) / 9;
    return { width: clampEvenPx(w), height: clampEvenPx(presetH) };
  }
  if (intent.width && intent.height) {
    return { width: clampEvenPx(intent.width), height: clampEvenPx(intent.height) };
  }
  if (intent.width) {
    const h =
      sourceWidth && sourceHeight
        ? (sourceHeight * intent.width) / sourceWidth
        : intent.width;
    return { width: clampEvenPx(intent.width), height: clampEvenPx(h) };
  }
  if (intent.height) {
    const w =
      sourceWidth && sourceHeight
        ? (sourceWidth * intent.height) / sourceHeight
        : intent.height;
    return { width: clampEvenPx(w), height: clampEvenPx(intent.height) };
  }
  return { width: 240, height: 240 };
}

export function estimateOutputSizeBytes(input: {
  durationSec: number;
  fps: number;
  width: number;
  height: number;
  quality: number;
  format: OutputFormat;
}): number {
  const duration = Math.max(0.1, input.durationSec);
  const fps = Math.max(1, input.fps);
  const q = Math.min(100, Math.max(0, input.quality)) / 100;
  const frames = Math.max(1, duration * fps);
  const pixels = input.width * input.height;
  const perPixel =
    input.format === "webp"
      ? (0.015 + 0.05 * (1 - q)) * 0.45
      : (0.04 + 0.12 * (1 - q)) * 0.55;
  return Math.max(1024, Math.round(frames * pixels * perPixel));
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  const mb = bytes / (1024 * 1024);
  return mb >= 10 ? `${mb.toFixed(0)} MB` : `${mb.toFixed(2)} MB`;
}

export function formatTimecode(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const cs = Math.floor((s - Math.floor(s)) * 100);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}:${String(cs).padStart(2, "0")}`;
}

export function parseTimecode(tc: string): number | null {
  const parts = tc.trim().split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;
  if (parts.length === 3) {
    return parts[0] * 60 + parts[1] + parts[2] / 100;
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0];
  }
  return null;
}
