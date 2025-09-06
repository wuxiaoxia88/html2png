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

export interface PreviewOptions {
  htmlPath?: string;
  htmlString?: string;
  networkPolicy: 'online' | 'offline';
}

export interface NodeCandidate {
  selector: string;
  bbox: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  area: number;
  aspectRatio: number;
}