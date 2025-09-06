# GitHub 发布准备清单

## 📋 发布前检查

### ✅ 已完成

- [x] 创建 `.gitignore` 文件
- [x] 创建专业的 `README.md` 文档
- [x] 创建 `LICENSE` 文件 (MIT License)
- [x] 优化 `package.json` 项目信息
- [x] 创建 `docs` 目录结构

### 🔧 待完成（需要用户操作）

#### 1. 准备项目截图

需要在 `docs/screenshots/` 目录中添加以下截图：

- **主界面截图** (`main.png`) - 应用程序启动后的主界面
- **预览模式截图** (`preview.png`) - HTML预览界面
- **选择模式截图** (`selection.png`) - 可视化选择框功能
- **导出设置截图** (`export-settings.png`) - 导出参数设置面板

建议截图规格：
- 分辨率：1920x1080 或更高
- 格式：PNG
- 清晰度：高清，文字清晰可读

#### 2. 更新项目信息

在发布前需要修改以下文件中的占位信息：

**`README.md`**
```markdown
# 需要替换的占位符：
- `![HTML2PNG Logo](assets/logo.png)` - 添加项目Logo
- GitHub链接：将所有 `https://github.com/user/html2png` 替换为实际仓库地址
- 作者信息：将 `[Your Name](https://github.com/user)` 替换为实际信息
```

**`package.json`**
```json
{
  "repository": {
    "url": "https://github.com/user/html2png.git" // 替换为实际仓库地址
  },
  "bugs": {
    "url": "https://github.com/user/html2png/issues" // 替换为实际Issues地址
  },
  "homepage": "https://github.com/user/html2png#readme", // 替换为实际主页
  "author": {
    "name": "HTML2PNG Team", // 替换为实际作者
    "url": "https://github.com/user" // 替换为实际GitHub地址
  }
}
```

#### 3. 准备发布版本

**当前可用版本：**
- `release/HTML2PNG-win32-x64/HTML2PNG.exe` - Windows便携版
- `release/HTML2PNG 0.1.0.exe` - Windows安装程序

**发布建议：**
1. 将版本重命名为：`HTML2PNG-v1.0.1-Portable-win64.exe`
2. 创建压缩包：`HTML2PNG-v1.0.1-win64.zip`
3. 准备发布说明（Release Notes）

#### 4. 创建GitHub仓库

1. 在GitHub创建新仓库 `html2png`
2. 设置仓库描述：`专业的HTML知识卡片转PNG/JPEG图片桌面应用程序`
3. 选择MIT许可证
4. 添加标签：`electron`, `html-to-image`, `screenshot`, `desktop-app`

#### 5. 首次提交

```bash
# 初始化Git仓库
git init

# 添加文件
git add .

# 创建首次提交
git commit -m "feat: 初始化HTML2PNG项目

- 完整的Electron桌面应用程序
- 支持HTML转PNG/JPEG功能
- 可视化预览和精确选择
- 多种导出模式和格式支持
- Windows打包版本"

# 连接远程仓库
git remote add origin https://github.com/user/html2png.git

# 推送到GitHub
git push -u origin main
```

#### 6. 创建首个Release

在GitHub仓库中：
1. 点击 "Releases" → "Create a new release"
2. 标签版本：`v1.0.1`
3. 发布标题：`HTML2PNG v1.0.1 - 首个稳定版本`
4. 上传构建的可执行文件
5. 发布Release

## 📦 发布文件清单

### 核心文件
- `README.md` - 项目文档
- `LICENSE` - MIT许可证
- `package.json` - 项目配置
- `.gitignore` - Git忽略文件

### 源代码
- `src/` - TypeScript源码
- `types/` - 类型定义
- `assets/` - 静态资源

### 构建文件
- `dist/` - 构建输出 (开发时)
- `release/` - 打包发布版本

### 文档
- `docs/screenshots/` - 截图文件
- `docs/RELEASE_CHECKLIST.md` - 发布清单

## 🎯 发布后续步骤

1. 监控Issues和Discussions
2. 准备用户反馈收集
3. 计划后续版本功能
4. 维护文档更新

---

**注意：** 替换所有占位信息后即可发布到GitHub！