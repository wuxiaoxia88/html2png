import { useState } from 'react';

type InputMode = 'file' | 'paste';

export function InputPanel() {
  const [inputMode, setInputMode] = useState<InputMode>('file');
  const [selectedFile, setSelectedFile] = useState<string>('');
  const [htmlContent, setHtmlContent] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const handleFileSelect = async () => {
    setIsLoading(true);
    try {
      const filePath = await window.electronAPI.selectHtmlFile();
      if (filePath) {
        setSelectedFile(filePath);
        // 触发预览加载
        const result = await window.electronAPI.previewLoad({
          htmlPath: filePath,
          networkPolicy: 'online'
        });
        
        if (result.success) {
          // 触发预览更新事件
          const event = new CustomEvent('preview-update', {
            detail: {
              htmlContent: result.htmlContent,
              title: result.title,
              filePath: filePath
            }
          });
          window.dispatchEvent(event);
        }
      }
    } catch (error) {
      console.error('选择文件失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasteContent = async () => {
    if (!htmlContent.trim()) return;
    
    setIsLoading(true);
    try {
      // 触发预览加载
      const result = await window.electronAPI.previewLoad({
        htmlString: htmlContent,
        networkPolicy: 'online'
      });
      
      if (result.success) {
        // 触发预览更新事件
        const event = new CustomEvent('preview-update', {
          detail: {
            htmlContent: result.htmlContent,
            title: result.title
          }
        });
        window.dispatchEvent(event);
      }
    } catch (error) {
      console.error('预览HTML内容失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="panel">
      <h3 className="panel-title">输入HTML</h3>
      
      {/* 输入模式选择 */}
      <div className="form-group">
        <div className="input-mode-tabs">
          <button
            className={`tab ${inputMode === 'file' ? 'active' : ''}`}
            onClick={() => setInputMode('file')}
          >
            选择文件
          </button>
          <button
            className={`tab ${inputMode === 'paste' ? 'active' : ''}`}
            onClick={() => setInputMode('paste')}
          >
            粘贴代码
          </button>
        </div>
      </div>

      {/* 文件选择模式 */}
      {inputMode === 'file' && (
        <div className="form-group">
          <button
            className="btn btn-primary file-select-btn"
            onClick={handleFileSelect}
            disabled={isLoading}
          >
            {isLoading ? '加载中...' : '选择HTML文件'}
          </button>
          {selectedFile && (
            <div className="selected-file">
              <div className="file-path" title={selectedFile}>
                {selectedFile.split('\\').pop() || selectedFile.split('/').pop()}
              </div>
              <div className="file-actions">
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => setSelectedFile('')}
                >
                  清除
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 粘贴代码模式 */}
      {inputMode === 'paste' && (
        <div className="form-group">
          <textarea
            className="form-textarea"
            placeholder="粘贴您的HTML代码..."
            value={htmlContent}
            onChange={(e) => setHtmlContent(e.target.value)}
            rows={5}
          />
          <div className="paste-actions">
            <button
              className="btn btn-primary"
              onClick={handlePasteContent}
              disabled={!htmlContent.trim() || isLoading}
            >
              {isLoading ? '预览中...' : '预览HTML'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setHtmlContent('')}
              disabled={!htmlContent.trim()}
            >
              清空
            </button>
          </div>
        </div>
      )}

      {/* 最近使用记录 */}
      <div className="recent-section">
        <h4 className="recent-title">最近使用</h4>
        <div className="recent-list">
          <div className="recent-item">暂无记录</div>
        </div>
      </div>
    </div>
  );
}