import { GIFEncoder, applyPalette, quantize } from "gifenc";
import { applyColorToImageData } from "./colorAdjust";
import type { ColorAdjustments } from "../types/giflow";

export interface VideoMetadata {
  durationSeconds: number;
  sourceWidth: number;
  sourceHeight: number;
  thumbnailUrl: string | null;
}

export async function extractVideoMetadata(objectUrl: string): Promise<VideoMetadata> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    let settled = false;
    const finish = (meta: VideoMetadata) => {
      if (settled) return;
      settled = true;
      video.removeAttribute("src");
      video.load();
      resolve(meta);
    };

    const timer = window.setTimeout(() => {
      finish({
        durationSeconds: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10,
        sourceWidth: video.videoWidth || 640,
        sourceHeight: video.videoHeight || 360,
        thumbnailUrl: null,
      });
    }, 6000);

    video.onloadedmetadata = () => {
      const targetTime = video.duration > 0.2 ? Math.min(0.2, video.duration / 4) : 0;
      const captureThumb = () => {
        window.clearTimeout(timer);
        let thumbnailUrl: string | null = null;
        try {
          if (video.videoWidth > 0 && video.videoHeight > 0) {
            const canvas = document.createElement("canvas");
            const scale = Math.min(1, 160 / Math.max(video.videoWidth, video.videoHeight));
            canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
            canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              thumbnailUrl = canvas.toDataURL("image/jpeg", 0.72);
            }
          }
        } catch {
          thumbnailUrl = null;
        }
        finish({
          durationSeconds: Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1,
          sourceWidth: video.videoWidth || 640,
          sourceHeight: video.videoHeight || 360,
          thumbnailUrl,
        });
      };

      if (targetTime === 0) {
        captureThumb();
      } else {
        video.onseeked = captureThumb;
        try {
          video.currentTime = targetTime;
        } catch {
          captureThumb();
        }
      }
    };

    video.onerror = () => {
      window.clearTimeout(timer);
      finish({
        durationSeconds: 10,
        sourceWidth: 640,
        sourceHeight: 360,
        thumbnailUrl: null,
      });
    };
  });
}

function seekVideo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(video.duration || time, time));
    if (Math.abs(video.currentTime - clamped) < 0.005) {
      resolve();
      return;
    }
    const onSeeked = () => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    };
    video.addEventListener("seeked", onSeeked, { once: true });
    video.currentTime = clamped;
  });
}

function waitForVideoFrame(video: HTMLVideoElement): Promise<void> {
  if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      video.removeEventListener("loadeddata", onLoaded);
      video.removeEventListener("error", onError);
    };
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("无法读取视频画面，请确认浏览器支持该编码格式"));
    };

    video.addEventListener("loadeddata", onLoaded);
    video.addEventListener("error", onError);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      onLoaded();
    }
  });
}

function qualityToMaxColors(quality: number): number {
  const q = Math.max(0, Math.min(100, quality));
  if (q <= 20) return 32;
  if (q <= 40) return 64;
  if (q <= 60) return 128;
  if (q <= 80) return 192;
  return 256;
}

export interface EncodeGifOptions {
  objectUrl: string;
  width: number;
  height: number;
  fps: number;
  quality: number;
  loop: boolean;
  inPointSeconds: number;
  outPointSeconds: number;
  color?: ColorAdjustments;
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

export async function encodeVideoToGif(opts: EncodeGifOptions): Promise<Blob> {
  const video = document.createElement("video");
  video.preload = "auto";
  video.muted = true;
  video.playsInline = true;
  video.src = opts.objectUrl;

  await new Promise<void>((resolve, reject) => {
    if (video.readyState >= 1) {
      resolve();
      return;
    }
    const onLoaded = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("无法读取视频画面，请确认浏览器支持该编码格式"));
    };
    const cleanup = () => {
      video.removeEventListener("loadedmetadata", onLoaded);
      video.removeEventListener("error", onError);
    };
    video.addEventListener("loadedmetadata", onLoaded);
    video.addEventListener("error", onError);
  });
  await waitForVideoFrame(video);

  const safeDuration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
  const start = Math.max(0, Math.min(safeDuration, opts.inPointSeconds));
  const end = Math.max(start + 0.05, Math.min(safeDuration, opts.outPointSeconds));
  const clipDuration = Math.max(0.05, end - start);
  const fps = Math.max(1, Math.min(30, opts.fps));
  const frameCount = Math.max(1, Math.min(300, Math.round(clipDuration * fps)));
  const delayMs = Math.max(20, Math.round(1000 / fps));
  const maxColors = qualityToMaxColors(opts.quality);
  const format = opts.quality >= 60 ? "rgb565" : "rgb444";

  const canvas = document.createElement("canvas");
  canvas.width = opts.width;
  canvas.height = opts.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    throw new Error("无法创建绘图上下文");
  }

  const gif = GIFEncoder();

  // Compute cover/contain crop centered on canvas (fill cleanly if square 240x240 etc.)
  const srcW = video.videoWidth || opts.width;
  const srcH = video.videoHeight || opts.height;
  const scale = Math.min(opts.width / srcW, opts.height / srcH);
  const drawW = Math.round(srcW * scale);
  const drawH = Math.round(srcH * scale);
  const offsetX = Math.round((opts.width - drawW) / 2);
  const offsetY = Math.round((opts.height - drawH) / 2);

  try {
    for (let i = 0; i < frameCount; i++) {
      if (opts.signal?.aborted) {
        throw new Error("任务已取消");
      }
      const t = frameCount === 1 ? start : start + (clipDuration * i) / (frameCount - 1);
      await seekVideo(video, t);
      await waitForVideoFrame(video);

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, opts.width, opts.height);
      ctx.drawImage(video, offsetX, offsetY, drawW, drawH);

      const { data } = ctx.getImageData(0, 0, opts.width, opts.height);
      if (opts.color) {
        applyColorToImageData(data, opts.color);
      }
      const palette = quantize(data, maxColors, { format });
      const index = applyPalette(data, palette, format);

      gif.writeFrame(index, opts.width, opts.height, {
        palette,
        delay: delayMs,
        repeat: opts.loop ? 0 : -1,
        dispose: 2,
      });

      opts.onProgress?.(Math.min(99, Math.round(((i + 1) / frameCount) * 100)));
      // Yield to keep UI responsive
      if (i % 2 === 0) {
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }

    gif.finish();
    const bytes = gif.bytes();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    opts.onProgress?.(100);
    return new Blob([copy], { type: "image/gif" });
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}

export function triggerDownload(url: string, filename: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
