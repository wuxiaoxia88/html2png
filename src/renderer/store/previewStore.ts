// 简单的预览状态管理
interface PreviewState {
  htmlContent: string;
  htmlPath?: string;
  title: string;
  hasContent: boolean;
}

class PreviewStore {
  private state: PreviewState = {
    htmlContent: '',
    title: '',
    hasContent: false
  };

  private listeners: ((state: PreviewState) => void)[] = [];

  setState(newState: Partial<PreviewState>) {
    this.state = { ...this.state, ...newState };
    this.listeners.forEach(listener => listener(this.state));
  }

  getState(): PreviewState {
    return { ...this.state };
  }

  subscribe(listener: (state: PreviewState) => void) {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  // 清空状态
  clear() {
    this.setState({
      htmlContent: '',
      htmlPath: undefined,
      title: '',
      hasContent: false
    });
  }
}

export const previewStore = new PreviewStore();