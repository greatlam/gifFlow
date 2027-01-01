import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, GitPullRequest } from "lucide-react";
import Sidebar from "./components/Sidebar";
import VideoPreview from "./components/VideoPreview";
import ParameterPanel from "./components/ParameterPanel";
import ColorAdjustPanel from "./components/ColorAdjustPanel";
import PendingList from "./components/PendingList";
import QueueView from "./components/QueueView";
import PatchView from "./components/PatchView";
import SettingsView from "./components/SettingsView";
import {
  DEFAULT_COLOR_ADJUSTMENTS,
  FACTORY_DEFAULT_CONFIG,
  cloneColor,
  estimateOutputSizeBytes,
  formatFileSize,
  pickSizeIntent,
  resolveOutputSize,
  type ColorAdjustments,
  type ConversionParams,
  type ConversionTask,
  type OutputMode,
  type PageId,
  type PendingVideo,
  type SavedConversionConfig,
  type SizeIntentFields,
  type ThemeMode,
} from "./types/giflow";
import { loadSavedConfig, loadTheme, persistSavedConfig, persistTheme } from "./lib/storage";
import { encodeVideoToGif, extractVideoMetadata, triggerDownload } from "./lib/gifEncoder";

type TimeSnap = { inPointSeconds: number; outPointSeconds: number };

export default function App() {
  const initialConfig = useMemo(() => loadSavedConfig(), []);
  const [savedConfig, setSavedConfig] = useState<SavedConversionConfig>(initialConfig);
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [activePage, setActivePage] = useState<PageId>("convert");

  const [videos, setVideos] = useState<PendingVideo[]>([]);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<ConversionTask[]>([]);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const [applyTimeToAll, setApplyTimeToAll] = useState(initialConfig.applyTimeToAll);
  const [applySizeToAll, setApplySizeToAll] = useState(initialConfig.applySizeToAll);
  const [sharedTime, setSharedTime] = useState<TimeSnap>({
    inPointSeconds: 0,
    outPointSeconds: 60,
  });
  const [sharedSize, setSharedSize] = useState<SizeIntentFields>(() =>
    pickSizeIntent(initialConfig)
  );
  const [batchParams, setBatchParams] = useState(() => ({
    fps: initialConfig.fps,
    quality: initialConfig.quality,
    loop: initialConfig.loop,
    outputMode: initialConfig.outputMode,
    customOutputDir: initialConfig.customOutputDir,
    outputFormat: initialConfig.outputFormat,
    color: cloneColor(initialConfig.color),
  }));

  const [savedHint, setSavedHint] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const sizeSnapshotRef = useRef<Map<string, SizeIntentFields> | null>(null);
  const timeSnapshotRef = useRef<Map<string, TimeSnap> | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
    }
    persistTheme(theme);
  }, [theme]);

  const showHint = useCallback((msg: string) => {
    setSavedHint(msg);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setSavedHint(null), 2200);
  }, []);

  const commitSavedConfig = useCallback(
    (next: SavedConversionConfig, toastMsg = "已保存，下次启动自动加载") => {
      setSavedConfig(next);
      persistSavedConfig(next);
      showHint(toastMsg);
    },
    [showHint]
  );

  const previewVideo =
    (selectedVideoId ? videos.find((v) => v.id === selectedVideoId) : null) ?? videos[0] ?? null;

  const formInPoint = applyTimeToAll
    ? sharedTime.inPointSeconds
    : (previewVideo?.params.inPointSeconds ?? 0);
  const formOutPoint = applyTimeToAll
    ? sharedTime.outPointSeconds
    : (previewVideo?.params.outPointSeconds ?? 0);

  const formParams: ConversionParams = useMemo(() => {
    const size = applySizeToAll
      ? sharedSize
      : previewVideo
        ? pickSizeIntent(previewVideo.params)
        : sharedSize;
    return {
      ...size,
      ...batchParams,
      inPointSeconds: formInPoint,
      outPointSeconds: formOutPoint,
    };
  }, [applySizeToAll, sharedSize, previewVideo, batchParams, formInPoint, formOutPoint]);

  const resolvedPreviewSize = useMemo(
    () =>
      resolveOutputSize(
        pickSizeIntent(formParams),
        previewVideo?.sourceWidth,
        previewVideo?.sourceHeight
      ),
    [formParams, previewVideo?.sourceWidth, previewVideo?.sourceHeight]
  );

  const outputDurationSec = Math.max(0, formOutPoint - formInPoint);
  const estimatedSizeLabel = useMemo(() => {
    if (!previewVideo || outputDurationSec <= 0) return "0 KB";
    const bytes = estimateOutputSizeBytes({
      durationSec: outputDurationSec,
      fps: formParams.fps,
      width: resolvedPreviewSize.width,
      height: resolvedPreviewSize.height,
      quality: formParams.quality,
      format: formParams.outputFormat,
    });
    return formatFileSize(bytes);
  }, [previewVideo, outputDurationSec, formParams.fps, formParams.quality, formParams.outputFormat, resolvedPreviewSize]);

  // Update out-of-range warnings when videos or shared time change
  useEffect(() => {
    setVideos((prev) => {
      let changed = false;
      const next = prev.map((v) => {
        const outSec = applyTimeToAll ? sharedTime.outPointSeconds : v.params.outPointSeconds;
        const warn = outSec > v.durationSeconds + 0.05;
        if (warn !== v.warningOutOfRange) {
          changed = true;
          return { ...v, warningOutOfRange: warn };
        }
        return v;
      });
      return changed ? next : prev;
    });
  }, [applyTimeToAll, sharedTime.outPointSeconds]);

  const addFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((f) => f.type.startsWith("video/") || /\.(mp4|webm|mov|m4v|mkv|avi)$/i.test(f.name));
      if (files.length === 0) return;

      for (const file of files) {
        const objectUrl = URL.createObjectURL(file);
        const meta = await extractVideoMetadata(objectUrl);
        const id = crypto.randomUUID();
        const seedSize = applySizeToAll ? sharedSize : pickSizeIntent(savedConfig);
        const newVideo: PendingVideo = {
          id,
          file,
          objectUrl,
          displayName: file.name,
          fileSize: file.size,
          thumbnailUrl: meta.thumbnailUrl,
          durationSeconds: meta.durationSeconds,
          sourceWidth: meta.sourceWidth,
          sourceHeight: meta.sourceHeight,
          warningOutOfRange: false,
          params: {
            ...seedSize,
            ...batchParams,
            inPointSeconds: 0,
            outPointSeconds: meta.durationSeconds,
          },
        };
        setVideos((prev) => {
          const isFirst = prev.length === 0;
          if (isFirst) {
            setSelectedVideoId(id);
            setSharedTime({ inPointSeconds: 0, outPointSeconds: meta.durationSeconds });
          }
          return [...prev, newVideo];
        });
      }
    },
    [applySizeToAll, sharedSize, savedConfig, batchParams]
  );

  const maybeAutoSave = useCallback(
    (overrides?: {
      size?: SizeIntentFields;
      batch?: typeof batchParams;
      applySize?: boolean;
      applyTime?: boolean;
    }) => {
      if (!savedConfig.autoSaveConfig) return;
      const size = overrides?.size ?? sharedSize;
      const batch = overrides?.batch ?? batchParams;
      const next: SavedConversionConfig = {
        ...size,
        fps: batch.fps,
        quality: batch.quality,
        loop: batch.loop,
        outputMode: batch.outputMode,
        customOutputDir: batch.customOutputDir,
        outputFormat: batch.outputFormat,
        color: batch.color,
        applySizeToAll: overrides?.applySize ?? applySizeToAll,
        applyTimeToAll: overrides?.applyTime ?? applyTimeToAll,
        autoSaveConfig: savedConfig.autoSaveConfig,
      };
      setSavedConfig(next);
      persistSavedConfig(next);
    },
    [savedConfig.autoSaveConfig, sharedSize, batchParams, applySizeToAll, applyTimeToAll]
  );

  const handleColorChange = useCallback(
    (nextColor: ColorAdjustments) => {
      const cloned = cloneColor(nextColor);
      const nextBatch = { ...batchParams, color: cloned };
      setBatchParams(nextBatch);
      setVideos((prev) =>
        prev.map((v) => ({ ...v, params: { ...v.params, color: cloneColor(cloned) } }))
      );
      maybeAutoSave({ batch: nextBatch });
    },
    [batchParams, maybeAutoSave]
  );

  const handleParamsChange = useCallback(
    (patch: Partial<ConversionParams>) => {
      const hasSize =
        patch.sizePreset !== undefined ||
        patch.width !== undefined ||
        patch.height !== undefined ||
        patch.usePercent !== undefined ||
        patch.percent !== undefined;
      const hasBatch =
        patch.fps !== undefined ||
        patch.quality !== undefined ||
        patch.loop !== undefined ||
        patch.outputMode !== undefined ||
        patch.customOutputDir !== undefined ||
        patch.outputFormat !== undefined;

      let nextSize = sharedSize;
      if (hasSize) {
        if (applySizeToAll || !previewVideo) {
          nextSize = pickSizeIntent({ ...sharedSize, ...patch });
          setSharedSize(nextSize);
          setVideos((prev) =>
            prev.map((v) => ({ ...v, params: { ...v.params, ...nextSize } }))
          );
        } else {
          nextSize = pickSizeIntent({ ...previewVideo.params, ...patch });
          setVideos((prev) =>
            prev.map((v) =>
              v.id === previewVideo.id ? { ...v, params: { ...v.params, ...nextSize } } : v
            )
          );
        }
      }

      let nextBatch = batchParams;
      if (hasBatch) {
        nextBatch = {
          fps: patch.fps ?? batchParams.fps,
          quality: patch.quality ?? batchParams.quality,
          loop: patch.loop ?? batchParams.loop,
          outputMode: patch.outputMode ?? batchParams.outputMode,
          customOutputDir:
            patch.customOutputDir !== undefined
              ? patch.customOutputDir
              : batchParams.customOutputDir,
          outputFormat: patch.outputFormat ?? batchParams.outputFormat,
          color: patch.color ? cloneColor(patch.color) : batchParams.color,
        };
        setBatchParams(nextBatch);
        setVideos((prev) =>
          prev.map((v) => ({ ...v, params: { ...v.params, ...nextBatch } }))
        );
      }

      if (hasSize || hasBatch) {
        maybeAutoSave({ size: nextSize, batch: nextBatch });
      }
    },
    [sharedSize, applySizeToAll, previewVideo, batchParams, maybeAutoSave]
  );

  const handleInPointChange = useCallback(
    (val: number) => {
      if (applyTimeToAll) {
        setSharedTime((t) => ({ ...t, inPointSeconds: val }));
        setVideos((prev) =>
          prev.map((v) => ({ ...v, params: { ...v.params, inPointSeconds: val } }))
        );
      } else if (previewVideo) {
        setVideos((prev) =>
          prev.map((v) =>
            v.id === previewVideo.id ? { ...v, params: { ...v.params, inPointSeconds: val } } : v
          )
        );
      }
    },
    [applyTimeToAll, previewVideo]
  );

  const handleOutPointChange = useCallback(
    (val: number) => {
      if (applyTimeToAll) {
        setSharedTime((t) => ({ ...t, outPointSeconds: val }));
        setVideos((prev) =>
          prev.map((v) => ({ ...v, params: { ...v.params, outPointSeconds: val } }))
        );
      } else if (previewVideo) {
        setVideos((prev) =>
          prev.map((v) =>
            v.id === previewVideo.id ? { ...v, params: { ...v.params, outPointSeconds: val } } : v
          )
        );
      }
    },
    [applyTimeToAll, previewVideo]
  );

  const handleApplySizeToAllChange = useCallback(
    (checked: boolean) => {
      if (checked) {
        const snap = new Map<string, SizeIntentFields>();
        videos.forEach((v) => snap.set(v.id, pickSizeIntent(v.params)));
        sizeSnapshotRef.current = snap;
        const seed = previewVideo ? pickSizeIntent(previewVideo.params) : sharedSize;
        setSharedSize(seed);
        setVideos((prev) => prev.map((v) => ({ ...v, params: { ...v.params, ...seed } })));
      } else if (sizeSnapshotRef.current) {
        const snap = sizeSnapshotRef.current;
        setVideos((prev) =>
          prev.map((v) => {
            const old = snap.get(v.id);
            return old ? { ...v, params: { ...v.params, ...old } } : v;
          })
        );
        sizeSnapshotRef.current = null;
      }
      setApplySizeToAll(checked);
      maybeAutoSave({ applySize: checked });
    },
    [videos, previewVideo, sharedSize, maybeAutoSave]
  );

  const handleApplyTimeToAllChange = useCallback(
    (checked: boolean) => {
      if (checked) {
        const snap = new Map<string, TimeSnap>();
        videos.forEach((v) =>
          snap.set(v.id, {
            inPointSeconds: v.params.inPointSeconds,
            outPointSeconds: v.params.outPointSeconds,
          })
        );
        timeSnapshotRef.current = snap;
        const seed = previewVideo
          ? {
              inPointSeconds: previewVideo.params.inPointSeconds,
              outPointSeconds: previewVideo.params.outPointSeconds,
            }
          : sharedTime;
        setSharedTime(seed);
        setVideos((prev) => prev.map((v) => ({ ...v, params: { ...v.params, ...seed } })));
      } else if (timeSnapshotRef.current) {
        const snap = timeSnapshotRef.current;
        setVideos((prev) =>
          prev.map((v) => {
            const old = snap.get(v.id);
            return old ? { ...v, params: { ...v.params, ...old } } : v;
          })
        );
        timeSnapshotRef.current = null;
      }
      setApplyTimeToAll(checked);
      maybeAutoSave({ applyTime: checked });
    },
    [videos, previewVideo, sharedTime, maybeAutoSave]
  );

  const handleSaveAsDefault = useCallback(() => {
    const next: SavedConversionConfig = {
      ...pickSizeIntent(formParams),
      fps: formParams.fps,
      quality: formParams.quality,
      loop: formParams.loop,
      outputMode: formParams.outputMode,
      customOutputDir: formParams.customOutputDir,
      outputFormat: formParams.outputFormat,
      color: cloneColor(batchParams.color),
      applySizeToAll,
      applyTimeToAll,
      autoSaveConfig: savedConfig.autoSaveConfig,
    };
    commitSavedConfig(next, "已保存为默认配置，下次启动自动加载");
  }, [formParams, batchParams.color, applySizeToAll, applyTimeToAll, savedConfig.autoSaveConfig, commitSavedConfig]);

  const handleResetDefaults = useCallback(() => {
    const d: SavedConversionConfig = {
      ...FACTORY_DEFAULT_CONFIG,
      color: cloneColor(DEFAULT_COLOR_ADJUSTMENTS),
    };
    setApplySizeToAll(d.applySizeToAll);
    setApplyTimeToAll(d.applyTimeToAll);
    setSharedSize(pickSizeIntent(d));
    setBatchParams({
      fps: d.fps,
      quality: d.quality,
      loop: d.loop,
      outputMode: d.outputMode,
      customOutputDir: d.customOutputDir,
      outputFormat: d.outputFormat,
      color: cloneColor(DEFAULT_COLOR_ADJUSTMENTS),
    });
    setVideos((prev) =>
      prev.map((v) => ({
        ...v,
        params: {
          ...v.params,
          ...pickSizeIntent(d),
          fps: d.fps,
          quality: d.quality,
          loop: d.loop,
          outputMode: d.outputMode,
          customOutputDir: d.customOutputDir,
          outputFormat: d.outputFormat,
          color: cloneColor(DEFAULT_COLOR_ADJUSTMENTS),
        },
      }))
    );
    commitSavedConfig(d, "已恢复默认 (240×240, 40%, 尺寸到全部视频)");
  }, [commitSavedConfig]);

  const handleUpdateSavedConfigFromSettings = useCallback(
    (patch: Partial<SavedConversionConfig>) => {
      const next: SavedConversionConfig = {
        ...savedConfig,
        ...patch,
        color: patch.color ? cloneColor(patch.color) : cloneColor(savedConfig.color),
      };
      commitSavedConfig(next, "默认配置已保存");
      setSharedSize(pickSizeIntent(next));
      setApplySizeToAll(next.applySizeToAll);
      setApplyTimeToAll(next.applyTimeToAll);
      setBatchParams({
        fps: next.fps,
        quality: next.quality,
        loop: next.loop,
        outputMode: next.outputMode,
        customOutputDir: next.customOutputDir,
        outputFormat: next.outputFormat,
        color: cloneColor(next.color),
      });
    },
    [savedConfig, commitSavedConfig]
  );

  const handleRemoveVideo = useCallback((id: string) => {
    setVideos((prev) => {
      const target = prev.find((v) => v.id === id);
      if (target) URL.revokeObjectURL(target.objectUrl);
      const rest = prev.filter((v) => v.id !== id);
      setSelectedVideoId((sel) => (sel === id ? (rest[0]?.id ?? null) : sel));
      return rest;
    });
  }, []);

  const handleClearVideos = useCallback(() => {
    setVideos((prev) => {
      prev.forEach((v) => URL.revokeObjectURL(v.objectUrl));
      return [];
    });
    setSelectedVideoId(null);
  }, []);

  const handleStartConversion = useCallback(async () => {
    if (videos.length === 0 || isConverting) return;
    setIsConverting(true);
    setActivePage("queue");

    const jobs = videos.map((v) => {
      const sizeIntent = applySizeToAll ? sharedSize : pickSizeIntent(v.params);
      const resolved = resolveOutputSize(sizeIntent, v.sourceWidth, v.sourceHeight);
      const inSec = applyTimeToAll ? sharedTime.inPointSeconds : v.params.inPointSeconds;
      const rawOut = applyTimeToAll ? sharedTime.outPointSeconds : v.params.outPointSeconds;
      const outSec = Math.min(v.durationSeconds, Math.max(inSec + 0.05, rawOut));
      const baseName = v.displayName.replace(/\.[^.]+$/, "");
      const taskId = crypto.randomUUID();
      return {
        video: v,
        task: {
          id: taskId,
          sourceName: v.displayName,
          outputName: `${baseName}.gif`,
          format: "gif" as const,
          width: resolved.width,
          height: resolved.height,
          fps: batchParams.fps,
          quality: batchParams.quality,
          loop: batchParams.loop,
          durationSec: Math.max(0.05, outSec - inSec),
          status: "processing" as const,
          progress: 0,
          outputUrl: null,
          outputBytes: 0,
          error: null,
          createdAt: Date.now(),
        },
        inSec,
        outSec,
      };
    });

    setTasks((prev) => [...jobs.map((j) => j.task), ...prev]);

    for (const job of jobs) {
      try {
        const blob = await encodeVideoToGif({
          objectUrl: job.video.objectUrl,
          width: job.task.width,
          height: job.task.height,
          fps: job.task.fps,
          quality: job.task.quality,
          loop: job.task.loop,
          inPointSeconds: job.inSec,
          outPointSeconds: job.outSec,
          color: batchParams.color,
          onProgress: (p) => {
            setTasks((prev) =>
              prev.map((t) => (t.id === job.task.id ? { ...t, progress: p } : t))
            );
          },
        });
        const url = URL.createObjectURL(blob);
        setTasks((prev) =>
          prev.map((t) =>
            t.id === job.task.id
              ? { ...t, status: "completed", progress: 100, outputUrl: url, outputBytes: blob.size }
              : t
          )
        );
        if (jobs.length === 1) {
          triggerDownload(url, job.task.outputName);
        }
      } catch (err) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === job.task.id
              ? {
                  ...t,
                  status: "failed",
                  error: err instanceof Error ? err.message : "转换失败",
                }
              : t
          )
        );
      }
    }

    setIsConverting(false);
  }, [videos, isConverting, applySizeToAll, sharedSize, applyTimeToAll, sharedTime, batchParams]);

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{ backgroundColor: "var(--bg-color)", color: "var(--content-color)" }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        if (e.dataTransfer.files?.length) {
          void addFiles(e.dataTransfer.files);
          setActivePage("convert");
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void addFiles(e.target.files);
          }
          e.target.value = "";
        }}
      />

      <Sidebar
        activePage={activePage}
        onPageChange={setActivePage}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        queueCount={tasks.filter((t) => t.status === "processing").length || tasks.length}
      />

      {activePage === "convert" && (
        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          {isDraggingOver && (
            <div className="absolute inset-0 z-40 flex items-center justify-center border-2 border-dashed border-[#00a1d6] bg-[#00a1d6]/10 backdrop-blur-[1px]">
              <div className="rounded-lg bg-white/95 px-6 py-4 text-sm font-semibold text-[#00a1d6] shadow-lg dark:bg-neutral-900">
                松开鼠标添加到待转换列表
              </div>
            </div>
          )}

          {/* Center workspace */}
          <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 py-4">
            <div className="flex shrink-0 items-center justify-between gap-3">
              <h1 className="text-sm font-semibold" style={{ color: "var(--content-color)" }}>
                预览与入/出点
              </h1>
              <button
                type="button"
                onClick={() => setActivePage("patch")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium text-[#00a1d6] transition hover:bg-[#e6f5fb] dark:hover:bg-[#00a1d6]/15"
                style={{ borderColor: "var(--split-color)" }}
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                查看/下载 greatlam/giflow 源码补丁
              </button>
            </div>

            <VideoPreview
              video={previewVideo}
              inPointSeconds={formInPoint}
              outPointSeconds={formOutPoint}
              fps={formParams.fps}
              color={batchParams.color}
              onInPointChange={handleInPointChange}
              onOutPointChange={handleOutPointChange}
              onPickFiles={() => fileInputRef.current?.click()}
            />

            <ColorAdjustPanel
              color={batchParams.color}
              onChange={handleColorChange}
            />

            <ParameterPanel
              params={formParams}
              sourceWidth={previewVideo?.sourceWidth ?? null}
              sourceHeight={previewVideo?.sourceHeight ?? null}
              applyTimeToAll={applyTimeToAll}
              applySizeToAll={applySizeToAll}
              autoSaveConfig={savedConfig.autoSaveConfig}
              savedHint={savedHint}
              onChange={handleParamsChange}
              onApplyTimeToAllChange={handleApplyTimeToAllChange}
              onApplySizeToAllChange={handleApplySizeToAllChange}
              onAutoSaveConfigChange={(v) => {
                const next = { ...savedConfig, autoSaveConfig: v };
                setSavedConfig(next);
                persistSavedConfig(next);
                showHint(v ? "已开启自动记住修改" : "已关闭自动记住，可手动点击保存");
              }}
              onSaveAsDefault={handleSaveAsDefault}
              onResetDefaults={handleResetDefaults}
            />

            {/* Output row matching screenshot */}
            <div
              className="flex shrink-0 flex-col gap-2 border-t pt-3"
              style={{ borderColor: "var(--split-color)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold" style={{ color: "var(--content-color)" }}>
                  输出位置
                </span>
                <span className="tabular-nums" style={{ color: "var(--desc-color)" }}>
                  最终时长 {outputDurationSec.toFixed(1)} 秒，预估大小 ~{estimatedSizeLabel}（输出{" "}
                  {resolvedPreviewSize.width}×{resolvedPreviewSize.height}）
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-sm">
                {(
                  [
                    { id: "downloadsDir", label: "系统下载文件夹" },
                    { id: "sourceDir", label: "所在文件夹" },
                    { id: "customDir", label: "指定文件夹" },
                  ] as { id: OutputMode; label: string }[]
                ).map((item) => (
                  <label key={item.id} className="inline-flex cursor-pointer items-center gap-1.5">
                    <input
                      type="radio"
                      name="outputMode"
                      checked={formParams.outputMode === item.id}
                      onChange={() => handleParamsChange({ outputMode: item.id })}
                      className="h-3.5 w-3.5 cursor-pointer accent-[#00a1d6]"
                    />
                    <span style={{ color: "var(--content-color)" }}>{item.label}</span>
                  </label>
                ))}

                <input
                  type="text"
                  value={formParams.customOutputDir}
                  placeholder="浏览器将直接下载到本地"
                  onChange={(e) => handleParamsChange({ customOutputDir: e.target.value })}
                  className="h-9 min-w-[140px] flex-1 rounded-md px-3 text-xs outline-none focus:ring-1 focus:ring-[#00a1d6]"
                  style={{
                    backgroundColor: "var(--input-bg)",
                    color: "var(--content-color)",
                  }}
                />

                <div className="inline-flex shrink-0 overflow-hidden rounded-md bg-[#00a1d6] text-white">
                  <button
                    type="button"
                    disabled={videos.length === 0 || isConverting}
                    onClick={() => void handleStartConversion()}
                    className="h-9 cursor-pointer px-4 text-sm font-medium transition hover:bg-[#0091c2] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {isConverting ? "转换中..." : "转换到GIF"}
                  </button>
                  <button
                    type="button"
                    aria-label="格式选项"
                    onClick={() => setActivePage("settings")}
                    className="flex h-9 w-8 cursor-pointer items-center justify-center border-l border-white/25 transition hover:bg-[#0091c2]"
                  >
                    <ChevronDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <PendingList
            videos={videos}
            selectedVideoId={previewVideo?.id ?? null}
            onSelect={setSelectedVideoId}
            onRemove={handleRemoveVideo}
            onClear={handleClearVideos}
            onAddClick={() => fileInputRef.current?.click()}
          />
        </main>
      )}

      {activePage === "queue" && (
        <QueueView
          tasks={tasks}
          onRemove={(id) => {
            setTasks((prev) => {
              const target = prev.find((t) => t.id === id);
              if (target?.outputUrl) URL.revokeObjectURL(target.outputUrl);
              return prev.filter((t) => t.id !== id);
            });
          }}
          onClearCompleted={() => {
            setTasks((prev) => {
              prev.forEach((t) => {
                if (t.status !== "processing" && t.outputUrl) {
                  URL.revokeObjectURL(t.outputUrl);
                }
              });
              return prev.filter((t) => t.status === "processing");
            });
          }}
        />
      )}

      {activePage === "patch" && <PatchView />}

      {activePage === "settings" && (
        <SettingsView
          savedConfig={savedConfig}
          theme={theme}
          savedHint={savedHint}
          onUpdateSavedConfig={handleUpdateSavedConfigFromSettings}
          onResetDefaults={handleResetDefaults}
          onThemeChange={setTheme}
        />
      )}
    </div>
  );
}
