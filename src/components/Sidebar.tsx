import { Film, ListTodo, GitPullRequest, Settings, Moon, Sun } from "lucide-react";
import type { PageId, ThemeMode } from "../types/giflow";

interface SidebarProps {
  activePage: PageId;
  onPageChange: (page: PageId) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  queueCount: number;
}

export default function Sidebar({
  activePage,
  onPageChange,
  theme,
  onToggleTheme,
  queueCount,
}: SidebarProps) {
  const navItems: { id: PageId; label: string; icon: typeof Film; badge?: number }[] = [
    { id: "convert", label: "转换", icon: Film },
    { id: "queue", label: "任务队列", icon: ListTodo, badge: queueCount > 0 ? queueCount : undefined },
    { id: "patch", label: "源码补丁", icon: GitPullRequest },
    { id: "settings", label: "设置", icon: Settings },
  ];

  return (
    <aside
      className="flex h-full w-[56px] shrink-0 flex-col items-center justify-between border-r py-3"
      style={{
        backgroundColor: "var(--sidebar-color)",
        borderColor: "var(--split-color)",
      }}
    >
      <nav className="flex flex-col items-center gap-2.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onPageChange(item.id)}
              title={item.label}
              aria-label={item.label}
              className="relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl transition-colors"
              style={{
                backgroundColor: active ? "var(--primary-soft)" : "var(--button-color)",
                color: active ? "var(--primary-color)" : "var(--desc-color)",
              }}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={2} />
              {item.badge != null && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#00a1d6] px-1 text-[10px] font-semibold leading-none text-white">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onToggleTheme}
        title={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
        aria-label={theme === "dark" ? "切换到浅色主题" : "切换到深色主题"}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors"
        style={{
          backgroundColor: "var(--button-color)",
          color: "var(--desc-color)",
        }}
      >
        {theme === "dark" ? <Sun className="h-[17px] w-[17px]" /> : <Moon className="h-[17px] w-[17px]" />}
      </button>
    </aside>
  );
}
