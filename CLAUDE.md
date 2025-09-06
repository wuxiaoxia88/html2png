# CLAUDE.md

此文件为Claude Code (claude.ai/code) 在此仓库中工作时提供指导。

## 项目概述

html2png 是一个将HTML知识卡片转换为PNG/JPEG图片的桌面应用程序。主要用于将AI生成的HTML卡片批量转换为图像用于社媒分发。

## 技术架构（根据PRD规划）

- **前端框架**: Electron + React + Vite + TypeScript  
- **截图引擎**: Playwright (Chromium)
- **预览渲染**: Electron webview/BrowserView

## 核心功能需求

1. **输入方式**: 
   - 选择本地HTML文件
   - 粘贴HTML源码

2. **预览功能**:
   - 所见即所得预览
   - 缩放控制 (25%-200%)
   - 视口预设 (1080×1920, 1600×900, 自定义)
   - 背景切换 (棋盘格/白/黑)
   - 网络开关 (在线/离线模式)

3. **裁切策略**:
   - Full Page: 全页面截图
   - CSS Selector: 指定选择器
   - Auto Detect: 自动检测最大卡片区域

4. **导出设置**:
   - 格式: PNG/JPEG
   - 分辨率: 自定义宽高 + DPR (1/1.5/2/3)
   - 背景: 透明(PNG)/不透明
   - 质量: JPEG质量控制 (0-100)

## 目录结构（规划）

```
app/
  ├─ main/              # Electron 主进程
  ├─ renderer/          # React GUI
  └─ engine/            # Playwright 截图引擎
types/                  # TypeScript 类型定义
assets/                 # 静态资源
```

## 关键类型接口

```ts
export type CropMode = 'full' | 'selector' | 'auto';

export interface ExportOptions {
  htmlPath?: string;
  htmlString?: string;
  width: number;
  height: number;
  dpr: number;
  format: 'png' | 'jpeg';
  quality?: number;
  background?: string | 'transparent';
  cropMode: CropMode;
  selector?: string;
  idleDelayMs: number;
  networkPolicy: 'online' | 'offline';
  timeoutMs: number;
  outPath: string;
}
```

## 测试用例重点

- 外链字体 (Google Fonts, Font Awesome) 渲染
- Tailwind CDN 样式支持  
- 透明背景PNG导出
- 选择器精确裁切
- 像素级预览与导出对齐 (误差<1px)

## 示例HTML特征

项目中的示例HTML文件使用了：
- Tailwind CSS (via CDN)
- Google Fonts (Noto Serif SC, Poppins)
- Font Awesome 图标
- 玻璃拟态效果 (backdrop-filter)
- 固定宽高比布局 (aspect-ratio: 2.35/1)
- 默认选择器: `.info-card-wrapper`

## 性能要求

- 单页渲染+导出 < 2秒 (普通办公设备)
- Chromium进程池上限2个
- 支持离线模式和资源内联