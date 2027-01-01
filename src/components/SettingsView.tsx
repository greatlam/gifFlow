import { RotateCcw, Save, Check } from "lucide-react";
import Toggle from "./Toggle";
import ColorAdjustPanel from "./ColorAdjustPanel";
import { SIZE_PRESETS, type SavedConversionConfig, type ThemeMode } from "../types/giflow";

interface SettingsViewProps {
  savedConfig: SavedConversionConfig;
  theme: ThemeMode;
  savedHint: string | null;
  onUpdateSavedConfig: (patch: Partial<SavedConversionConfig>) => void;
  onResetDefaults: () => void;
  onThemeChange: (t: ThemeMode) => void;
}

export default function SettingsView({
  savedConfig,
  theme,
  savedHint,
  onUpdateSavedConfig,
  onResetDefaults,
  onThemeChange,
}: SettingsViewProps) {
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-y-auto p-6">
      <div className="max-w-2xl">
        <h2 className="text-base font-semibold" style={{ color: "var(--content-color)" }}>
          默认配置与偏好设置
        </h2>
        <p className="mt-1 text-xs" style={{ color: "var(--desc-color)" }}>
          以下配置会保存在浏览器本地，下次打开程序时自动恢复
        </p>

        <section
          className="mt-5 flex flex-col gap-4 rounded-lg border p-4 text-sm"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-medium" style={{ color: "var(--content-color)" }}>
                启动默认尺寸预设
              </div>
              <div className="text-xs" style={{ color: "var(--desc-color)" }}>
                新打开程序及添加新视频时使用的默认尺寸模式
              </div>
            </div>
            <select
              value={savedConfig.sizePreset}
              onChange={(e) => onUpdateSavedConfig({ sizePreset: e.target.value })}
              className="h-9 rounded-md border px-2.5 text-sm outline-none focus:border-[#00a1d6]"
              style={{
                borderColor: "var(--split-color)",
                backgroundColor: "var(--input-bg)",
                color: "var(--content-color)",
              }}
            >
              {Object.entries(SIZE_PRESETS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <label className="flex flex-col gap-1">
              <span className="text-xs" style={{ color: "var(--desc-color)" }}>默认宽 (px)</span>
              <input
                type="number"
                min={2}
                max={4096}
                value={savedConfig.width ?? ""}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onUpdateSavedConfig({
                    sizePreset: "custom",
                    width: Number.isNaN(n) ? null : Math.max(2, Math.min(4096, n)),
                  });
                }}
                className="h-9 rounded-md border px-2.5 text-sm tabular-nums outline-none focus:border-[#00a1d6]"
                style={{
                  borderColor: "var(--split-color)",
                  backgroundColor: "var(--input-bg)",
                  color: "var(--content-color)",
                }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs" style={{ color: "var(--desc-color)" }}>默认高 (px)</span>
              <input
                type="number"
                min={2}
                max={4096}
                value={savedConfig.height ?? ""}
                placeholder="自动"
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  onUpdateSavedConfig({
                    sizePreset: "custom",
                    height: Number.isNaN(n) ? null : Math.max(2, Math.min(4096, n)),
                  });
                }}
                className="h-9 rounded-md border px-2.5 text-sm tabular-nums outline-none focus:border-[#00a1d6]"
                style={{
                  borderColor: "var(--split-color)",
                  backgroundColor: "var(--input-bg)",
                  color: "var(--content-color)",
                }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs" style={{ color: "var(--desc-color)" }}>默认帧率</span>
              <input
                type="number"
                min={1}
                max={60}
                value={savedConfig.fps}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onUpdateSavedConfig({ fps: Math.max(1, Math.min(60, n)) });
                  }
                }}
                className="h-9 rounded-md border px-2.5 text-sm tabular-nums outline-none focus:border-[#00a1d6]"
                style={{
                  borderColor: "var(--split-color)",
                  backgroundColor: "var(--input-bg)",
                  color: "var(--content-color)",
                }}
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs" style={{ color: "var(--desc-color)" }}>默认质量 (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step={10}
                value={savedConfig.quality}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onUpdateSavedConfig({ quality: Math.max(0, Math.min(100, n)) });
                  }
                }}
                className="h-9 rounded-md border px-2.5 text-sm tabular-nums outline-none focus:border-[#00a1d6]"
                style={{
                  borderColor: "var(--split-color)",
                  backgroundColor: "var(--input-bg)",
                  color: "var(--content-color)",
                }}
              />
            </label>
          </div>

          <div className="flex flex-col gap-3 border-t pt-4" style={{ borderColor: "var(--split-color)" }}>
            <label className="flex items-center justify-between">
              <span style={{ color: "var(--content-color)" }}>默认循环播放 GIF</span>
              <Toggle
                checked={savedConfig.loop}
                onChange={(v) => onUpdateSavedConfig({ loop: v })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span style={{ color: "var(--content-color)" }}>默认勾选「尺寸到全部视频」</span>
              <Toggle
                checked={savedConfig.applySizeToAll}
                onChange={(v) => onUpdateSavedConfig({ applySizeToAll: v })}
              />
            </label>
            <label className="flex items-center justify-between">
              <span style={{ color: "var(--content-color)" }}>默认勾选「时间出入点到全部视频」</span>
              <Toggle
                checked={savedConfig.applyTimeToAll}
                onChange={(v) => onUpdateSavedConfig({ applyTimeToAll: v })}
              />
            </label>
            <label className="flex items-center justify-between">
              <div>
                <div style={{ color: "var(--content-color)" }}>自动记住修改</div>
                <div className="text-xs" style={{ color: "var(--desc-color)" }}>
                  开启后在转换页修改参数会自动保存，下次启动直接恢复
                </div>
              </div>
              <Toggle
                checked={savedConfig.autoSaveConfig}
                onChange={(v) => onUpdateSavedConfig({ autoSaveConfig: v })}
              />
            </label>
            <div className="flex items-center justify-between">
              <span style={{ color: "var(--content-color)" }}>界面主题</span>
              <div className="flex gap-2">
                {(["light", "dark"] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onThemeChange(mode)}
                    className="h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition"
                    style={{
                      borderColor: theme === mode ? "var(--primary-color)" : "var(--split-color)",
                      backgroundColor: theme === mode ? "var(--primary-soft)" : "transparent",
                      color: theme === mode ? "var(--primary-color)" : "var(--content-color)",
                    }}
                  >
                    {mode === "light" ? "浅色" : "深色"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t pt-4" style={{ borderColor: "var(--split-color)" }}>
            <div className="mb-2 text-xs font-medium" style={{ color: "var(--desc-color)" }}>
              启动默认色彩参数（对比度 / 饱和度 / 黑场 / 8色 HSL 分色）
            </div>
            <ColorAdjustPanel
              color={savedConfig.color}
              onChange={(color) => onUpdateSavedConfig({ color })}
            />
          </div>

          <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: "var(--split-color)" }}>
            <div className="text-xs">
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
                onClick={onResetDefaults}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition hover:border-[#00a1d6] hover:text-[#00a1d6]"
                style={{ borderColor: "var(--split-color)", color: "var(--desc-color)" }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                恢复默认 (240×240, 40%)
              </button>
              <button
                type="button"
                onClick={() => onUpdateSavedConfig({})}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-[#00a1d6] px-3 text-xs font-medium text-white transition hover:bg-[#0091c2]"
              >
                <Save className="h-3.5 w-3.5" />
                立即保存
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
