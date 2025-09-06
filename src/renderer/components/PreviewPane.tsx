import { useState, useEffect, useRef } from 'react';
import { previewStore } from '../store/previewStore';

export function PreviewPane() {
  const [zoom, setZoom] = useState(100);
  const [viewportWidth, setViewportWidth] = useState(1600);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [background, setBackground] = useState<'checkerboard' | 'white' | 'black'>('checkerboard');
  const [isLoading, setIsLoading] = useState(false);
  const [htmlContent, setHtmlContent] = useState('');
  const [title, setTitle] = useState('');
  const [hasContent, setHasContent] = useState(false);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectionBox, setSelectionBox] = useState({ x: 0, y: 0, width: 0, height: 0 });
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectStart, setSelectStart] = useState({ x: 0, y: 0 });
  
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const previewPresets = [
    { name: '公众号', width: 1500, height: 636 },
    { name: '横屏海报', width: 1600, height: 900 },
    { name: '小红书', width: 1080, height: 1080 },
    { name: '竖屏', width: 900, height: 1600 },
  ];

  const zoomOptions = [10, 25, 50, 75, 100, 125, 150, 200, 300, 500];
  
  // 缩放控制函数
  const zoomIn = () => {
    const currentIndex = zoomOptions.indexOf(zoom);
    if (currentIndex < zoomOptions.length - 1) {
      setZoom(zoomOptions[currentIndex + 1]);
    }
  };
  
  const zoomOut = () => {
    const currentIndex = zoomOptions.indexOf(zoom);
    if (currentIndex > 0) {
      setZoom(zoomOptions[currentIndex - 1]);
    }
  };
  
  const resetZoom = () => {
    setZoom(100);
    setPanOffset({ x: 0, y: 0 });
  };
  
  const fitToWindow = () => {
    const container = document.querySelector('.preview-content') as HTMLElement;
    if (container && hasContent) {
      const containerWidth = container.clientWidth - 40; // 减去padding
      const containerHeight = container.clientHeight - 40;
      const scaleX = containerWidth / viewportWidth;
      const scaleY = containerHeight / viewportHeight;
      const scale = Math.min(scaleX, scaleY) * 100;
      const clampedZoom = Math.max(10, Math.min(500, Math.round(scale)));
      setZoom(clampedZoom);
      setPanOffset({ x: 0, y: 0 });
    }
  };

  // 简化的预览更新函数
  const updatePreview = (newHtmlContent: string, newTitle: string, filePath?: string) => {
    setHtmlContent(newHtmlContent);
    setTitle(newTitle);
    setHasContent(true);
    setIsLoading(true);
    
    // 更新全局store
    previewStore.setState({
      htmlContent: newHtmlContent,
      title: newTitle,
      htmlPath: filePath,
      hasContent: true
    });
    
    // 直接写入iframe
    const iframe = iframeRef.current;
    if (iframe && newHtmlContent) {
      try {
        // 使用srcdoc属性，更可靠
        iframe.srcdoc = newHtmlContent;
        console.log('HTML content loaded to iframe via srcdoc');
        setTimeout(() => setIsLoading(false), 500);
      } catch (error) {
        console.error('Failed to load content:', error);
        setIsLoading(false);
      }
    }
  };

  // 监听预览更新事件
  useEffect(() => {
    const handlePreviewUpdate = (event: CustomEvent) => {
      const { htmlContent, title, filePath } = event.detail;
      updatePreview(htmlContent, title, filePath);
    };

    // @ts-ignore
    window.addEventListener('preview-update', handlePreviewUpdate);
    
    return () => {
      // @ts-ignore
      window.removeEventListener('preview-update', handlePreviewUpdate);
    };
  }, []);

  const handlePresetSize = (width: number, height: number) => {
    setViewportWidth(width);
    setViewportHeight(height);
  };
  
  // 鼠标事件处理
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) { // 左键
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      if (selectionMode) {
        setIsSelecting(true);
        setSelectStart({ x, y });
        setSelectionBox({ x, y, width: 0, height: 0 });
      } else {
        setIsDragging(true);
        setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
      }
      e.preventDefault();
    }
  };
  
  const handleMouseMove = (e: React.MouseEvent) => {
    if (selectionMode && isSelecting) {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      setSelectionBox({
        x: Math.min(selectStart.x, x),
        y: Math.min(selectStart.y, y),
        width: Math.abs(x - selectStart.x),
        height: Math.abs(y - selectStart.y)
      });
    } else if (isDragging) {
      setPanOffset({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    }
  };
  
  const handleMouseUp = () => {
    setIsDragging(false);
    setIsSelecting(false);
  };
  
  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey) { // Ctrl+滚轮缩放
      e.preventDefault();
      const delta = e.deltaY > 0 ? -1 : 1;
      const currentIndex = zoomOptions.indexOf(zoom);
      const newIndex = Math.max(0, Math.min(zoomOptions.length - 1, currentIndex + delta));
      setZoom(zoomOptions[newIndex]);
    }
  };
  
  // 键盘快捷键
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case '=':
          case '+':
            e.preventDefault();
            zoomIn();
            break;
          case '-':
            e.preventDefault();
            zoomOut();
            break;
          case '0':
            e.preventDefault();
            resetZoom();
            break;
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [zoom]);

  const refreshPreview = () => {
    if (htmlContent) {
      updatePreview(htmlContent, title);
    }
  };

  const loadTestContent = () => {
    const testHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>测试预览</title>
  <style>
    body { 
      margin: 0;
      padding: 20px; 
      font-family: 'Segoe UI', sans-serif; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .card {
      background: white;
      padding: 30px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.15);
      text-align: center;
      max-width: 400px;
    }
    h1 { color: #333; font-size: 24px; margin-bottom: 16px; }
    p { color: #666; line-height: 1.5; margin: 8px 0; }
    .status { 
      background: #e8f5e8; 
      color: #2d5a2d; 
      padding: 8px 16px; 
      border-radius: 6px; 
      margin-top: 16px; 
      font-weight: 500; 
    }
  </style>
</head>
<body>
  <div class="card">
    <h1>🎉 预览测试</h1>
    <p>HTML2PNG预览功能正常工作！</p>
    <p>您现在可以加载HTML文件或粘贴代码。</p>
    <div class="status">✓ 系统就绪</div>
  </div>
</body>
</html>`;
    
    console.log('Loading test content directly');
    updatePreview(testHtml, '测试预览');
  };

  return (
    <div className="preview-container">
      <div className="preview-toolbar">
        <div className="preview-title">
          <h3>预览</h3>
          {isLoading && <span className="loading-indicator">加载中...</span>}
        </div>
        
        {/* 控制按钮 */}
        <div className="preview-controls">
          <div className="zoom-controls">
            <button 
              className="btn btn-secondary btn-xs"
              onClick={zoomOut}
              disabled={zoomOptions.indexOf(zoom) === 0}
              title="缩小 (Ctrl+-)"
            >
              🔍-
            </button>
            <span className="zoom-display">{zoom}%</span>
            <button 
              className="btn btn-secondary btn-xs"
              onClick={zoomIn}
              disabled={zoomOptions.indexOf(zoom) === zoomOptions.length - 1}
              title="放大 (Ctrl++)"
            >
              🔍+
            </button>
            <button 
              className="btn btn-secondary btn-xs"
              onClick={resetZoom}
              title="重置缩放 (Ctrl+0)"
            >
              1:1
            </button>
            <button 
              className="btn btn-secondary btn-xs"
              onClick={fitToWindow}
              disabled={!hasContent}
              title="适应窗口"
            >
              适应
            </button>
          </div>
          
          <div className="selection-controls">
            <button 
              className={`btn btn-xs ${selectionMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => {
                setSelectionMode(!selectionMode);
                if (selectionMode) {
                  setSelectionBox({ x: 0, y: 0, width: 0, height: 0 });
                }
              }}
              disabled={!hasContent}
              title={selectionMode ? "退出选择模式" : "进入选择模式"}
            >
              {selectionMode ? '✓选择' : '□选择'}
            </button>
            {selectionMode && (
              <button 
                className="btn btn-secondary btn-xs"
                onClick={() => setSelectionBox({ x: 0, y: 0, width: 0, height: 0 })}
                title="清除选择"
              >
                清除
              </button>
            )}
          </div>
          
          <div className="action-controls">
            <button 
              className="btn btn-primary btn-sm"
              onClick={loadTestContent}
            >
              加载测试内容
            </button>
            <button 
              className="btn btn-secondary btn-sm"
              onClick={refreshPreview}
              disabled={!hasContent}
            >
              刷新
            </button>
          </div>
        </div>
      </div>

      {/* 预览设置面板 */}
      <div className="preview-settings">
        {/* 预设尺寸 */}
        <div className="setting-group">
          <label className="setting-label">预设尺寸</label>
          <div className="preset-buttons">
            {previewPresets.map((preset) => (
              <button
                key={preset.name}
                className="btn btn-secondary btn-xs"
                onClick={() => handlePresetSize(preset.width, preset.height)}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </div>

        {/* 自定义尺寸 */}
        <div className="setting-group">
          <label className="setting-label">视口尺寸</label>
          <div className="size-inputs">
            <input
              type="number"
              className="form-input input-sm"
              value={viewportWidth}
              onChange={(e) => setViewportWidth(Number(e.target.value))}
            />
            <span>×</span>
            <input
              type="number"
              className="form-input input-sm"
              value={viewportHeight}
              onChange={(e) => setViewportHeight(Number(e.target.value))}
            />
          </div>
        </div>

        {/* 缩放控制 */}
        <div className="setting-group">
          <label className="setting-label">缩放</label>
          <select
            className="form-input input-sm"
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
          >
            {zoomOptions.map(option => (
              <option key={option} value={option}>{option}%</option>
            ))}
          </select>
        </div>
        
        {/* 快捷键提示 */}
        <div className="setting-group">
          <label className="setting-label">快捷键</label>
          <div className="shortcut-hints">
            <span className="shortcut">Ctrl+Plus: 放大</span>
            <span className="shortcut">Ctrl+Minus: 缩小</span>
            <span className="shortcut">Ctrl+0: 重置</span>
            <span className="shortcut">Ctrl+滚轮: 缩放</span>
          </div>
        </div>

        {/* 背景 */}
        <div className="setting-group">
          <label className="setting-label">背景</label>
          <select
            className="form-input input-sm"
            value={background}
            onChange={(e) => setBackground(e.target.value as any)}
          >
            <option value="checkerboard">棋盘格</option>
            <option value="white">白色</option>
            <option value="black">黑色</option>
          </select>
        </div>
      </div>

      {/* 预览内容区域 */}
      <div 
        className="preview-content" 
        data-background={background}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        style={{ 
          cursor: selectionMode ? 'crosshair' : (isDragging ? 'grabbing' : (zoom > 100 ? 'grab' : 'default'))
        }}
      >
        <div className="preview-container-wrapper">
          <div 
            className="preview-viewport" 
            style={{
              width: viewportWidth,
              height: viewportHeight,
              transform: `translate(${panOffset.x}px, ${panOffset.y}px) scale(${zoom / 100})`,
              transformOrigin: 'top left'
            }}
          >
          {hasContent ? (
            <iframe
              ref={iframeRef}
              className="preview-iframe"
              style={{
                width: viewportWidth,
                height: viewportHeight,
                border: 'none',
                background: '#fff'
              }}
              sandbox="allow-scripts allow-same-origin allow-forms"
              title="HTML预览"
            />
          ) : (
            <div className="preview-placeholder">
              <div className="placeholder-content">
                <div className="placeholder-icon">📄</div>
                <div className="placeholder-text">
                  <h4>选择HTML文件或粘贴代码开始预览</h4>
                  <p>支持本地HTML文件和在线资源</p>
                </div>
              </div>
            </div>
          )}
          </div>
          
          {/* 选择框覆盖层 */}
          {selectionMode && selectionBox.width > 0 && selectionBox.height > 0 && (
            <div
              className="selection-overlay"
              style={{
                position: 'absolute',
                left: selectionBox.x,
                top: selectionBox.y,
                width: selectionBox.width,
                height: selectionBox.height,
                border: '2px dashed #007bff',
                background: 'rgba(0, 123, 255, 0.1)',
                pointerEvents: 'none',
                zIndex: 1000
              }}
            >
              <div className="selection-info" style={{
                position: 'absolute',
                top: -25,
                left: 0,
                background: '#007bff',
                color: 'white',
                padding: '2px 6px',
                fontSize: '11px',
                borderRadius: '3px',
                whiteSpace: 'nowrap'
              }}>
                {Math.round(selectionBox.width)}×{Math.round(selectionBox.height)}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}