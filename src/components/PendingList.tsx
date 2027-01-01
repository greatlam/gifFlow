import { List, Plus, X, AlertTriangle, Film } from "lucide-react";
import { formatFileSize, formatTimecode, type PendingVideo } from "../types/giflow";

interface PendingListProps {
  videos: PendingVideo[];
  selectedVideoId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  onClear: () => void;
  onAddClick: () => void;
}

export default function PendingList({
  videos,
  selectedVideoId,
  onSelect,
  onRemove,
  onClear,
  onAddClick,
}: PendingListProps) {
  return (
    <aside
      className="flex h-full w-[300px] shrink-0 flex-col border-l p-4"
      style={{
        borderColor: "var(--split-color)",
        backgroundColor: "var(--bg-color)",
      }}
    >
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: "var(--content-color)" }}>
          <List className="h-4 w-4" />
          <span>待转换列表</span>
          {videos.length > 0 && (
            <span className="text-xs font-normal" style={{ color: "var(--desc-color)" }}>
              ({videos.length})
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onAddClick}
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md bg-[#00a1d6] px-3 text-xs font-medium text-white transition hover:bg-[#0091c2]"
        >
          <Plus className="h-3.5 w-3.5" />
          添加视频
        </button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
        {videos.length === 0 ? (
          <div
            className="flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center"
            style={{ borderColor: "var(--split-color)", color: "var(--desc-color)" }}
          >
            <Film className="h-7 w-7 opacity-40" />
            <p className="text-xs">暂无待转换视频</p>
            <p className="text-[11px] opacity-80">可一次添加多个视频批量应用尺寸</p>
          </div>
        ) : (
          videos.map((v) => {
            const active = v.id === selectedVideoId;
            return (
              <div
                key={v.id}
                onClick={() => onSelect(v.id)}
                className="group relative flex cursor-pointer items-center gap-2.5 rounded-lg border p-2 transition"
                style={{
                  borderColor: active ? "var(--primary-color)" : "var(--split-color)",
                  backgroundColor: active ? "var(--primary-soft)" : "var(--card-color)",
                }}
              >
                <div className="h-11 w-16 shrink-0 overflow-hidden rounded bg-black/90">
                  {v.thumbnailUrl ? (
                    <img
                      src={v.thumbnailUrl}
                      alt={v.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-white/40">
                      <Film className="h-4 w-4" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div
                    className="truncate text-sm font-medium"
                    style={{ color: "var(--content-color)" }}
                    title={v.displayName}
                  >
                    {v.displayName}
                  </div>
                  <div
                    className="mt-0.5 flex items-center gap-1.5 text-[11px] tabular-nums"
                    style={{ color: "var(--desc-color)" }}
                  >
                    <span>{formatFileSize(v.fileSize)}</span>
                    <span>·</span>
                    <span>{formatTimecode(v.durationSeconds)}</span>
                  </div>
                  {v.warningOutOfRange && (
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-amber-500">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      <span className="truncate">出点超出时长，转换时自动截断</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(v.id);
                  }}
                  aria-label="移除视频"
                  className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md opacity-0 transition hover:bg-black/10 group-hover:opacity-100"
                  style={{ color: "var(--desc-color)" }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })
        )}
      </div>

      <button
        type="button"
        disabled={videos.length === 0}
        onClick={onClear}
        className="mt-3 h-9 w-full shrink-0 cursor-pointer rounded-md border text-sm font-medium transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-45"
        style={{
          borderColor: "var(--split-color)",
          backgroundColor: "var(--card-color)",
          color: "var(--content-color)",
        }}
      >
        清空全部
      </button>
    </aside>
  );
}
