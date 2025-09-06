import { ipcMain, dialog, BrowserWindow } from 'electron';
import { readFile } from 'fs/promises';
import path from 'path';
import os from 'os';
import type { PreviewOptions, ExportOptions } from '../../types/options';
import { getScreenshotEngine } from './engine/engine';

export function setupIpcHandlers() {
  // 文件选择
  ipcMain.handle('file:selectHtml', async () => {
    const result = await dialog.showOpenDialog({
      title: '选择HTML文件',
      filters: [
        { name: 'HTML文件', extensions: ['html', 'htm'] },
        { name: '所有文件', extensions: ['*'] }
      ],
      properties: ['openFile']
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0];
  });

  // 输出目录选择
  ipcMain.handle('file:selectOutputDir', async () => {
    const result = await dialog.showOpenDialog({
      title: '选择输出目录',
      properties: ['openDirectory']
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0];
  });

  // 保存文件选择
  ipcMain.handle('file:selectSave', async (_event, options: { 
    defaultPath: string; 
    filters: Array<{ name: string; extensions: string[] }> 
  }) => {
    const result = await dialog.showSaveDialog({
      title: '保存图片文件',
      defaultPath: options.defaultPath,
      filters: options.filters
    });

    if (result.canceled || !result.filePath) {
      return null;
    }

    return result.filePath;
  });

  // 预览加载
  ipcMain.handle('preview:load', async (_event, options: PreviewOptions) => {
    try {
      let htmlContent = '';
      let title = '预览';

      if (options.htmlPath) {
        htmlContent = await readFile(options.htmlPath, 'utf-8');
        title = options.htmlPath.split(/[/\\]/).pop() || '预览';
      } else if (options.htmlString) {
        htmlContent = options.htmlString;
        title = '粘贴内容预览';
      }

      // 这里可以进行HTML内容的预处理
      // 例如：网络策略处理、资源内联等

      return {
        success: true,
        title,
        htmlContent,
        message: '预览加载成功'
      };
    } catch (error) {
      console.error('预览加载失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '未知错误'
      };
    }
  });

  // 查询节点列表（用于Auto Detect）
  ipcMain.handle('preview:queryNodeList', async (_event, _heuristics: any) => {
    // 这里将来会实现自动检测逻辑
    return {
      success: true,
      nodes: []
    };
  });

  // 导出功能
  ipcMain.handle('export:run', async (_event, options: ExportOptions) => {
    try {
      // 检查输出路径
      if (!options.outPath) {
        return {
          success: false,
          error: '未指定输出路径'
        };
      }

      const engine = getScreenshotEngine();
      const result = await engine.captureHtml(options);
      
      if (result.success) {
        return {
          success: true,
          outputPath: result.outputPath,
          message: '导出成功'
        };
      } else {
        return {
          success: false,
          error: result.error || '导出失败'
        };
      }
    } catch (error) {
      console.error('导出失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '导出失败'
      };
    }
  });

  // 窗口控制
  ipcMain.handle('window:minimize', () => {
    const win = BrowserWindow.getFocusedWindow();
    if (win) {
      win.minimize();
    }
  });

  ipcMain.handle('window:close', () => {
    const win = BrowserWindow.getFocusedWindow();
    if (win) {
      win.close();
    }
  });
}