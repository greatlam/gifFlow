import { useEffect, useState } from "react";
import { Check, RotateCcw, Save } from "lucide-react";
import Toggle from "./Toggle";
import {
  HEIGHT_PRESET_TO_PX,
  PERCENT_PRESETS,
  PERCENT_PRESET_TO_VALUE,
  SIZE_PRESETS,
  WIDTH_PRESET_TO_PX,
  type ConversionParams,
} from "../types/giflow";

interface ParameterPanelProps {
  params: ConversionParams;
  sourceWidth?: number | null;
  sourceHeight?: number | null;
  applyTimeToAll: boolean;
  applySizeToAll: boolean;
  autoSaveConfig: boolean;
  savedHint: string | null;
  onChange: (patch: Partial<ConversionParams>) => void;
  onApplyTimeToAllChange: (v: boolean) => void;
  onApplySizeToAllChange: (v: boolean) => void;
  onAutoSaveConfigChange: (v: boolean) => void;
  onSaveAsDefault: () => void;
  onResetDefaults: () => void;
}

function clampNum(v: number, min: number, max: number): number {
  return Math.round(Math.max(min, Math.min(max, v)));
}

function percentToPresetKey(percent: number | null): string {
  if (percent == null) return "custom";
  for (const [key, val] of Object.entries(PERCENT_PRESET_TO_VALUE)) {
    if (val === percent) return key;
  }
  return "custom";
}

export default function ParameterPanel({
  params,
  sourceWidth,
  sourceHeight,
  applyTimeToAll,
  applySizeToAll,
  autoSaveConfig,
  savedHint,
  onChange,
  onApplyTimeToAllChange,
  onApplySizeToAllChange,
  onAutoSaveConfigChange,
  onSaveAsDefault,
  onResetDefaults,
}: ParameterPanelProps) {
  const [widthInput, setWidthInput] = useState(params.width != null ? String(params.width) : "");
  const [heightInput, setHeightInput] = useState(params.height != null ? String(params.height) : "");
  const [percentInput, setPercentInput] = useState(params.percent != null ? String(params.percent) : "");
  const [fpsInput, setFpsInput] = useState(String(params.fps));

  useEffect(() => {
    setWidthInput(params.width != null ? String(params.width) : "");
  }, [params.width]);

  useEffect(() => {
    setHeightInput(params.height != null ? String(params.height) : "");
  }, [params.height]);

  useEffect(() => {
    setPercentInput(params.percent != null ? String(params.percent) : "");
  }, [params.percent]);

  useEffect(() => {
    setFpsInput(String(params.fps));
  }, [params.fps]);

  const applyPreset = (preset: string) => {
    if (params.usePercent) {
      if (preset === "custom") {
        onChange({ sizePreset: "custom" });
        return;
      }
      const pct = PERCENT_PRESET_TO_VALUE[preset];
      if (pct != null) {
        if (sourceWidth && sourceHeight) {
          onChange({
            sizePreset: preset,
            usePercent: true,
            percent: pct,
            width: Math.round((sourceWidth * pct) / 100),
            height: Math.round((sourceHeight * pct) / 100),
          });
        } else {
          onChange({ sizePreset: preset, usePercent: true, percent: pct });
        }
      }
      return;
    }

    const w = WIDTH_PRESET_TO_PX[preset];
    const h = HEIGHT_PRESET_TO_PX[preset];
    if (w != null) {
      const derivedH =
        sourceWidth && sourceHeight ? Math.round((sourceHeight / sourceWidth) * w) : null;
      onChange({ sizePreset: preset, width: w, height: derivedH, usePercent: false, percent: null });
    } else if (h != null) {
      const derivedW =
        sourceWidth && sourceHeight
          ? Math.round((sourceWidth / sourceHeight) * h)
          : Math.round((h * 16) / 9);
      onChange({ sizePreset: preset, width: derivedW, height: h, usePercent: false, percent: null });
    } else if (preset === "original" && sourceWidth && sourceHeight) {
      onChange({
        sizePreset: "original",
        width: sourceWidth,
        height: sourceHeight,
        usePercent: false,
        percent: null,
      });
    } else {
      onChange({ sizePreset: "custom", usePercent: false, percent: null });
    }
  };

  const presetValue = params.usePercent ? percentToPresetKey(params.percent) : params.sizePreset;

  return (
    <div
      className="flex flex-col gap-3 rounded-lg border p-3.5"
      style={{
        borderColor: "var(--split-color)",
        backgroundColor: "var(--card-color)",
      }}
    >
      {/* Row 1: Preset + Percent toggle */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="shrink-0" style={{ color: "var(--content-color)" }}>
            选择预设
          </span>
          <select
            value={presetValue}
            onChange={(e) => applyPreset(e.target.value)}
            aria-label="选择预设"
            className="h-9 min-w-[152px] cursor-pointer rounded-md border px-2.5 text-sm outline-none focus:border-[#00a1d6]"
            style={{
              borderColor: "var(--split-color)",
              backgroundColor: "var(--input-bg)",
              color: "var(--content-color)",
            }}
          >
            {params.usePercent
              ? [
                  ...Object.entries(PERCENT_PRESETS).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  )),
                  <option key="custom" value="custom">
                    自定义
                  </option>,
                ]
              : Object.entries(SIZE_PRESETS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
          </select>
        </div>

        <label className="flex cursor-pointer items-center gap-2">
          <Toggle
            checked={params.usePercent}
            ariaLabel="百分比（基于原始尺寸）"
            onChange={(checked) => {
              if (checked) {
                const pct = params.percent ?? 100;
                if (sourceWidth && sourceHeight) {
                  onChange({
                    usePercent: true,
                    sizePreset: percentToPresetKey(pct),
                    percent: pct,
                    width: Math.round((sourceWidth * pct) / 100),
                    height: Math.round((sourceHeight * pct) / 100),
                  });
                } else {
                  onChange({
                    usePercent: true,
                    sizePreset: percentToPresetKey(pct),
                    percent: pct,
                  });
                }
              } else {
                onChange({ usePercent: false, percent: null, sizePreset: "custom" });
              }
            }}
          />
          <span style={{ color: "var(--content-color)" }}>百分比（基于原始尺寸）</span>
        </label>

        <div className="flex items-center gap-1">
          <input
            type="number"
            min={1}
            max={400}
            disabled={!params.usePercent}
            value={percentInput}
            placeholder=""
            onChange={(e) => {
              setPercentInput(e.target.value);
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n) && n > 0 && params.usePercent) {
                const pct = clampNum(n, 1, 400);
                if (sourceWidth && sourceHeight) {
                  onChange({
                    sizePreset: percentToPresetKey(pct),
                    percent: pct,
                    width: Math.round((sourceWidth * pct) / 100),
                    height: Math.round((sourceHeight * pct) / 100),
                  });
                } else {
                  onChange({ sizePreset: percentToPresetKey(pct), percent: pct });
                }
              }
            }}
            className="h-9 w-[66px] rounded-md px-2 text-center text-sm tabular-nums outline-none focus:ring-1 focus:ring-[#00a1d6] disabled:cursor-not-allowed disabled:opacity-55"
            style={{
              backgroundColor: "var(--input-bg)",
              color: "var(--content-color)",
            }}
          />
          <span style={{ color: "var(--content-color)" }}>%</span>
        </div>
      </div>

      {/* Row 2: Width x Height + FPS */}
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--content-color)" }}>宽</span>
          <input
            type="number"
            min={2}
            max={4096}
            value={widthInput}
            disabled={params.usePercent}
            aria-label="宽"
            onChange={(e) => {
              setWidthInput(e.target.value);
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n) && n >= 2 && !params.usePercent) {
                onChange({ sizePreset: "custom", width: clampNum(n, 2, 4096) });
              }
            }}
            onBlur={() => {
              const n = parseInt(widthInput, 10);
              if (!Number.isNaN(n) && n > 0) {
                const w = clampNum(n, 2, 4096);
                setWidthInput(String(w));
                onChange({ sizePreset: "custom", width: w });
              } else {
                setWidthInput(params.width != null ? String(params.width) : "");
              }
            }}
            className="h-9 w-[108px] rounded-md border px-2.5 text-sm tabular-nums outline-none focus:border-[#00a1d6] disabled:opacity-60"
            style={{
              borderColor: "var(--split-color)",
              backgroundColor: "var(--card-color)",
              color: "var(--content-color)",
            }}
          />
        </div>

        <span style={{ color: "var(--desc-color)" }}>×</span>

        <div className="flex items-center gap-2">
          <span style={{ color: "var(--content-color)" }}>高</span>
          <input
            type="number"
            min={2}
            max={4096}
            value={heightInput}
            disabled={params.usePercent}
            placeholder="自动"
            aria-label="高"
            onChange={(e) => {
              setHeightInput(e.target.value);
              if (e.target.value.trim() === "") {
                onChange({ sizePreset: "custom", height: null });
                return;
              }
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n) && n >= 2 && !params.usePercent) {
                onChange({ sizePreset: "custom", height: clampNum(n, 2, 4096) });
              }
            }}
            onBlur={() => {
              if (heightInput.trim() === "") {
                onChange({ sizePreset: "custom", height: null });
                return;
              }
              const n = parseInt(heightInput, 10);
              if (!Number.isNaN(n) && n > 0) {
                const h = clampNum(n, 2, 4096);
                setHeightInput(String(h));
                onChange({ sizePreset: "custom", height: h });
              } else {
                setHeightInput(params.height != null ? String(params.height) : "");
              }
            }}
            className="h-9 w-[108px] rounded-md border px-2.5 text-sm tabular-nums outline-none focus:border-[#00a1d6] disabled:opacity-60"
            style={{
              borderColor: "var(--split-color)",
              backgroundColor: "var(--input-bg)",
              color: "var(--content-color)",
            }}
          />
        </div>

        <div className="flex items-center gap-2">
          <span style={{ color: "var(--content-color)" }}>帧率</span>
          <input
            type="number"
            min={1}
            max={60}
            value={fpsInput}
            aria-label="帧率"
            onChange={(e) => {
              setFpsInput(e.target.value);
              const n = parseInt(e.target.value, 10);
              if (!Number.isNaN(n) && n >= 1 && n <= 60) {
                onChange({ fps: n });
              }
            }}
            onBlur={() => {
              const n = parseInt(fpsInput, 10);
              const clamped = Number.isNaN(n) ? params.fps : clampNum(n, 1, 60);
              setFpsInput(String(clamped));
              onChange({ fps: clamped });
            }}
            className="h-9 w-[72px] rounded-md px-2.5 text-sm tabular-nums outline-none focus:ring-1 focus:ring-[#00a1d6]"
            style={{
              backgroundColor: "var(--input-bg)",
              color: "var(--content-color)",
            }}
          />
        </div>
      </div>

      {/* Row 3: Quality + Loop + Apply checkboxes */}
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <span style={{ color: "var(--content-color)" }}>质量</span>
          <input
            type="range"
            min={0}
            max={100}
            step={10}
            value={params.quality}
            aria-label="质量"
            onChange={(e) => onChange({ quality: parseInt(e.target.value, 10) })}
            className="giflow-slider w-[112px]"
            style={{
              background: `linear-gradient(to right, var(--primary-color) ${params.quality}%, var(--split-color) ${params.quality}%)`,
            }}
          />
          <span className="w-[38px] tabular-nums" style={{ color: "var(--content-color)" }}>
            {params.quality}%
          </span>
        </div>

        <label className="flex cursor-pointer items-center gap-2">
          <Toggle
            checked={params.loop}
            ariaLabel="循环"
            onChange={(checked) => onChange({ loop: checked })}
          />
          <span style={{ color: "var(--content-color)" }}>循环</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <span style={{ color: "var(--content-color)" }}>应用</span>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={applyTimeToAll}
              onChange={(e) => onApplyTimeToAllChange(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded-sm accent-[#00a1d6]"
            />
            <span style={{ color: "var(--content-color)" }}>时间出入点</span>
          </label>
          <label className="inline-flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={applySizeToAll}
              onChange={(e) => onApplySizeToAllChange(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded-sm accent-[#00a1d6]"
            />
            <span style={{ color: "var(--content-color)" }}>尺寸</span>
          </label>
          <span style={{ color: "var(--content-color)" }}>到全部视频</span>
        </div>
      </div>

      {/* Config persistence bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5 text-xs"
        style={{ borderColor: "var(--split-color)" }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-1.5" style={{ color: "var(--desc-color)" }}>
            <input
              type="checkbox"
              checked={autoSaveConfig}
              onChange={(e) => onAutoSaveConfigChange(e.target.checked)}
              className="h-3.5 w-3.5 cursor-pointer rounded-sm accent-[#00a1d6]"
            />
            <span>自动记住我的选项（下次启动自动加载）</span>
          </label>
          {savedHint && (
            <span className="inline-flex items-center gap-1 font-medium text-[#00a1d6]">
              <Check className="h-3.5 w-3.5" />
              {savedHint}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSaveAsDefault}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 font-medium transition hover:border-[#00a1d6] hover:text-[#00a1d6]"
            style={{
              borderColor: "var(--split-color)",
              backgroundColor: "var(--card-color)",
              color: "var(--content-color)",
            }}
          >
            <Save className="h-3.5 w-3.5" />
            保存为默认
          </button>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2.5 py-1 transition hover:border-[#00a1d6] hover:text-[#00a1d6]"
            style={{
              borderColor: "var(--split-color)",
              backgroundColor: "var(--card-color)",
              color: "var(--desc-color)",
            }}
          >
            <RotateCcw className="h-3 w-3" />
            恢复默认 (240×240, 40%)
          </button>
        </div>
      </div>
    </div>
  );
}
