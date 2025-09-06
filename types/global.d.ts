// ElectronAPI 类型定义
interface ElectronAPI {
  // 预览相关
  previewLoad: (options: any) => Promise<any>;
  previewQueryNodes: (heuristics: any) => Promise<any>;
  
  // 导出相关
  exportRun: (options: any) => Promise<any>;
  
  // 文件操作
  selectHtmlFile: () => Promise<string | null>;
  selectOutputDir: () => Promise<string | null>;
  selectSaveFile: (options: { defaultPath: string; filters: Array<{ name: string; extensions: string[] }> }) => Promise<string | null>;
  
  // 窗口控制
  minimizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}