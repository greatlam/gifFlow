import { useEffect, useRef, useState } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  RotateCcw,
  Upload,
} from "lucide-react";
import {
  formatTimecode,
  hasHslAdjust,
  isDefaultColor,
  parseTimecode,
  type ColorAdjustments,
  type PendingVideo,
} from "../types/giflow";
import { applyColorToImageData, buildSvgColorMatrix } from "../lib/colorAdjust";

interface VideoPreviewProps {
  video: PendingVideo | null;
  inPointSeconds: number;
  outPointSeconds: number;
  fps: number;
  color: ColorAdjustments;
  onInPointChange: (v: number) => void;
  onOutPointChange: (v: number) => void;
  onPickFiles: () => void;
}

export default function VideoPreview({
  video,
  inPointSeconds,
  outPointSeconds,
  fps,
  color,
  onInPointChange,
  onOutPointChange,
  onPickFiles,
}: VideoPreviewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [inInput, setInInput] = useState(formatTimecode(inPointSeconds));
  const [outInput, setOutInput] = useState(formatTimecode(outPointSeconds));
  const [dragging, setDragging] = useState<"in" | "out" | null>(null);
  const [compareOriginal, setCompareOriginal] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const hasColorAdjust = !isDefaultColor(color);
  const useHslCanvas = hasHslAdjust(color);
  const matrixValues = buildSvgColorMatrix(color);

  const duration = video?.durationSeconds ?? 0;
  const stepSec = 1 / Math.max(1, fps);

  useEffect(() => {
    setInInput(formatTimecode(inPointSeconds));
  }, [inPointSeconds]);

  useEffect(() => {
    setOutInput(formatTimecode(outPointSeconds));
  }, [outPointSeconds]);

  useEffect(() => {
    setPlaying(false);
    setCurrentTime(0);
    setCanvasReady(false);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
    }
  }, [video?.id]);

  // Real-time canvas preview when any 8-color HSL band is adjusted
  useEffect(() => {
    if (!video || !useHslCanvas || compareOriginal) {
      if (!useHslCanvas || compareOriginal) setCanvasReady(false);
      return;
    }
    let rafId = 0;
    let cancelled = false;
    let hasRendered = false;

    const renderFrame = () => {
      const v = videoRef.current;
      const c = canvasRef.current;
      if (!v || !c || v.readyState < 2 || v.videoWidth === 0) return false;
      const maxW = 640;
      const scale = Math.min(1, maxW / v.videoWidth);
      const w = Math.max(1, Math.round(v.videoWidth * scale));
      const h = Math.max(1, Math.round(v.videoHeight * scale));
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return false;
      ctx.drawImage(v, 0, 0, w, h);
      const img = ctx.getImageData(0, 0, w, h);
      applyColorToImageData(img.data, color);
      ctx.putImageData(img, 0, 0);
      setCanvasReady(true);
      return true;
    };

    const tick = () => {
      if (cancelled) return;
      hasRendered = renderFrame() || hasRendered;
      if (playing || !hasRendered) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const v = videoRef.current;
    tick();
    const onSeekOrData = () => renderFrame();
    v?.addEventListener("seeked", onSeekOrData);
    v?.addEventListener("loadeddata", onSeekOrData);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      v?.removeEventListener("seeked", onSeekOrData);
      v?.removeEventListener("loadeddata", onSeekOrData);
    };
  }, [video, useHslCanvas, compareOriginal, color, playing]);

  // Dragging timeline in/out handles
  useEffect(() => {
    if (!dragging || duration <= 0) return;
    const handleMove = (e: PointerEvent) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const t = Number((ratio * duration).toFixed(2));
      if (dragging === "in") {
        onInPointChange(Math.min(t, Math.max(0, outPointSeconds - 0.05)));
      } else {
        onOutPointChange(Math.max(t, Math.min(duration, inPointSeconds + 0.05)));
      }
    };
    const handleUp = () => setDragging(null);
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [dragging, duration, inPointSeconds, outPointSeconds, onInPointChange, onOutPointChange]);

  // Keyboard shortcuts I / O / Space
  useEffect(() => {
    if (!video) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const v = videoRef.current;
      if (!v) return;
      if (e.key.toLowerCase() === "i") {
        e.preventDefault();
        onInPointChange(Math.min(v.currentTime, Math.max(0, outPointSeconds - 0.05)));
      } else if (e.key.toLowerCase() === "o") {
        e.preventDefault();
        onOutPointChange(Math.max(v.currentTime, Math.min(duration, inPointSeconds + 0.05)));
      } else if (e.code === "Space") {
        e.preventDefault();
        if (v.paused) {
          void v.play();
          setPlaying(true);
        } else {
          v.pause();
          setPlaying(false);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [video, duration, inPointSeconds, outPointSeconds, onInPointChange, onOutPointChange]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !video) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const seekTo = (t: number) => {
    const clamped = Math.max(0, Math.min(duration, t));
    setCurrentTime(clamped);
    if (videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
  };

  const inPct = duration > 0 ? Math.max(0, Math.min(100, (inPointSeconds / duration) * 100)) : 0;
  const outPct = duration > 0 ? Math.max(inPct, Math.min(100, (outPointSeconds / duration) * 100)) : 100;
  const curPct = duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Hidden SVG filter for real-time exact color preview */}
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
        <defs>
          <filter id="giflow-color-filter" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values={matrixValues} />
          </filter>
        </defs>
      </svg>

      {/* Video stage */}
      <div className="relative flex aspect-[16/9] max-h-[340px] w-full items-center justify-center overflow-hidden rounded-sm bg-black">
        {video ? (
          <>
            <video
              ref={videoRef}
              src={video.objectUrl}
              muted={muted}
              playsInline
              onClick={togglePlay}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              onEnded={() => setPlaying(false)}
              className="h-full w-full cursor-pointer object-contain"
              style={{
                filter:
                  hasColorAdjust && !useHslCanvas && !compareOriginal
                    ? "url(#giflow-color-filter)"
                    : undefined,
                opacity: useHslCanvas && canvasReady && !compareOriginal ? 0 : 1,
              }}
            />
            {useHslCanvas && !compareOriginal && (
              <canvas
                ref={canvasRef}
                onClick={togglePlay}
                className="absolute inset-0 h-full w-full cursor-pointer object-contain"
                style={{ opacity: canvasReady ? 1 : 0 }}
              />
            )}
            {hasColorAdjust && (
              <button
                type="button"
                onPointerDown={() => setCompareOriginal(true)}
                onPointerUp={() => setCompareOriginal(false)}
                onPointerLeave={() => setCompareOriginal(false)}
                onPointerCancel={() => setCompareOriginal(false)}
                className="absolute right-2.5 top-2.5 cursor-pointer select-none rounded bg-black/60 px-2 py-1 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-black/80"
              >
                {compareOriginal ? "当前：原图" : "按住对比原图"}
              </button>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 via-black/25 to-transparent px-3 pb-2.5 pt-8">
              <div className="pointer-events-auto flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? "暂停" : "播放"}
                  className="cursor-pointer text-white/95 transition hover:text-white"
                >
                  {playing ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? "取消静音" : "静音"}
                  className="cursor-pointer text-white/90 transition hover:text-white"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>
              <span className="font-mono text-xs font-medium text-white/95 tabular-nums">
                {formatTimecode(currentTime)}
              </span>
            </div>
          </>
        ) : (
          <button
            type="button"
            onClick={onPickFiles}
            className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-2 text-neutral-300 transition hover:bg-neutral-900/70"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10">
              <Upload className="h-5 w-5 text-[#00a1d6]" />
            </div>
            <span className="text-sm font-medium text-white">点击或拖拽视频到此处</span>
            <span className="text-xs text-neutral-400">支持 MP4 / WebM / MOV 本地直接转 GIF，无需上传服务器</span>
          </button>
        )}
      </div>

      {/* Timeline bar */}
      <div className="overflow-x-auto py-1">
        <div
          ref={trackRef}
          onClick={(e) => {
            if (!video || duration <= 0) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
            seekTo(ratio * duration);
          }}
          className="relative h-3.5 cursor-pointer rounded-sm"
          style={{
            backgroundColor: "var(--split-color)",
            width: `${Math.max(100, zoom * 100)}%`,
          }}
        >
          {/* Active range */}
          <div
            className="absolute inset-y-0 rounded-sm"
            style={{
              left: `${inPct}%`,
              width: `${Math.max(0, outPct - inPct)}%`,
              backgroundColor: "var(--primary-color)",
            }}
          />
          {/* Playhead */}
          {video && (
            <div
              className="pointer-events-none absolute -top-0.5 bottom-[-2px] w-[2px] bg-white shadow"
              style={{ left: `${curPct}%` }}
            />
          )}
          {/* In handle */}
          <button
            type="button"
            aria-label="入点滑块"
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragging("in");
            }}
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full border-2 border-[#00a1d6] bg-white shadow-sm"
            style={{ left: `${inPct}%` }}
          />
          {/* Out handle */}
          <button
            type="button"
            aria-label="出点滑块"
            onPointerDown={(e) => {
              e.stopPropagation();
              setDragging("out");
            }}
            className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize rounded-full border-2 border-[#00a1d6] bg-white shadow-sm"
            style={{ left: `${outPct}%` }}
          />
        </div>
      </div>

      {/* Trim buttons row matching screenshot */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <button
          type="button"
          onClick={() => onInPointChange(Math.max(0, inPointSeconds - stepSec))}
          aria-label="入点提前一帧"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <input
          type="text"
          value={inInput}
          aria-label="入点时间码"
          onChange={(e) => setInInput(e.target.value)}
          onBlur={() => {
            const parsed = parseTimecode(inInput);
            if (parsed != null) {
              const clamped = Math.max(0, Math.min(outPointSeconds - 0.05, parsed));
              onInPointChange(clamped);
              seekTo(clamped);
            } else {
              setInInput(formatTimecode(inPointSeconds));
            }
          }}
          className="h-8 w-[84px] rounded-md border px-2 text-center font-mono text-xs tabular-nums outline-none focus:border-[#00a1d6]"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        />
        <button
          type="button"
          onClick={() => onInPointChange(Math.min(outPointSeconds - 0.05, inPointSeconds + stepSec))}
          aria-label="入点向后一帧"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          disabled={!video}
          onClick={() => onInPointChange(Math.min(currentTime, Math.max(0, outPointSeconds - 0.05)))}
          className="h-8 cursor-pointer rounded-md border px-2.5 font-medium transition hover:brightness-95 disabled:opacity-50"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          设为入点(I)
        </button>
        <button
          type="button"
          disabled={!video}
          onClick={() => onOutPointChange(Math.max(currentTime, Math.min(duration, inPointSeconds + 0.05)))}
          className="h-8 cursor-pointer rounded-md border px-2.5 font-medium transition hover:brightness-95 disabled:opacity-50"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          设为出点(O)
        </button>

        <button
          type="button"
          onClick={() => onOutPointChange(Math.max(inPointSeconds + 0.05, outPointSeconds - stepSec))}
          aria-label="出点提前一帧"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <input
          type="text"
          value={outInput}
          aria-label="出点时间码"
          onChange={(e) => setOutInput(e.target.value)}
          onBlur={() => {
            const parsed = parseTimecode(outInput);
            if (parsed != null) {
              const clamped = Math.max(inPointSeconds + 0.05, Math.min(duration || parsed, parsed));
              onOutPointChange(clamped);
            } else {
              setOutInput(formatTimecode(outPointSeconds));
            }
          }}
          className="h-8 w-[84px] rounded-md border px-2 text-center font-mono text-xs tabular-nums outline-none focus:border-[#00a1d6]"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        />
        <button
          type="button"
          onClick={() => onOutPointChange(Math.min(duration || outPointSeconds + stepSec, outPointSeconds + stepSec))}
          aria-label="出点向后一帧"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(4, Number((z + 0.5).toFixed(1))))}
          aria-label="放大时间轴"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
          aria-label="缩小时间轴"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            setZoom(1);
            onInPointChange(0);
            if (duration > 0) onOutPointChange(duration);
          }}
          aria-label="重置入出点与缩放"
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:brightness-95"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)", color: "var(--content-color)" }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
