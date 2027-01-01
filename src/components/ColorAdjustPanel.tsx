import { useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from "lucide-react";
import {
  COLOR_PRESETS,
  DEFAULT_COLOR_ADJUSTMENTS,
  HSL_BANDS,
  cloneColor,
  hasHslAdjust,
  isDefaultColor,
  type ColorAdjustments,
  type HslBandAdjust,
  type HslBandKey,
} from "../types/giflow";

interface ColorAdjustPanelProps {
  color: ColorAdjustments;
  onChange: (next: ColorAdjustments) => void;
}

function isSameColor(a: ColorAdjustments, b: ColorAdjustments): boolean {
  if (
    a.contrast !== b.contrast ||
    a.saturation !== b.saturation ||
    a.blackLevel !== b.blackLevel
  ) {
    return false;
  }
  return HSL_BANDS.every(({ key }) => {
    const ba = a.hsl[key];
    const bb = b.hsl[key];
    return ba.h === bb.h && ba.s === bb.s && ba.l === bb.l;
  });
}

function isBandModified(b: HslBandAdjust): boolean {
  return b.h !== 0 || b.s !== 0 || b.l !== 0;
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  accent?: string;
  onChange: (val: number) => void;
  onReset: () => void;
}

function SliderRow({
  label,
  value,
  min,
  max,
  accent = "#00a1d6",
  onChange,
  onReset,
}: SliderRowProps) {
  const pct = ((value - min) / (max - min)) * 100;
  const zeroPct = ((0 - min) / (max - min)) * 100;
  const left = Math.min(pct, zeroPct);
  const right = Math.max(pct, zeroPct);

  return (
    <div className="flex min-w-[130px] flex-1 items-center gap-2">
      <button
        type="button"
        onDoubleClick={onReset}
        title="双击归零"
        className="w-[42px] shrink-0 cursor-pointer text-left text-xs font-medium"
        style={{ color: value !== 0 ? accent : "var(--content-color)" }}
      >
        {label}
      </button>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="giflow-slider min-w-0 flex-1"
        style={{
          background: `linear-gradient(to right, var(--split-color) ${left}%, ${accent} ${left}%, ${accent} ${right}%, var(--split-color) ${right}%)`,
        }}
      />
      <span
        className="w-[34px] shrink-0 text-right font-mono text-xs tabular-nums"
        style={{ color: value !== 0 ? "var(--content-color)" : "var(--desc-color)" }}
      >
        {value > 0 && min < 0 ? `+${value}` : value}
      </span>
    </div>
  );
}

export default function ColorAdjustPanel({ color, onChange }: ColorAdjustPanelProps) {
  const [showHsl, setShowHsl] = useState<boolean>(() => hasHslAdjust(color));
  const [activeBand, setActiveBand] = useState<HslBandKey>("red");

  const modified = !isDefaultColor(color);
  const hslModified = hasHslAdjust(color);
  const currentBandInfo = HSL_BANDS.find((b) => b.key === activeBand) ?? HSL_BANDS[0];
  const currentBandVal = color.hsl[activeBand];

  const patchGlobal = (partial: Partial<Pick<ColorAdjustments, "contrast" | "saturation" | "blackLevel">>) => {
    const next = cloneColor(color);
    Object.assign(next, partial);
    onChange(next);
  };

  const patchBand = (key: HslBandKey, partial: Partial<HslBandAdjust>) => {
    const next = cloneColor(color);
    next.hsl[key] = { ...next.hsl[key], ...partial };
    onChange(next);
  };

  return (
    <div
      className="flex flex-col gap-2.5 rounded-lg border p-3"
      style={{
        borderColor: "var(--split-color)",
        backgroundColor: "var(--card-color)",
      }}
    >
      {/* Header + Quick Presets */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: "var(--content-color)" }}
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#00a1d6]" />
            色彩调整
          </span>
          <div className="flex flex-wrap items-center gap-1">
            {COLOR_PRESETS.map((preset) => {
              const active = isSameColor(color, preset.values);
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange(cloneColor(preset.values))}
                  className="h-6 cursor-pointer rounded border px-2 text-[11px] font-medium transition"
                  style={{
                    borderColor: active ? "var(--primary-color)" : "var(--split-color)",
                    backgroundColor: active ? "var(--primary-soft)" : "transparent",
                    color: active ? "var(--primary-color)" : "var(--desc-color)",
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHsl((v) => !v)}
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded border px-2 text-[11px] font-medium transition hover:border-[#00a1d6] hover:text-[#00a1d6]"
            style={{
              borderColor: hslModified ? "var(--primary-color)" : "var(--split-color)",
              color: hslModified ? "var(--primary-color)" : "var(--content-color)",
            }}
          >
            <span>HSL 分色（8色）</span>
            {showHsl ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          <button
            type="button"
            disabled={!modified}
            onClick={() => onChange(cloneColor(DEFAULT_COLOR_ADJUSTMENTS))}
            className="inline-flex h-6 cursor-pointer items-center gap-1 rounded border px-2 text-[11px] transition hover:border-[#00a1d6] hover:text-[#00a1d6] disabled:cursor-not-allowed disabled:opacity-40"
            style={{
              borderColor: "var(--split-color)",
              color: "var(--desc-color)",
            }}
          >
            <RotateCcw className="h-3 w-3" />
            重置色彩
          </button>
        </div>
      </div>

      {/* Primary controls: Contrast, Saturation, Black level */}
      <div className="grid grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-3">
        <SliderRow
          label="对比度"
          value={color.contrast}
          min={-100}
          max={100}
          accent="#00a1d6"
          onChange={(v) => patchGlobal({ contrast: v })}
          onReset={() => patchGlobal({ contrast: 0 })}
        />
        <SliderRow
          label="饱和度"
          value={color.saturation}
          min={-100}
          max={100}
          accent="#f59e0b"
          onChange={(v) => patchGlobal({ saturation: v })}
          onReset={() => patchGlobal({ saturation: 0 })}
        />
        <SliderRow
          label="黑场"
          value={color.blackLevel}
          min={0}
          max={100}
          accent="#475569"
          onChange={(v) => patchGlobal({ blackLevel: v })}
          onReset={() => patchGlobal({ blackLevel: 0 })}
        />
      </div>

      {/* 8-Color HSL Selective Color Mixer */}
      {showHsl && (
        <div
          className="flex flex-col gap-2.5 border-t pt-2.5"
          style={{ borderColor: "var(--split-color)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {HSL_BANDS.map((band) => {
                const selected = band.key === activeBand;
                const bandMod = isBandModified(color.hsl[band.key]);
                return (
                  <button
                    key={band.key}
                    type="button"
                    onClick={() => setActiveBand(band.key)}
                    className="relative inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition"
                    style={{
                      borderColor: selected ? band.color : "var(--split-color)",
                      backgroundColor: selected ? `${band.color}1a` : "transparent",
                      color: selected ? "var(--content-color)" : "var(--desc-color)",
                    }}
                  >
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-black/10"
                      style={{ backgroundColor: band.color }}
                    />
                    <span>{band.label}</span>
                    {bandMod && (
                      <span
                        className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full"
                        style={{ backgroundColor: band.color }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!isBandModified(currentBandVal)}
              onClick={() => patchBand(activeBand, { h: 0, s: 0, l: 0 })}
              className="h-6 cursor-pointer rounded border px-2 text-[11px] transition hover:border-[#00a1d6] hover:text-[#00a1d6] disabled:cursor-not-allowed disabled:opacity-40"
              style={{ borderColor: "var(--split-color)", color: "var(--desc-color)" }}
            >
              重置{currentBandInfo.label}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-3">
            <SliderRow
              label="色相"
              value={currentBandVal.h}
              min={-100}
              max={100}
              accent={currentBandInfo.color}
              onChange={(v) => patchBand(activeBand, { h: v })}
              onReset={() => patchBand(activeBand, { h: 0 })}
            />
            <SliderRow
              label="饱和度"
              value={currentBandVal.s}
              min={-100}
              max={100}
              accent={currentBandInfo.color}
              onChange={(v) => patchBand(activeBand, { s: v })}
              onReset={() => patchBand(activeBand, { s: 0 })}
            />
            <SliderRow
              label="明度"
              value={currentBandVal.l}
              min={-100}
              max={100}
              accent={currentBandInfo.color}
              onChange={(v) => patchBand(activeBand, { l: v })}
              onReset={() => patchBand(activeBand, { l: 0 })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
