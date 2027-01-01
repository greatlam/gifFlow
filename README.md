# gifFlow

基于 GIFlow 界面打造的增强版视频转 GIF 工具，支持**纯浏览器本地转换**、**实时色彩调整**与**自定义启动参数记忆**，并附带适用于原版 Windows 桌面端（[`greatlam/giflow`](https://github.com/greatlam/giflow)）的完整源码补丁。
<img width="1295" height="1110" alt="界面截图首页" src="https://github.com/user-attachments/assets/ccc51104-2bcd-4e6f-aad3-4d0ec0a8f3e8" />

## 核心亮点

- **自定义启动默认值**：默认预设「自定义」、尺寸 `240×240`、帧率 `20`、质量 `40%`、循环开启，且「尺寸到全部视频」默认勾选。
- **配置保存与记忆**：支持「自动记住我的选项」开关，以及手动「保存为默认 / 恢复默认 (240×240, 40%)」，配置持久化保存在浏览器本地，下次启动自动恢复。
- **实时色彩调整（所见即所得）**：
  - 常用直出：`对比度`、`饱和度`、`黑场`（加深暗部与线条轮廓）
  - 进阶通道：展开 **HSL 分色（8色）** 可独立调节 `红`、`橙`、`黄`、`绿`、`青`、`蓝`、`紫`、`洋红` 的 `色相 / 饱和度 / 明度`
  - 快捷预设：`原色`、`表情包通透`、`鲜艳增强`、`清凉青调`、`黑白高反差`
  - 便捷交互：双击参数标签单独归零，预览画面右上角支持「按住对比原图」
- **多视频批量裁剪与导出**：支持拖拽或批量选择本地视频（MP4 / WebM / MOV 等），时间轴拖动裁剪出入点（快捷键 `I` / `O` / `Space`），纯浏览器本地编码导出 GIF，无需上传服务器。
- **浅色 / 深色主题**：左下角一键切换。

## 网页版快速运行

环境要求：Node.js 18+

```bash
npm install
npm run dev
```

打开终端显示的本地地址（默认 `http://localhost:3000`）即可使用。

构建静态生产版本：

```bash
npm run build
```

产物输出在 `dist/` 目录，可直接部署至任意静态托管平台。

## 桌面版（Windows `.exe`）补丁

本仓库 `public/` 目录下同时附带两个已基于 `greatlam/giflow` 校验通过的补丁文件（也可在应用左侧「源码补丁」页面直接预览和下载）：

1. **`public/giflow-custom-defaults.patch`**（基础补丁）
   - 启动默认 `240×240` / 质量 `40%` / 勾选「尺寸到全部视频」
   - 配置写入桌面端 `settings.json`，下次启动自动恢复
2. **`public/giflow-color-adjust.patch`**（增量补丁，需在基础补丁之上应用）
   - 为桌面端增加完整 8 色 HSL 分色调整面板（红/橙/黄/绿/青/蓝/紫/洋红）与快捷预设
   - 预览区实时滤镜 + 按住对比原图
   - Rust / FFmpeg 后端接入 `colorlevels` / `eq` / `selectivecolor`，GIF 与 WebP 导出均生效
   - 色彩参数同步保存到 `settings.json`

在桌面版仓库根目录执行：

```powershell
git pull
git apply giflow-color-adjust.patch
Remove-Item giflow-color-adjust.patch
git add src src-tauri
git commit -m "add color adjustments and ffmpeg filters"
git push
```

Windows 桌面 EXE 可在本仓库 GitHub Actions 的 **Build & Release giflow.exe** 工作流中手动触发；构建产物只包含 `giflow.exe`，不会重新上传体积较大的 FFmpeg / gifski。替换现有程序时保留原安装目录中的 `lib/ffmpeg.exe`、`lib/ffprobe.exe` 和 `lib/gifski.exe`，应用仍会从 `lib/` 读取它们。

## 快捷键

| 按键 | 功能 |
| --- | --- |
| `Space` | 播放 / 暂停预览 |
| `I` | 将当前画面设为入点 |
| `O` | 将当前画面设为出点 |
| 双击色彩参数名 | 将该项数值归零 |

## 致谢与说明

- 桌面版原项目：[`greatlam/giflow`](https://github.com/greatlam/giflow)（Tauri + React + FFmpeg + gifski）
- 网页版 GIF 编码：[`gifenc`](https://github.com/mattdesl/gifenc)
