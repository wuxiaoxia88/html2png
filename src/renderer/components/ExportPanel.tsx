import { useState, useEffect } from 'react';
import type { ExportOptions, CropMode } from '@/types/options';
import { previewStore } from '../store/previewStore';

export function ExportPanel() {
  const [width, setWidth] = useState(1500);
  const [height, setHeight] = useState(636);
  const [dpr, setDpr] = useState(2);
  const [format, setFormat] = useState<'png' | 'jpeg'>('png');
  const [quality, setQuality] = useState(90);
  const [background, setBackground] = useState<string | 'transparent'>('transparent');
  const [cropMode, setCropMode] = useState<CropMode>('auto');
  const [selector, setSelector] = useState('.info-card-wrapper, .card, .content, .text-content, .main-content, #app > div:first-child');
  const [networkPolicy, setNetworkPolicy] = useState<'online' | 'offline'>('online');
  const [isExporting, setIsExporting] = useState(false);
  const [currentPreview, setCurrentPreview] = useState(previewStore.getState());

  // 监听预览状态变化
  useEffect(() => {
    const unsubscribe = previewStore.subscribe(setCurrentPreview);
    return unsubscribe;
  }, []);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      // 检查是否有HTML内容
      if (!currentPreview.hasContent || !currentPreview.htmlContent) {
        alert('请先选择HTML文件或粘贴HTML代码进行预览');
        return;
      }

      // 让用户选择保存路径
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const defaultFilename = `html2png_${timestamp}.${format}`;
      
      const savePath = await window.electronAPI.selectSaveFile({
        defaultPath: defaultFilename,
        filters: [
          { 
            name: format === 'png' ? 'PNG图片' : 'JPEG图片', 
            extensions: [format] 
          },
          { name: '所有文件', extensions: ['*'] }
        ]
      });

      if (!savePath) {
        // 用户取消了保存
        return;
      }

      // 构建导出选项
      const exportOptions: ExportOptions = {
        // 使用store中的HTML内容
        htmlPath: currentPreview.htmlPath,
        htmlString: currentPreview.htmlPath ? undefined : currentPreview.htmlContent,
        width,
        height,
        dpr,
        format,
        quality: format === 'jpeg' ? quality : undefined,
        background: format === 'png' ? background : '#ffffff',
        cropMode,
        selector: cropMode === 'selector' ? selector : undefined,
        idleDelayMs: 200,
        networkPolicy,
        timeoutMs: 30000,
        outPath: savePath
      };

      const result = await window.electronAPI.exportRun(exportOptions);
      
      if (result.success) {
        alert(`导出成功！\n文件路径: ${result.outputPath}`);
      } else {
        alert(`导出失败: ${result.error}`);
      }
    } catch (error) {
      console.error('导出错误:', error);
      alert('导出失败，请检查控制台错误信息');
    } finally {
      setIsExporting(false);
    }
  };

  const presetSizes = [
    { name: '公众号首图', width: 1500, height: 636 },
    { name: '小红书', width: 1080, height: 1080 },
    { name: '横屏海报', width: 1600, height: 900 },
    { name: '竖屏海报', width: 900, height: 1600 },
  ];

  return (
    <div className="panel export-panel">
      <h3 className="panel-title">📤 导出设置</h3>
      
      {/* 预设尺寸 */}
      <div className="form-group">
        <label className="form-label">预设尺寸</label>
        <div className="preset-buttons">
          {presetSizes.map((preset) => (
            <button
              key={preset.name}
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setWidth(preset.width);
                setHeight(preset.height);
              }}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* 自定义尺寸 */}
      <div className="form-group">
        <label className="form-label">尺寸 (px)</label>
        <div className="size-inputs">
          <input
            type="number"
            className="form-input"
            placeholder="宽度"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          />
          <span className="size-separator">×</span>
          <input
            type="number"
            className="form-input"
            placeholder="高度"
            value={height}
            onChange={(e) => setHeight(Number(e.target.value))}
          />
        </div>
      </div>

      {/* DPR */}
      <div className="form-group">
        <label className="form-label">设备像素比 (DPR)</label>
        <select
          className="form-input"
          value={dpr}
          onChange={(e) => setDpr(Number(e.target.value))}
        >
          <option value={1}>1x (标准)</option>
          <option value={1.5}>1.5x</option>
          <option value={2}>2x (高清)</option>
          <option value={3}>3x (超高清)</option>
        </select>
      </div>

      {/* 格式 */}
      <div className="form-group">
        <label className="form-label">导出格式</label>
        <div className="format-options">
          <label className="radio-option">
            <input
              type="radio"
              name="format"
              value="png"
              checked={format === 'png'}
              onChange={(e) => setFormat(e.target.value as 'png')}
            />
            PNG (支持透明)
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="format"
              value="jpeg"
              checked={format === 'jpeg'}
              onChange={(e) => setFormat(e.target.value as 'jpeg')}
            />
            JPEG (文件更小)
          </label>
        </div>
      </div>

      {/* JPEG质量 */}
      {format === 'jpeg' && (
        <div className="form-group">
          <label className="form-label">JPEG 质量: {quality}%</label>
          <input
            type="range"
            className="form-range"
            min="1"
            max="100"
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
          />
        </div>
      )}

      {/* 背景 */}
      {format === 'png' && (
        <div className="form-group">
          <label className="form-label">背景</label>
          <div className="background-options">
            <label className="radio-option">
              <input
                type="radio"
                name="background"
                value="transparent"
                checked={background === 'transparent'}
                onChange={(e) => setBackground(e.target.value)}
              />
              透明
            </label>
            <label className="radio-option">
              <input
                type="radio"
                name="background"
                value="#ffffff"
                checked={background === '#ffffff'}
                onChange={(e) => setBackground(e.target.value)}
              />
              白色
            </label>
          </div>
        </div>
      )}

      {/* 裁切模式 */}
      <div className="form-group">
        <label className="form-label">裁切模式</label>
        <select
          className="form-input"
          value={cropMode}
          onChange={(e) => setCropMode(e.target.value as CropMode)}
        >
          <option value="auto">自动检测</option>
          <option value="selector">CSS选择器</option>
          <option value="full">完整页面</option>
        </select>
      </div>

      {/* 选择器输入 */}
      {cropMode === 'selector' && (
        <div className="form-group">
          <label className="form-label">CSS 选择器</label>
          <input
            type="text"
            className="form-input"
            placeholder="如: .card, #app"
            value={selector}
            onChange={(e) => setSelector(e.target.value)}
          />
        </div>
      )}

      {/* 网络策略 */}
      <div className="form-group">
        <label className="form-label">网络策略</label>
        <div className="network-options">
          <label className="radio-option">
            <input
              type="radio"
              name="network"
              value="online"
              checked={networkPolicy === 'online'}
              onChange={(e) => setNetworkPolicy(e.target.value as 'online')}
            />
            在线模式
          </label>
          <label className="radio-option">
            <input
              type="radio"
              name="network"
              value="offline"
              checked={networkPolicy === 'offline'}
              onChange={(e) => setNetworkPolicy(e.target.value as 'offline')}
            />
            离线模式
          </label>
        </div>
      </div>

      {/* 当前内容状态 */}
      {currentPreview.hasContent && (
        <div className="form-group">
          <label className="form-label">当前预览内容</label>
          <div className="current-content-info">
            <div className="content-title">📄 {currentPreview.title}</div>
            <div className="content-source">
              {currentPreview.htmlPath ? '文件' : '粘贴内容'} | {Math.round(currentPreview.htmlContent.length / 1024)}KB
            </div>
          </div>
        </div>
      )}

      {/* 导出按钮 */}
      <div className="form-group">
        <button
          className="btn btn-primary export-btn"
          onClick={handleExport}
          disabled={isExporting || !currentPreview.hasContent}
        >
          {isExporting ? '导出中...' : currentPreview.hasContent ? '导出图片' : '请先加载HTML内容'}
        </button>
      </div>
    </div>
  );
}