import { chromium, Browser, Page } from 'playwright';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import type { ExportOptions } from '../../types/options';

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

  async captureHtml(options: ExportOptions): Promise<{ success: boolean; outputPath?: string; error?: string }> {
    try {
      await this.initialize();
      
      if (!this.browser) {
        throw new Error('浏览器初始化失败');
      }

      const page = await this.browser.newPage({
        viewport: {
          width: options.width,
          height: options.height
        },
        deviceScaleFactor: options.dpr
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
        waitUntil: 'load',
        timeout: options.timeoutMs
      });

      // 等待字体加载
      await page.evaluate(() => {
        return document.fonts.ready;
      });

      // 网络空闲等待
      await this.waitForNetworkIdle(page, 500);
      
      // 额外延迟
      if (options.idleDelayMs > 0) {
        await page.waitForTimeout(options.idleDelayMs);
      }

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

  private async waitForNetworkIdle(page: Page, idleTime: number = 500): Promise<void> {
    let requestCount = 0;
    let idleTimer: NodeJS.Timeout | null = null;

    return new Promise((resolve) => {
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
    // 自动检测主要内容区域的启发式算法
    const candidates = await page.evaluate(() => {
      const selectors = [
        '.info-card-wrapper',
        '.card',
        '.poster',
        '#app',
        '.container',
        'main',
        '[class*="card"]',
        '[class*="content"]'
      ];

      const results = [];
      
      for (const selector of selectors) {
        const elements = document.querySelectorAll(selector);
        for (let i = 0; i < elements.length; i++) {
          const el = elements[i] as HTMLElement;
          const rect = el.getBoundingClientRect();
          
          // 过滤不可见元素
          if (rect.width === 0 || rect.height === 0 || 
              getComputedStyle(el).display === 'none' ||
              getComputedStyle(el).visibility === 'hidden' ||
              getComputedStyle(el).opacity === '0') {
            continue;
          }

          results.push({
            selector: `${selector}:nth-child(${i + 1})`,
            area: rect.width * rect.height,
            aspectRatio: rect.width / rect.height,
            width: rect.width,
            height: rect.height
          });
        }
      }

      // 按面积排序，选择最大的
      return results.sort((a, b) => b.area - a.area);
    });

    // 返回面积最大的元素选择器，如果没有找到则使用body
    return candidates.length > 0 ? candidates[0].selector : 'body';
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