import { useState, useEffect, useRef } from 'react';
import { previewStore } from '../store/previewStore';

interface TextElement {
  id: string;
  selector: string;
  text: string;
  fontSize: string;
  color: string;
  fontWeight: string;
  tagName: string;
}

export function TextEditor() {
  const [currentPreview, setCurrentPreview] = useState(previewStore.getState());
  const [textElements, setTextElements] = useState<TextElement[]>([]);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // 监听预览状态变化
  useEffect(() => {
    const unsubscribe = previewStore.subscribe(setCurrentPreview);
    return unsubscribe;
  }, []);

  // 扫描HTML中的文字元素
  const scanTextElements = async () => {
    if (!currentPreview.hasContent) {
      alert('请先加载HTML内容');
      return;
    }

    setIsScanning(true);
    try {
      // 创建一个临时iframe来分析HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = currentPreview.htmlContent;
      tempDiv.style.visibility = 'hidden';
      tempDiv.style.position = 'absolute';
      document.body.appendChild(tempDiv);

      const textNodes = tempDiv.querySelectorAll('h1, h2, h3, h4, h5, h6, p, span, div, a, strong, b, em, i, li, td, th, label, button');
      const elements: TextElement[] = [];

      textNodes.forEach((node, index) => {
        const element = node as HTMLElement;
        const textContent = element.textContent?.trim();
        
        if (textContent && textContent.length > 0) {
          // 获取计算样式
          const computedStyle = window.getComputedStyle(element);
          
          elements.push({
            id: `text-${index}`,
            selector: generateSelector(element, index),
            text: textContent,
            fontSize: computedStyle.fontSize || '16px',
            color: computedStyle.color || '#000000',
            fontWeight: computedStyle.fontWeight || 'normal',
            tagName: element.tagName.toLowerCase()
          });
        }
      });

      document.body.removeChild(tempDiv);
      setTextElements(elements);
    } catch (error) {
      console.error('扫描文字元素失败:', error);
      alert('扫描文字元素失败，请重试');
    } finally {
      setIsScanning(false);
    }
  };

  // 生成CSS选择器
  const generateSelector = (element: HTMLElement, index: number): string => {
    // 尝试生成唯一选择器
    if (element.id) {
      return `#${element.id}`;
    }
    if (element.className) {
      const classes = element.className.split(' ').filter(c => c.length > 0);
      if (classes.length > 0) {
        return `.${classes[0]}`;
      }
    }
    // 使用标签名和位置
    const tagName = element.tagName.toLowerCase();
    return `${tagName}:nth-child(${index + 1})`;
  };

  // 应用文字样式修改
  const applyTextChanges = () => {
    if (!currentPreview.htmlContent) return;

    let modifiedHtml = currentPreview.htmlContent;
    
    // 注入样式修改的CSS
    const styleInjection = `
      <style id="text-editor-styles">
        ${textElements.map(element => {
          if (element.id === selectedElement) {
            return `${element.selector} {
              font-size: ${element.fontSize} !important;
              color: ${element.color} !important;
              font-weight: ${element.fontWeight} !important;
            }`;
          }
          return '';
        }).join('\n')}
      </style>
    `;

    // 在head标签中注入样式
    if (modifiedHtml.includes('</head>')) {
      modifiedHtml = modifiedHtml.replace('</head>', `${styleInjection}</head>`);
    } else {
      // 如果没有head标签，在body前添加
      modifiedHtml = `${styleInjection}${modifiedHtml}`;
    }

    // 更新预览
    previewStore.setState({
      ...currentPreview,
      htmlContent: modifiedHtml
    });

    // 触发预览更新事件
    const event = new CustomEvent('preview-update', {
      detail: {
        htmlContent: modifiedHtml,
        title: currentPreview.title + ' (已编辑)',
        filePath: undefined // 编辑后不再关联文件路径
      }
    });
    window.dispatchEvent(event);
  };

  // 更新选中元素的样式
  const updateElementStyle = (field: keyof Pick<TextElement, 'fontSize' | 'color' | 'fontWeight'>, value: string) => {
    if (!selectedElement) return;

    setTextElements(prev => prev.map(element => 
      element.id === selectedElement 
        ? { ...element, [field]: value }
        : element
    ));
  };

  const selectedElementData = textElements.find(el => el.id === selectedElement);

  return (
    <div className="panel text-editor-panel">
      <h3 className="panel-title">✏️ 文字编辑</h3>
      
      <div className="form-group">
        <button
          className="btn btn-primary"
          onClick={scanTextElements}
          disabled={isScanning || !currentPreview.hasContent}
        >
          {isScanning ? '扫描中...' : '扫描文字元素'}
        </button>
        <p className="help-text">点击扫描按钮分析HTML中的文字元素</p>
      </div>

      {textElements.length > 0 && (
        <>
          <div className="form-group">
            <label className="form-label">选择要编辑的文字 ({textElements.length}个元素)</label>
            <select
              className="form-input"
              value={selectedElement || ''}
              onChange={(e) => setSelectedElement(e.target.value || null)}
            >
              <option value="">请选择文字元素</option>
              {textElements.map(element => (
                <option key={element.id} value={element.id}>
                  {element.tagName.toUpperCase()}: {element.text.substring(0, 30)}{element.text.length > 30 ? '...' : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedElementData && (
            <div className="text-style-editor">
              <div className="selected-element-info">
                <h4>编辑元素: {selectedElementData.tagName.toUpperCase()}</h4>
                <p className="element-text">"{selectedElementData.text}"</p>
                <p className="element-selector">选择器: {selectedElementData.selector}</p>
              </div>

              <div className="form-group">
                <label className="form-label">字体大小</label>
                <div className="size-input-group">
                  <input
                    type="range"
                    className="form-range"
                    min="10"
                    max="72"
                    value={parseInt(selectedElementData.fontSize)}
                    onChange={(e) => updateElementStyle('fontSize', `${e.target.value}px`)}
                  />
                  <input
                    type="number"
                    className="form-input input-sm"
                    style={{ width: '80px' }}
                    min="10"
                    max="200"
                    value={parseInt(selectedElementData.fontSize)}
                    onChange={(e) => updateElementStyle('fontSize', `${e.target.value}px`)}
                  />
                  <span>px</span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">文字颜色</label>
                <div className="color-input-group">
                  <input
                    type="color"
                    className="form-color-input"
                    value={selectedElementData.color.startsWith('#') ? selectedElementData.color : '#000000'}
                    onChange={(e) => updateElementStyle('color', e.target.value)}
                  />
                  <input
                    type="text"
                    className="form-input input-sm"
                    placeholder="#000000"
                    value={selectedElementData.color}
                    onChange={(e) => updateElementStyle('color', e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">字体粗细</label>
                <select
                  className="form-input"
                  value={selectedElementData.fontWeight}
                  onChange={(e) => updateElementStyle('fontWeight', e.target.value)}
                >
                  <option value="normal">正常 (Normal)</option>
                  <option value="bold">粗体 (Bold)</option>
                  <option value="bolder">更粗 (Bolder)</option>
                  <option value="lighter">更细 (Lighter)</option>
                  <option value="100">100 (Thin)</option>
                  <option value="300">300 (Light)</option>
                  <option value="400">400 (Normal)</option>
                  <option value="500">500 (Medium)</option>
                  <option value="600">600 (Semi-bold)</option>
                  <option value="700">700 (Bold)</option>
                  <option value="800">800 (Extra-bold)</option>
                  <option value="900">900 (Black)</option>
                </select>
              </div>

              <div className="form-group">
                <button
                  className="btn btn-primary"
                  onClick={applyTextChanges}
                >
                  应用修改到预览
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {textElements.length === 0 && !isScanning && (
        <div className="empty-state">
          <p>暂无文字元素，请先扫描HTML内容</p>
        </div>
      )}
    </div>
  );
}