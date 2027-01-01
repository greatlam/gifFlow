import { Download, Trash2, CheckCircle2, AlertCircle, Loader2, Film } from "lucide-react";
import { formatFileSize, type ConversionTask } from "../types/giflow";
import { triggerDownload } from "../lib/gifEncoder";

interface QueueViewProps {
  tasks: ConversionTask[];
  onRemove: (id: string) => void;
  onClearCompleted: () => void;
}

export default function QueueView({ tasks, onRemove, onClearCompleted }: QueueViewProps) {
  const hasDone = tasks.some((t) => t.status === "completed" || t.status === "failed" || t.status === "cancelled");

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col p-6">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold" style={{ color: "var(--content-color)" }}>
            任务队列
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: "var(--desc-color)" }}>
            转换完成后可直接预览并下载 GIF 文件
          </p>
        </div>
        {hasDone && (
          <button
            type="button"
            onClick={onClearCompleted}
            className="h-8 cursor-pointer rounded-md border px-3 text-xs font-medium transition hover:brightness-95"
            style={{ borderColor: "var(--split-color)", color: "var(--content-color)" }}
          >
            清理已完成
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div
          className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed"
          style={{ borderColor: "var(--split-color)", color: "var(--desc-color)" }}
        >
          <Film className="h-8 w-8 opacity-40" />
          <p className="text-sm">暂无转换任务</p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
          {tasks.map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-4 rounded-lg border p-3"
              style={{ borderColor: "var(--split-color)", backgroundColor: "var(--card-color)" }}
            >
              <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded bg-black/90">
                {task.outputUrl ? (
                  <img
                    src={task.outputUrl}
                    alt={task.outputName}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-[#00a1d6]" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-medium" style={{ color: "var(--content-color)" }}>
                    {task.outputName}
                  </span>
                  {task.status === "completed" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      完成
                    </span>
                  )}
                  {task.status === "failed" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-500">
                      <AlertCircle className="h-3.5 w-3.5" />
                      失败
                    </span>
                  )}
                  {task.status === "processing" && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#00a1d6]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      编码中 {task.progress}%
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs tabular-nums" style={{ color: "var(--desc-color)" }}>
                  <span>
                    {task.width}×{task.height}
                  </span>
                  <span>·</span>
                  <span>{task.fps} fps</span>
                  <span>·</span>
                  <span>质量 {task.quality}%</span>
                  <span>·</span>
                  <span>{task.loop ? "循环" : "单次"}</span>
                  {task.outputBytes > 0 && (
                    <>
                      <span>·</span>
                      <span>{formatFileSize(task.outputBytes)}</span>
                    </>
                  )}
                </div>

                {task.status === "processing" && (
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--split-color)" }}>
                    <div
                      className="h-full bg-[#00a1d6] transition-all duration-150"
                      style={{ width: `${task.progress}%` }}
                    />
                  </div>
                )}

                {task.error && (
                  <p className="mt-1 text-xs text-red-500">{task.error}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-2">
                {task.outputUrl && (
                  <button
                    type="button"
                    onClick={() => triggerDownload(task.outputUrl!, task.outputName)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-[#00a1d6] px-3 text-xs font-medium text-white transition hover:bg-[#0091c2]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    下载
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(task.id)}
                  aria-label="删除任务"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border transition hover:text-red-500"
                  style={{ borderColor: "var(--split-color)", color: "var(--desc-color)" }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
