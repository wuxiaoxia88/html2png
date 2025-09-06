import { chromium, Browser, Page } from 'playwright';
import { mkdir, writeFile, readFile } from 'fs/promises';
import path from 'path';
import { ExportOptions } from '../../../types/options';

export interface ScreenshotResult {
  success: boolean;
  outputPath?: string;
  error?: string;
}

export class ScreenshotEngine {
  private browser: Browser | null = null;

  async initialize(): Promise<void> {
    if (!this.browser) {
      this.browser = await chromium.launch({
        headless: true,
        args: [
          '--disable-web-security',
          '--disable-features=VizDisplayCompositor',
          '--no-sandbox',
          '--disable-setuid-sandbox'
        ]
      });
    }
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async captureHtml(options: ExportOptions): Promise<ScreenshotResult> {
    try {
      await this.initialize();
      
      if (!this.browser) {
        throw new Error('浏览器初始化失败');
      }

      const page = await this.browser.newPage({
        viewport: {
          width: Math.max(options.width, 800),
          height: Math.max(options.height, 600)
        },
        deviceScaleFactor: options.dpr
      });
      
      // 设置更大的视口以确保内容完整显示
      await page.setViewportSize({
        width: Math.max(options.width, 1200),
        height: Math.max(options.height, 900)
      });

      // 设置网络策略
      if (options.networkPolicy === 'offline') {
        await page.route('**/*', route => {
          if (route.request().url().startsWith('http')) {
            route.abort();
          } else {
            route.continue();
          }
        });
      }

      // 加载HTML内容
      let htmlContent = '';
      if (options.htmlPath) {
        const fs = await import('fs/promises');
        htmlContent = await fs.readFile(options.htmlPath, 'utf-8');
      } else if (options.htmlString) {
        htmlContent = options.htmlString;
      } else {
        throw new Error('未提供HTML内容');
      }

      // 设置HTML内容
      await page.setContent(htmlContent, {
        waitUntil: 'networkidle',
        timeout: options.timeoutMs
      });

      // 等待字体和样式加载完成
      await page.evaluate(async () => {
        // 等待字体加载
        await document.fonts.ready;
        
        // 等待所有图片加载
        const images = Array.from(document.images);
        await Promise.all(images.map(img => {
          if (img.complete) return Promise.resolve();
          return new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = resolve; // 即使图片失败也继续
            setTimeout(resolve, 3000); // 3秒超时
          });
        }));
        
        // 等待所有CSS动画完成
        return new Promise(resolve => {
          setTimeout(resolve, 100);
        });
      });

      // 额外延迟确保渲染完成
      await page.waitForTimeout(Math.max(options.idleDelayMs, 500));

      // 执行截图
      const screenshotOptions: any = {
        type: options.format,
        omitBackground: options.background === 'transparent',
      };

      if (options.format === 'jpeg' && options.quality) {
        screenshotOptions.quality = options.quality;
      }

      // 根据裁切模式设置截图选项
      let screenshot: Buffer;
      switch (options.cropMode) {
        case 'full':
          screenshot = await page.screenshot({
            ...screenshotOptions,
            fullPage: true
          });
          break;
        case 'selector':
          if (!options.selector) {
            throw new Error('选择器模式需要提供selector参数');
          }
          const element = await page.$(options.selector);
          if (!element) {
            throw new Error(`找不到选择器: ${options.selector}`);
          }
          screenshot = await element.screenshot(screenshotOptions);
          break;
        case 'auto':
          // 自动检测最大卡片区域
          const autoSelector = await this.detectMainContent(page);
          const autoElement = await page.$(autoSelector);
          if (!autoElement) {
            // 降级为全页面截图
            screenshot = await page.screenshot({
              ...screenshotOptions,
              fullPage: true
            });
          } else {
            screenshot = await autoElement.screenshot(screenshotOptions);
          }
          break;
        default:
          screenshot = await page.screenshot({
            ...screenshotOptions,
            fullPage: true
          });
      }

      await page.close();

      // 确保输出目录存在
      const outputDir = path.dirname(options.outPath);
      await mkdir(outputDir, { recursive: true });

      // 保存截图
      await writeFile(options.outPath, screenshot);

      return {
        success: true,
        outputPath: options.outPath
      };
    } catch (error) {
      console.error('截图失败:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : '截图失败'
      };
    }
  }

  private async waitForNetworkIdle(page: Page, idleTime = 500): Promise<void> {
    let requestCount = 0;
    let idleTimer: NodeJS.Timeout | null = null;

    return new Promise<void>((resolve) => {
      const onRequest = () => {
        requestCount++;
        if (idleTimer) {
          clearTimeout(idleTimer);
          idleTimer = null;
        }
      };

      const onResponse = () => {
        requestCount--;
        if (requestCount === 0) {
          if (idleTimer) clearTimeout(idleTimer);
          idleTimer = setTimeout(() => {
            page.off('request', onRequest);
            page.off('response', onResponse);
            resolve();
          }, idleTime);
        }
      };

      page.on('request', onRequest);
      page.on('response', onResponse);

      // 初始检查
      if (requestCount === 0) {
        idleTimer = setTimeout(() => {
          page.off('request', onRequest);
          page.off('response', onResponse);
          resolve();
        }, idleTime);
      }
    });
  }

  private async detectMainContent(page: Page): Promise<string> {
    // 改进的自动检测算法
    const result = await page.evaluate(() => {
      // 优先级高的选择器列表
      const highPrioritySelectors = [
        '.info-card-wrapper',
        '.card-wrapper', 
        '.main-card',
        '.content-card'
      ];
      
      const mediumPrioritySelectors = [
        '.content',
        '.main-content',
        '.card',
        '.article',
        '.post',
        'main',
        '[class*="card"]',
        '[class*="content"]'
      ];
      
      const lowPrioritySelectors = [
        '#app > div:first-child',
        '.container > div:first-child',
        '#app',
        '.container',
        'body > div:first-child'
      ];

      // 检测函数
      const detectBestElement = (selectors: string[], priority: number) => {
        const candidates: Array<{
          element: HTMLElement;
          selector: string;
          area: number;
          aspectRatio: number;
          priority: number;
          textContent: number;
          hasBackground: boolean;
        }> = [];

        selectors.forEach(selector => {
          try {
            const elements = document.querySelectorAll(selector);
            elements.forEach((el, index) => {
              const element = el as HTMLElement;
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              
              // 过滤不可见或太小的元素
              if (rect.width < 100 || rect.height < 100 ||
                  style.display === 'none' ||
                  style.visibility === 'hidden' ||
                  parseFloat(style.opacity) < 0.1) {
                return;
              }

              // 计算文本内容量
              const textLength = element.textContent?.trim().length || 0;
              
              // 检测是否有背景
              const hasBackground = style.backgroundColor !== 'rgba(0, 0, 0, 0)' && 
                                  style.backgroundColor !== 'transparent' ||
                                  style.backgroundImage !== 'none';

              candidates.push({
                element,
                selector: elements.length === 1 ? selector : `${selector}:nth-child(${index + 1})`,
                area: rect.width * rect.height,
                aspectRatio: rect.width / rect.height,
                priority,
                textContent: textLength,
                hasBackground
              });
            });
          } catch (e) {
            // 忽略选择器错误
          }
        });

        return candidates;
      };

      // 收集所有候选元素
      const allCandidates = [
        ...detectBestElement(highPrioritySelectors, 3),
        ...detectBestElement(mediumPrioritySelectors, 2),
        ...detectBestElement(lowPrioritySelectors, 1)
      ];

      if (allCandidates.length === 0) {
        return 'body';
      }

      // 智能评分算法
      const scoredCandidates = allCandidates.map(candidate => {
        let score = 0;
        
        // 优先级权重
        score += candidate.priority * 1000;
        
        // 面积权重（适中的面积更好）
        const areaScore = Math.min(candidate.area / 500000, 1) * 500;
        score += areaScore;
        
        // 文本内容权重
        const textScore = Math.min(candidate.textContent / 100, 5) * 100;
        score += textScore;
        
        // 有背景的元素加分
        if (candidate.hasBackground) {
          score += 200;
        }
        
        // 宽高比权重（避免过长或过宽）
        const ratioScore = candidate.aspectRatio > 0.3 && candidate.aspectRatio < 5 ? 100 : 0;
        score += ratioScore;

        return { ...candidate, score };
      });

      // 按评分排序，返回最佳候选
      scoredCandidates.sort((a, b) => b.score - a.score);
      
      return scoredCandidates[0]?.selector || 'body';
    });

    return result;
  }
}

// 单例模式
let engineInstance: ScreenshotEngine | null = null;

export function getScreenshotEngine(): ScreenshotEngine {
  if (!engineInstance) {
    engineInstance = new ScreenshotEngine();
  }
  return engineInstance;
}