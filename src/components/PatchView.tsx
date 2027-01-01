import { useState } from "react";
import { Check, Copy, Download, FileCode2, ExternalLink } from "lucide-react";
import {
  GIFLOW_COLOR_PATCH,
  GIFLOW_COLOR_PATCH_FILES,
  GIFLOW_FULL_PATCH,
  GIFLOW_PATCH_FILES,
} from "../data/giflowPatch";

type PatchKey = "color" | "defaults";

export default function PatchView() {
  const [activePatch, setActivePatch] = useState<PatchKey>("color");
  const files = activePatch === "color" ? GIFLOW_COLOR_PATCH_FILES : GIFLOW_PATCH_FILES;
  const fullPatch = activePatch === "color" ? GIFLOW_COLOR_PATCH : GIFLOW_FULL_PATCH;
  const patchFilename =
    activePatch === "color"
      ? "giflow-color-adjust.patch"
      : "giflow-custom-defaults.patch";

  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? "");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedFile = files.find((f) => f.path === selectedPath) ?? files[0];

  const handleSwitchPatch = (key: PatchKey) => {
    setActivePatch(key);
    const nextFiles = key === "color" ? GIFLOW_COLOR_PATCH_FILES : GIFLOW_PATCH_FILES;
    setSelectedPath(nextFiles[0]?.path ?? "");
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      /* ignore clipboard error */
    }
  };

  const handleDownloadPatch = () => {
    const blob = new Blob([fullPatch], { type: "text/x-diff;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = patchFilename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col p-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold" style={{ color: "var(--content-color)" }}>
            <span>greatlam/giflow 桌面版补丁</span>
            <a
              href="https://github.com/greatlam/giflow"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-normal text-[#00a1d6] hover:underline"
            >
              仓库地址 <ExternalLink className="h-3 w-3" />
            </a>
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--desc-color)" }}>
            {activePatch === "color" ? (
              <>
                直接基于你已推送的仓库最新提交生成（含 对比度 / 饱和度 / 黑场 / 8色 HSL 分色：红橙黄绿青蓝紫洋红 + 实时预览 + FFmpeg selectivecolor 后端滤镜 + 配置保存），共 {files.length} 个文件。在 <code className="rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ backgroundColor: "var(--input-bg)", color: "var(--content-color)" }}>D:\Documents\giflow</code> 执行{" "}
                <code className="rounded px-1.5 py-0.5 font-mono text-[11px]" style={{ backgroundColor: "var(--input-bg)", color: "var(--content-color)" }}>
                  git apply {patchFilename}
                </code>{" "}
                后推送到 GitHub 即可自动打包新 <code className="font-mono">giflow.exe</code>。
              </>
            ) : (
              <>
                基础默认参数补丁（你本地已应用）：240×240 / 40% / 尺寸到全部视频 / 配置保存，共 {files.length} 个文件。
              </>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy(fullPatch, "all")}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition hover:border-[#00a1d6] hover:text-[#00a1d6]"
            style={{ borderColor: "var(--split-color)", color: "var(--content-color)" }}
          >
            {copiedId === "all" ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedId === "all" ? "已复制全部" : "复制全部补丁"}
          </button>
          <button
            type="button"
            onClick={handleDownloadPatch}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-[#00a1d6] px-3 text-xs font-medium text-white transition hover:bg-[#0091c2]"
          >
            <Download className="h-3.5 w-3.5" />
            下载 {patchFilename}
          </button>
        </div>
      </div>

      {/* Patch switcher tabs */}
      <div className="mb-3 flex shrink-0 items-center gap-2">
        <button
          type="button"
          onClick={() => handleSwitchPatch("color")}
          className="h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition"
          style={{
            borderColor: activePatch === "color" ? "var(--primary-color)" : "var(--split-color)",
            backgroundColor: activePatch === "color" ? "var(--primary-soft)" : "var(--card-color)",
            color: activePatch === "color" ? "var(--primary-color)" : "var(--content-color)",
          }}
        >
          增量补丁：色彩调整（含 FFmpeg 导出）
        </button>
        <button
          type="button"
          onClick={() => handleSwitchPatch("defaults")}
          className="h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition"
          style={{
            borderColor: activePatch === "defaults" ? "var(--primary-color)" : "var(--split-color)",
            backgroundColor: activePatch === "defaults" ? "var(--primary-soft)" : "var(--card-color)",
            color: activePatch === "defaults" ? "var(--primary-color)" : "var(--content-color)",
          }}
        >
          基础补丁：默认参数与配置保存（已应用）
        </button>
      </div>

      <div
        className="flex min-h-0 flex-1 overflow-hidden rounded-lg border"
        style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)" }}
      >
        {/* File list */}
        <div
          className="w-[270px] shrink-0 overflow-y-auto border-r p-2"
          style={{ borderColor: "var(--split-color)", backgroundColor: "var(--sidebar-color)" }}
        >
          {files.map((file) => {
            const active = file.path === selectedFile?.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setSelectedPath(file.path)}
                className="mb-1 flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition"
                style={{
                  backgroundColor: active ? "var(--primary-soft)" : "transparent",
                  color: active ? "var(--primary-color)" : "var(--content-color)",
                }}
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  <span className="truncate font-mono">{file.path}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px]">
                  <span className="text-emerald-600">+{file.additions}</span>{" "}
                  <span className="text-red-500">-{file.deletions}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Diff viewer */}
        <div className="flex min-w-0 flex-1 flex-col">
          {selectedFile && (
            <>
              <div
                className="flex shrink-0 items-center justify-between border-b px-3 py-2 text-xs"
                style={{ borderColor: "var(--split-color)" }}
              >
                <span className="font-mono font-medium" style={{ color: "var(--content-color)" }}>
                  {selectedFile.path}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy(selectedFile.diff, selectedFile.path)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 transition hover:text-[#00a1d6]"
                  style={{ color: "var(--desc-color)" }}
                >
                  {copiedId === selectedFile.path ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copiedId === selectedFile.path ? "已复制" : "复制此文件"}
                </button>
              </div>
              <pre className="min-h-0 flex-1 overflow-auto p-3 font-mono text-[11.5px] leading-5">
                {selectedFile.diff.split("\n").map((line, idx) => {
                  let bg = "transparent";
                  let color = "var(--content-color)";
                  if (line.startsWith("+") && !line.startsWith("+++")) {
                    bg = "rgba(16, 185, 129, 0.14)";
                    color = "#059669";
                  } else if (line.startsWith("-") && !line.startsWith("---")) {
                    bg = "rgba(239, 68, 68, 0.14)";
                    color = "#dc2626";
                  } else if (line.startsWith("@@")) {
                    bg = "rgba(0, 161, 214, 0.12)";
                    color = "#00a1d6";
                  } else if (
                    line.startsWith("diff --git") ||
                    line.startsWith("index ") ||
                    line.startsWith("---") ||
                    line.startsWith("+++")
                  ) {
                    color = "var(--desc-color)";
                  }
                  return (
                    <div
                      key={idx}
                      className="whitespace-pre px-2"
                      style={{ backgroundColor: bg, color }}
                    >
                      {line || " "}
                    </div>
                  );
                })}
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
