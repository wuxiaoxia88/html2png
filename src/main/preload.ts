import { contextBridge, ipcRenderer } from 'electron';
import type { ExportOptions, PreviewOptions } from '../../types/options';

const electronAPI = {
  // 预览相关
  previewLoad: (options: PreviewOptions) => 
    ipcRenderer.invoke('preview:load', options),
  
  previewQueryNodes: (heuristics: any) => 
    ipcRenderer.invoke('preview:queryNodeList', heuristics),

  // 导出相关  
  exportRun: (options: ExportOptions) =>
    ipcRenderer.invoke('export:run', options),

  // 文件操作
  selectHtmlFile: () =>
    ipcRenderer.invoke('file:selectHtml'),
  
  selectOutputDir: () =>
    ipcRenderer.invoke('file:selectOutputDir'),

  selectSaveFile: (options: { defaultPath: string; filters: Array<{ name: string; extensions: string[] }> }) =>
    ipcRenderer.invoke('file:selectSave', options),

  // 窗口控制
  minimizeWindow: () =>
    ipcRenderer.invoke('window:minimize'),
    
  closeWindow: () =>
    ipcRenderer.invoke('window:close'),
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);

export type ElectronAPI = typeof electronAPI;