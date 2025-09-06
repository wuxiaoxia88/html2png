import { InputPanel } from './components/InputPanel';
import { PreviewPane } from './components/PreviewPane';
import { ExportPanel } from './components/ExportPanel';
import { TextEditor } from './components/TextEditor';
import './App.css';

function App() {
  return (
    <div className="app">
      <div className="app-header">
        <h1>HTML2PNG</h1>
        <p>将HTML知识卡片转换为高质量PNG/JPEG图片</p>
      </div>
      
      <div className="app-content">
        <div className="left-panel">
          <InputPanel />
          <TextEditor />
          <ExportPanel />
        </div>
        
        <div className="right-panel">
          <PreviewPane />
        </div>
      </div>
    </div>
  );
}

export default App;