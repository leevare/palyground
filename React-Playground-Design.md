# React Playground 架构设计文档

## 项目概述

本项目旨在实现一个类似 CodeSandbox/PlayCode 的在线 React 开发环境，具备以下核心功能：

- **项目结构树展示**：可视化文件管理系统
- **VSCode 风格编辑器**：基于 Monaco Editor 的代码编辑体验
- **实时预览**：代码变更后立即预览效果
- **NPM 包动态加载**：支持在线安装和使用第三方包
- **URL 分享功能**：通过压缩 URL 实现项目分享

## 技术栈选择

### 前端框架

- **React 19 + TypeScript**：主要开发框架
- **Vite**：快速开发和构建工具
- **Tailwind CSS**：样式框架

### 核心依赖

- **@monaco-editor/react**：VSCode 编辑器组件
- **@babel/standalone**：浏览器内 JavaScript/JSX 编译
- **pako**：gzip 压缩库（用于 URL 分享）
- **react-split-pane**：可调节面板布局

### CDN 服务

- **ESM.sh**：NPM 包 ESM 格式 CDN 服务
- **Skypack**：备用 CDN 服务
- **jsDelivr**：类型定义文件 CDN

## 核心架构设计

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   File System  │    │     Compiler    │    │     Preview     │
│                 │    │                 │    │                 │
│ - Virtual FS    │───▶│ - Babel Trans   │───▶│ - iframe Render │
│ - CRUD Ops      │    │ - Module Resolve│    │ - Hot Reload    │
│ - Tree View     │    │ - Type Checking │    │ - Error Display │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│ Monaco Editor   │    │ Package Manager │    │  Share Service  │
│                 │    │                 │    │                 │
│ - Syntax High   │    │ - Dynamic Load  │    │ - URL Compress  │
│ - Auto Complete │    │ - Type Defs     │    │ - State Persist │
│ - Error Detect  │    │ - Dependency    │    │ - Restore       │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 文件系统设计

### 虚拟文件系统结构

```typescript
interface FileNode {
  id: string; // 唯一标识符
  name: string; // 文件/文件夹名称
  type: 'file' | 'folder';
  content?: string; // 文件内容（仅文件类型）
  children?: FileNode[]; // 子节点（仅文件夹类型）
  parent?: string; // 父节点ID
  createdAt: Date; // 创建时间
  updatedAt: Date; // 修改时间
}

interface ProjectState {
  id: string;
  name: string;
  files: Map<string, FileNode>; // 文件ID映射
  activeFile: string; // 当前激活文件ID
  rootFolder: FileNode; // 根文件夹
  dependencies: Record<string, string>; // NPM依赖
}
```

### 文件操作 API

```typescript
class FileSystemManager {
  // 创建文件
  createFile(parentId: string, name: string, content?: string): FileNode;

  // 创建文件夹
  createFolder(parentId: string, name: string): FileNode;

  // 删除节点
  deleteNode(nodeId: string): void;

  // 重命名节点
  renameNode(nodeId: string, newName: string): void;

  // 移动节点
  moveNode(nodeId: string, targetParentId: string): void;

  // 获取文件内容
  getFileContent(fileId: string): string | null;

  // 更新文件内容
  updateFileContent(fileId: string, content: string): void;

  // 文件搜索
  searchFiles(query: string): FileNode[];

  // 获取文件路径
  getFilePath(fileId: string): string;
}
```

### 默认项目结构

```
react-playground-project/
├── src/
│   ├── App.tsx          # 主组件
│   ├── index.tsx        # 入口文件
│   └── style.css        # 样式文件
├── public/
│   └── index.html       # HTML模板
└── package.json         # 依赖配置
```

## Monaco Editor 集成

### 编辑器配置

```typescript
// Monaco 编辑器初始化配置
const monacoConfig = {
  theme: 'vs-dark', // 主题
  fontSize: 14, // 字体大小
  wordWrap: 'on', // 自动换行
  minimap: { enabled: false }, // 禁用小地图
  scrollBeyondLastLine: false, // 禁止滚动超出最后一行
  automaticLayout: true, // 自动调整布局
  tabSize: 2, // 制表符大小
  insertSpaces: true, // 使用空格缩进
};

// TypeScript 编译选项
monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
  target: monaco.languages.typescript.ScriptTarget.Latest,
  allowNonTsExtensions: true,
  moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
  module: monaco.languages.typescript.ModuleKind.ESNext,
  noEmit: true,
  esModuleInterop: true,
  jsx: monaco.languages.typescript.JsxEmit.ReactJSX,
  allowJs: true,
  typeRoots: ['node_modules/@types'],
});
```

### 编辑器特性

- **语法高亮**：支持 JavaScript, TypeScript, JSX, CSS, HTML
- **智能提示**：基于 TypeScript 语言服务的自动完成
- **错误检测**：实时语法错误和类型错误提示
- **代码格式化**：集成 Prettier 格式化
- **快捷键**：VSCode 风格的快捷键支持
- **多文件 Tab**：标签页式文件切换
- **主题切换**：支持明暗主题切换

### 编辑器集成组件

```typescript
interface EditorProps {
  fileId: string;
  content: string;
  language: string;
  onChange: (content: string) => void;
  onSave: () => void;
}

const CodeEditor: React.FC<EditorProps> = ({ fileId, content, language, onChange, onSave }) => {
  return (
    <MonacoEditor
      height="100%"
      language={language}
      theme="vs-dark"
      value={content}
      onChange={onChange}
      options={monacoConfig}
      beforeMount={handleEditorWillMount}
      onMount={handleEditorDidMount}
    />
  );
};
```

## 浏览器内编译系统

### 编译架构

```typescript
interface CompilerResult {
  code: string; // 编译后代码
  error?: string; // 编译错误信息
  dependencies: string[]; // 依赖列表
  sourceMap?: string; // Source Map
}

class CompilerPipeline {
  private babel: any;
  private moduleResolver: ModuleResolver;

  async transform(code: string, filename: string): Promise<CompilerResult> {
    try {
      // 1. Babel转译
      const transformed = await this.babel.transformAsync(code, {
        filename,
        presets: [['@babel/preset-react', { runtime: 'automatic' }], '@babel/preset-typescript'],
        plugins: [
          '@babel/plugin-transform-modules-amd', // AMD模块格式
          ['@babel/plugin-transform-runtime', { regenerator: false }],
        ],
      });

      // 2. 模块路径重写
      const rewrittenCode = this.rewriteImports(transformed.code);

      // 3. 提取依赖
      const dependencies = this.extractDependencies(code);

      return {
        code: rewrittenCode,
        dependencies,
        sourceMap: transformed.map,
      };
    } catch (error) {
      return {
        code: '',
        error: error.message,
        dependencies: [],
      };
    }
  }

  private rewriteImports(code: string): string {
    // 将 import 语句重写为CDN链接
    return code.replace(/from\s+['"]([^'"]+)['"]/g, (match, specifier) => {
      if (specifier.startsWith('./') || specifier.startsWith('../')) {
        // 相对路径保持不变
        return match;
      }
      // NPM包重写为CDN链接
      return `from '${this.moduleResolver.resolve(specifier)}'`;
    });
  }

  private extractDependencies(code: string): string[] {
    const dependencies: string[] = [];
    const importRegex = /import\s+.*?\s+from\s+['"]([^'"]+)['"]/g;

    let match;
    while ((match = importRegex.exec(code)) !== null) {
      const specifier = match[1];
      if (!specifier.startsWith('.')) {
        dependencies.push(specifier);
      }
    }

    return [...new Set(dependencies)];
  }
}
```

### 模块解析器

```typescript
class ModuleResolver {
  private cache = new Map<string, string>();
  private cdn = 'https://esm.sh/';

  resolve(specifier: string): string {
    // 检查缓存
    if (this.cache.has(specifier)) {
      return this.cache.get(specifier)!;
    }

    // 解析包名和版本
    const [packageName, version] = this.parseSpecifier(specifier);
    const resolvedUrl = `${this.cdn}${packageName}${version ? `@${version}` : ''}`;

    // 缓存结果
    this.cache.set(specifier, resolvedUrl);

    return resolvedUrl;
  }

  private parseSpecifier(specifier: string): [string, string | null] {
    const atIndex = specifier.lastIndexOf('@');
    if (atIndex > 0) {
      return [specifier.slice(0, atIndex), specifier.slice(atIndex + 1)];
    }
    return [specifier, null];
  }
}
```

### 类型检查集成

```typescript
class TypeChecker {
  private monaco: typeof import('monaco-editor');

  async checkTypes(files: Map<string, FileNode>): Promise<DiagnosticInfo[]> {
    const diagnostics: DiagnosticInfo[] = [];

    for (const [fileId, file] of files) {
      if (file.type === 'file' && this.isTypeScriptFile(file.name)) {
        const uri = monaco.Uri.file(file.name);
        const model = this.monaco.editor.getModel(uri);

        if (model) {
          const markers = this.monaco.editor.getModelMarkers({ resource: uri });
          diagnostics.push(
            ...markers.map(marker => ({
              fileId,
              message: marker.message,
              severity: marker.severity,
              startLineNumber: marker.startLineNumber,
              startColumn: marker.startColumn,
              endLineNumber: marker.endLineNumber,
              endColumn: marker.endColumn,
            }))
          );
        }
      }
    }

    return diagnostics;
  }

  private isTypeScriptFile(filename: string): boolean {
    return /\.(ts|tsx)$/.test(filename);
  }
}

interface DiagnosticInfo {
  fileId: string;
  message: string;
  severity: number;
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
}
```

## 实时预览系统

### 沙盒化执行环境

```typescript
class PreviewContainer {
  private iframe: HTMLIFrameElement;
  private messageChannel: MessageChannel;
  private currentCode: string = '';

  constructor(container: HTMLElement) {
    this.iframe = document.createElement('iframe');
    this.iframe.sandbox = 'allow-scripts allow-same-origin';
    this.iframe.style.width = '100%';
    this.iframe.style.height = '100%';
    this.iframe.style.border = 'none';

    container.appendChild(this.iframe);
    this.setupCommunication();
  }

  private setupCommunication() {
    this.messageChannel = new MessageChannel();

    // 监听来自iframe的消息
    this.messageChannel.port1.onmessage = event => {
      const { type, data } = event.data;

      switch (type) {
        case 'error':
          this.handleRuntimeError(data);
          break;
        case 'log':
          this.handleConsoleLog(data);
          break;
        case 'ready':
          this.onIframeReady();
          break;
      }
    };
  }

  async render(compiledCode: string, dependencies: Record<string, string>) {
    const html = this.generateHTML(compiledCode, dependencies);

    // 使用blob URL避免CSP问题
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    this.iframe.src = url;

    // 清理URL
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private generateHTML(code: string, dependencies: Record<string, string>): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>React Playground Preview</title>
  <style>
    body { margin: 0; padding: 16px; font-family: system-ui, sans-serif; }
    #root { width: 100%; height: 100%; }
    .error { 
      color: #ff6b6b; 
      background: #ffe0e0; 
      padding: 16px; 
      border-radius: 4px; 
      margin: 16px 0;
      font-family: monospace;
      white-space: pre-wrap;
    }
  </style>
</head>
<body>
  <div id="root"></div>
  
  <!-- 依赖加载 -->
  ${this.generateDependencyScripts(dependencies)}
  
  <!-- 用户代码 -->
  <script type="module">
    // 错误处理
    window.onerror = (msg, url, line, col, error) => {
      parent.postMessage({
        type: 'error',
        data: { message: msg, line, column: col, error: error?.stack }
      }, '*');
    };
    
    // Console拦截
    const originalLog = console.log;
    console.log = (...args) => {
      originalLog.apply(console, args);
      parent.postMessage({
        type: 'log',
        data: args.map(arg => 
          typeof arg === 'object' ? JSON.stringify(arg) : String(arg)
        )
      }, '*');
    };

    try {
      ${code}
      parent.postMessage({ type: 'ready' }, '*');
    } catch (error) {
      document.getElementById('root').innerHTML = 
        '<div class="error">Runtime Error: ' + error.message + '</div>';
      parent.postMessage({
        type: 'error',
        data: { message: error.message, stack: error.stack }
      }, '*');
    }
  </script>
</body>
</html>`;
  }

  private generateDependencyScripts(dependencies: Record<string, string>): string {
    return Object.entries(dependencies)
      .map(([name, url]) => `<script src="${url}" crossorigin></script>`)
      .join('\n  ');
  }

  private handleRuntimeError(errorData: any) {
    // 显示运行时错误
    console.error('Preview Runtime Error:', errorData);
    // 可以发送到父组件显示错误UI
  }

  private handleConsoleLog(logData: any[]) {
    // 将预览中的console.log转发到开发者工具
    console.log('[Preview]', ...logData);
  }

  private onIframeReady() {
    // iframe加载完成，可以进行后续操作
    console.log('Preview loaded successfully');
  }

  destroy() {
    if (this.iframe.parentNode) {
      this.iframe.parentNode.removeChild(this.iframe);
    }
    this.messageChannel.port1.close();
    this.messageChannel.port2.close();
  }
}
```

### 热重载机制

```typescript
class HotReload {
  private previewContainer: PreviewContainer;
  private compiler: CompilerPipeline;
  private debounceTimer: NodeJS.Timeout | null = null;
  private lastCompileTime: number = 0;

  constructor(previewContainer: PreviewContainer, compiler: CompilerPipeline) {
    this.previewContainer = previewContainer;
    this.compiler = compiler;
  }

  async update(files: Map<string, FileNode>, activeFileId: string) {
    // 防抖处理，避免频繁编译
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = setTimeout(async () => {
      await this.performUpdate(files, activeFileId);
    }, 300);
  }

  private async performUpdate(files: Map<string, FileNode>, activeFileId: string) {
    const startTime = performance.now();

    try {
      // 1. 编译所有文件
      const compiledFiles = await this.compileAllFiles(files);

      // 2. 构建入口代码
      const entryCode = this.buildEntryCode(compiledFiles);

      // 3. 收集所有依赖
      const allDependencies = this.collectDependencies(compiledFiles);

      // 4. 渲染预览
      await this.previewContainer.render(entryCode, allDependencies);

      this.lastCompileTime = performance.now() - startTime;
      console.log(`Hot reload completed in ${this.lastCompileTime.toFixed(2)}ms`);
    } catch (error) {
      console.error('Hot reload failed:', error);
      this.showCompileError(error);
    }
  }

  private async compileAllFiles(files: Map<string, FileNode>): Promise<Map<string, CompilerResult>> {
    const compiled = new Map<string, CompilerResult>();

    for (const [fileId, file] of files) {
      if (file.type === 'file' && this.isCompilableFile(file.name)) {
        const result = await this.compiler.transform(file.content || '', file.name);
        compiled.set(fileId, result);
      }
    }

    return compiled;
  }

  private buildEntryCode(compiledFiles: Map<string, CompilerResult>): string {
    // 找到入口文件（通常是index.tsx或App.tsx）
    const entryFile = this.findEntryFile(compiledFiles);

    if (!entryFile) {
      throw new Error('No entry file found');
    }

    // 构建模块定义
    const moduleDefinitions = Array.from(compiledFiles.entries())
      .map(([fileId, result]) => {
        return `
define('${fileId}', function(require, exports, module) {
  ${result.code}
});`;
      })
      .join('\n');

    // 构建入口代码
    return `
${moduleDefinitions}

// 启动应用
require(['${entryFile[0]}'], function(app) {
  // 应用已加载
});`;
  }

  private findEntryFile(compiledFiles: Map<string, CompilerResult>): [string, CompilerResult] | null {
    // 优先级：index.tsx > App.tsx > 第一个tsx文件
    const priorities = ['index.tsx', 'App.tsx'];

    for (const priority of priorities) {
      for (const [fileId, result] of compiledFiles) {
        if (fileId.endsWith(priority)) {
          return [fileId, result];
        }
      }
    }

    // 返回第一个tsx文件
    for (const [fileId, result] of compiledFiles) {
      if (fileId.endsWith('.tsx')) {
        return [fileId, result];
      }
    }

    return null;
  }

  private collectDependencies(compiledFiles: Map<string, CompilerResult>): Record<string, string> {
    const allDeps: Record<string, string> = {};

    for (const [, result] of compiledFiles) {
      result.dependencies.forEach(dep => {
        if (!allDeps[dep]) {
          allDeps[dep] = `https://esm.sh/${dep}`;
        }
      });
    }

    return allDeps;
  }

  private isCompilableFile(filename: string): boolean {
    return /\.(tsx?|jsx?)$/.test(filename);
  }

  private showCompileError(error: Error) {
    // 在预览窗口显示编译错误
    const errorHTML = `
      <div style="padding: 20px; color: #ff6b6b; background: #ffe0e0; border-radius: 4px; margin: 20px;">
        <h3>Compilation Error</h3>
        <pre style="white-space: pre-wrap; font-family: monospace;">${error.message}</pre>
      </div>
    `;

    this.previewContainer.render(
      `
      document.getElementById('root').innerHTML = \`${errorHTML}\`;
    `,
      {}
    );
  }
}
```

## NPM 包动态管理

### 包管理器设计

```typescript
interface PackageInfo {
  name: string;
  version: string;
  url: string;
  types?: string;
  dependencies?: string[];
  size?: number;
}

class PackageManager {
  private installed = new Map<string, PackageInfo>();
  private cdnProviders = ['https://esm.sh/', 'https://cdn.skypack.dev/', 'https://cdn.jsdelivr.net/npm/'];

  async installPackage(name: string, version?: string): Promise<PackageInfo> {
    const packageKey = `${name}${version ? `@${version}` : ''}`;

    if (this.installed.has(packageKey)) {
      return this.installed.get(packageKey)!;
    }

    try {
      const packageUrl = `${this.cdnProviders[0]}${name}${version ? `@${version}` : ''}`;
      await this.validatePackage(packageUrl);

      const packageInfo = await this.fetchPackageInfo(name, version, packageUrl);
      await this.loadTypeDefinitions(name, version);

      this.installed.set(packageKey, packageInfo);

      return packageInfo;
    } catch (error) {
      throw new Error(`Package installation failed: ${error.message}`);
    }
  }

  private async validatePackage(url: string): Promise<void> {
    const response = await fetch(url, { method: 'HEAD' });
    if (!response.ok) {
      throw new Error(`Package not found: ${response.status}`);
    }
  }

  private async fetchPackageInfo(name: string, version: string | undefined, url: string): Promise<PackageInfo> {
    return {
      name,
      version: version || 'latest',
      url,
    };
  }

  private async loadTypeDefinitions(name: string, version?: string): Promise<void> {
    try {
      const typesUrl = `https://esm.sh/@types/${name}${version ? `@${version}` : ''}`;
      const response = await fetch(typesUrl);

      if (response.ok) {
        const typesDef = await response.text();
        monaco.languages.typescript.typescriptDefaults.addExtraLib(typesDef, `node_modules/@types/${name}/index.d.ts`);
      }
    } catch (error) {
      console.warn(`Types for ${name} not available`);
    }
  }

  getInstalledPackages(): PackageInfo[] {
    return Array.from(this.installed.values());
  }

  uninstallPackage(name: string): boolean {
    return this.installed.delete(name);
  }

  async searchPackages(query: string, limit = 10): Promise<any[]> {
    try {
      const response = await fetch(
        `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=${limit}`
      );
      const data = await response.json();
      return data.objects.map((obj: any) => ({
        name: obj.package.name,
        description: obj.package.description,
        version: obj.package.version,
      }));
    } catch (error) {
      return [];
    }
  }
}
```

## URL 压缩分享功能 (重点实现方案)

### 核心实现

```typescript
class URLShareService {
  async createShare(project: ProjectState): Promise<string> {
    // 1. 序列化 + 压缩 + Base64编码
    const data = JSON.stringify(this.serializeProject(project));
    const compressed = pako.gzip(data);
    const encoded = btoa(String.fromCharCode(...compressed));

    return `${window.location.origin}?code=${encoded}`;
  }

  async loadShare(): Promise<ProjectState | null> {
    const code = new URLSearchParams(window.location.search).get('code');
    if (!code) return null;

    // 解码 + 解压 + 反序列化
    const compressed = new Uint8Array(
      atob(code)
        .split('')
        .map(c => c.charCodeAt(0))
    );
    const data = pako.ungzip(compressed, { to: 'string' });
    return this.deserializeProject(JSON.parse(data));
  }
}
```

## UI 界面设计和实现计划

### 整体布局设计

```
┌─────────────────────────────────────────────────────────────┐
│  Header: [Logo] [New] [Save] [Share] [Settings] [Theme]     │
├─────────────┬─────────────────────────┬─────────────────────┤
│  File Tree  │     Code Editor         │    Live Preview     │
│             │   ┌─────────────────────┤                     │
│  📁 src/    │   │ App.tsx │ style.css │  ┌─────────────────┐ │
│  📄 App.tsx │   ├─────────────────────┤  │                 │ │
│  📄 index.  │   │                     │  │   React App     │ │
│  📄 style.  │   │   Monaco Editor     │  │   Preview       │ │
│             │   │                     │  │                 │ │
├─────────────┤   │                     │  └─────────────────┘ │
│ Dependencies│   │                     │                     │ │
│ + react     │   │                     │  ┌─────────────────┐ │
│ + lodash    │   │                     │  │ Console Output  │ │
│ [+ Add Pkg] │   │                     │  └─────────────────┘ │
└─────────────┴─────────────────────────┴─────────────────────┘
```

### 技术实现栈

```typescript
// 主要依赖包
{
  "dependencies": {
    "react": "^19.1.1",
    "typescript": "^5.0.0",
    "@monaco-editor/react": "^4.5.0",
    "@babel/standalone": "^7.22.0",
    "pako": "^2.1.0",
    "react-split-pane": "^0.1.92",
    "tailwindcss": "^3.3.0"
  }
}
```

### 组件架构

```typescript
// 主应用组件结构
App
├── Header
│   ├── Logo
│   ├── ActionButtons (New, Save, Share)
│   └── ThemeToggle
├── MainLayout
│   ├── Sidebar
│   │   ├── FileTree
│   │   └── PackageManager
│   ├── EditorPanel
│   │   ├── TabBar
│   │   └── MonacoEditor
│   └── PreviewPanel
│       ├── IframePreview
│       └── Console
└── Modals
    ├── ShareModal
    ├── SettingsModal
    └── PackageSearchModal
```

### 开发实现计划

#### 第一阶段：基础框架 (1-2 周)

1. **项目初始化**

   - Vite + React + TypeScript 脚手架
   - Tailwind CSS 样式配置
   - 基础组件库搭建

2. **布局框架**

   - 响应式布局实现
   - 可调节分割面板
   - 基础导航和工具栏

3. **文件系统**
   - 虚拟文件系统核心逻辑
   - 文件树组件
   - 文件 CRUD 操作

#### 第二阶段：编辑器集成 (1-2 周)

1. **Monaco Editor**

   - 编辑器基础配置
   - 多文件 Tab 支持
   - 语法高亮和智能提示

2. **编译系统**
   - Babel 转译集成
   - 错误处理和显示
   - 增量编译优化

#### 第三阶段：预览和包管理 (1-2 周)

1. **实时预览**

   - iframe 沙盒预览
   - 热重载机制
   - 错误边界处理

2. **NPM 包管理**
   - CDN 包加载
   - 依赖管理
   - 类型定义集成

#### 第四阶段：分享和优化 (1 周)

1. **URL 分享功能**

   - 压缩算法实现
   - 分享链接生成
   - 项目恢复功能

2. **用户体验优化**
   - 加载状态优化
   - 错误提示改善
   - 性能调优

### 关键技术挑战和解决方案

1. **性能优化**

   - Web Workers 处理编译
   - 虚拟滚动优化大文件
   - 代码分割和懒加载

2. **兼容性处理**

   - 浏览器 API 兼容
   - 移动端适配
   - 不同设备分辨率支持

3. **安全性考虑**
   - iframe 沙盒隔离
   - XSS 攻击防护
   - CSP 策略配置

### 预估开发时间表

- **总计：4-6 周**
- **1 人开发：6-8 周**
- **2 人团队：4-5 周**

这个设计文档提供了完整的 React Playground 实现方案，重点使用了 URL 压缩分享方式，避免了后端依赖，同时保证了功能完整性和用户体验。
