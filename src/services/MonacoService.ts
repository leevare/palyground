interface FileModel {
  uri: string;
  content: string;
  language: string;
}

class MonacoService {
  private static instance: MonacoService;
  private monaco: any = null;
  private fileModels = new Map<string, FileModel>();

  static getInstance(): MonacoService {
    if (!MonacoService.instance) {
      MonacoService.instance = new MonacoService();
    }
    return MonacoService.instance;
  }

  initialize(monacoInstance: any) {
    this.monaco = monacoInstance;
    this.setupTypeScriptDefaults();
  }

  private setupTypeScriptDefaults() {
    if (!this.monaco) return;

    // 配置 TypeScript 编译选项 - 优化模块解析
    this.monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: this.monaco.languages.typescript.ScriptTarget.Latest,
      allowNonTsExtensions: true,
      moduleResolution: this.monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: this.monaco.languages.typescript.ModuleKind.ESNext,
      noEmit: true,
      esModuleInterop: true,
      jsx: this.monaco.languages.typescript.JsxEmit.ReactJSX,
      allowJs: true,
      typeRoots: ['node_modules/@types'],
      skipLibCheck: true,
      strict: false,
      noImplicitAny: false,
      baseUrl: '.',
      paths: {
        './*': ['./*'],
        '../*': ['../*'],
        '/*': ['/*'],
      },
      allowSyntheticDefaultImports: true,
      resolveJsonModule: true,
      // 添加更多解析选项以支持虚拟文件系统
      forceConsistentCasingInFileNames: false,
      isolatedModules: true,
      allowUmdGlobalAccess: true,
      declaration: false,
      declarationMap: false,
      sourceMap: false,
      // 关键设置：允许任何模块解析
      noResolve: false,
    });

    // 配置诊断选项 - 减少不必要的错误
    this.monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      onlyVisible: false,
      // 禁用一些模块解析相关的诊断
      diagnosticCodesToIgnore: [2307, 2339], // 忽略找不到模块的错误
    });

    // 添加 React 类型定义
    this.addReactTypes();
  }

  private addReactTypes() {
    if (!this.monaco) return;

    const reactTypes = `
      declare module 'react' {
        export = React;
        export as namespace React;
        
        namespace React {
          // Core types
          type ReactText = string | number;
          type ReactChild = ReactElement | ReactText;
          type ReactNode = ReactChild | ReactFragment | ReactPortal | boolean | null | undefined;
          type Key = string | number;
          
          interface ReactElement<P = any, T extends string | JSXElementConstructor<any> = string | JSXElementConstructor<any>> {
            type: T;
            props: P;
            key: Key | null;
          }
          
          interface ReactFragment {
            [key: number]: ReactNode;
          }
          
          interface ReactPortal {
            key: Key | null;
            children: ReactNode;
          }
          
          type JSXElementConstructor<P> = 
            | ((props: P) => ReactElement<any, any> | null)
            | (new (props: P) => Component<P, any>);
            
          // Function Component
          interface FunctionComponent<P = {}> {
            (props: P & { children?: ReactNode }): ReactElement<any, any> | null;
            propTypes?: any;
            contextTypes?: any;
            defaultProps?: Partial<P>;
            displayName?: string;
          }
          type FC<P = {}> = FunctionComponent<P>;
          
          // Class Component
          interface Component<P = {}, S = {}, SS = any> {
            constructor(props: P);
            setState<K extends keyof S>(
              state: ((prevState: Readonly<S>, props: Readonly<P>) => (Pick<S, K> | S | null)) | (Pick<S, K> | S | null),
              callback?: () => void
            ): void;
            render(): ReactNode;
            props: Readonly<P> & Readonly<{ children?: ReactNode }>;
            state: Readonly<S>;
          }
          
          class Component<P, S> {
            constructor(props: P);
            setState<K extends keyof S>(
              state: ((prevState: Readonly<S>, props: Readonly<P>) => (Pick<S, K> | S | null)) | (Pick<S, K> | S | null),
              callback?: () => void
            ): void;
            render(): ReactNode;
            props: Readonly<P> & Readonly<{ children?: ReactNode }>;
            state: Readonly<S>;
          }
          
          // Core React functions
          function createElement<P extends {}>(
            type: FunctionComponent<P>,
            props?: Attributes & P | null,
            ...children: ReactNode[]
          ): FunctionComponentElement<P>;
          function createElement<P extends {}>(
            type: string,
            props?: ClassAttributes<P> & P | null,
            ...children: ReactNode[]
          ): DOMElement<P, any>;
          function createElement(
            type: string,
            props?: any,
            ...children: ReactNode[]
          ): ReactElement<any, any>;
          
          interface Attributes {
            key?: Key | null;
          }
          
          interface ClassAttributes<T> extends Attributes {
            ref?: any;
          }
          
          interface DOMElement<P, T extends Element> extends ReactElement<P, string> {
            ref: any;
          }
          
          interface FunctionComponentElement<P> extends ReactElement<P, FunctionComponent<P>> {
            ref?: any;
          }
          
          // Hooks
          function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void];
          function useEffect(effect: () => void | (() => void), deps?: any[]): void;
          function useCallback<T extends (...args: any[]) => any>(callback: T, deps: any[]): T;
          function useMemo<T>(factory: () => T, deps: any[]): T;
          function useRef<T>(initialValue: T): { current: T };
          function useRef<T>(initialValue: T | null): { current: T | null };
          function useRef<T = undefined>(): { current: T | undefined };
          function useContext<T>(context: Context<T>): T;
          function useReducer<R extends any>(reducer: R, initialState: any): any;
          
          interface Context<T> {
            Provider: Provider<T>;
            Consumer: Consumer<T>;
          }
          
          interface Provider<T> {
            (props: { value: T; children?: ReactNode }): ReactElement<any, any> | null;
          }
          
          interface Consumer<T> {
            (props: { children: (value: T) => ReactNode }): ReactElement<any, any> | null;
          }
        }
      }
      
      declare module 'react/jsx-runtime' {
        export function jsx(type: any, props: any, key?: any): any;
        export function jsxs(type: any, props: any, key?: any): any;
        export function Fragment(props: { children?: any }): any;
      }
      
      declare module 'react-dom/client' {
        import { ReactNode } from 'react';
        
        interface Root {
          render(children: ReactNode): void;
          unmount(): void;
        }
        
        function createRoot(container: Element | DocumentFragment): Root;
        export { createRoot };
      }
    `;

    this.monaco.languages.typescript.typescriptDefaults.addExtraLib(reactTypes, 'node_modules/@types/react/index.d.ts');
  }

  // 同步虚拟文件系统到 Monaco
  syncFiles(files: Map<string, any>, fileSystemManager: any) {
    if (!this.monaco) return;

    const currentModels = new Set(Array.from(this.fileModels.keys()));

    // 先为所有文件创建模型
    for (const [fileId, file] of files) {
      if (file.type === 'file') {
        // 获取文件的完整路径
        const filePath = fileSystemManager.getFilePath(fileId);
        const uri = this.getFileUri(filePath);
        const language = this.getLanguageFromFileName(file.name);

        // 如果文件模型不存在，创建新的
        if (!this.fileModels.has(fileId)) {
          this.createFileModel(fileId, uri, file.content || '', language, filePath);
        } else {
          // 更新现有模型
          this.updateFileModel(fileId, file.content || '');
        }

        currentModels.delete(fileId);
      }
    }

    // 删除不再存在的文件模型
    for (const obsoleteFileId of currentModels) {
      this.removeFileModel(obsoleteFileId);
    }

    // 创建模块解析映射
    this.createComprehensiveModuleMapping(files, fileSystemManager);
  }

  // 创建全面的模块解析映射
  private createComprehensiveModuleMapping(files: Map<string, any>, fileSystemManager: any) {
    if (!this.monaco) return;

    // 清除之前的模块声明，但保留 React 类型
    const currentLibs = this.monaco.languages.typescript.typescriptDefaults.getExtraLibs();
    const reactLibs = Object.entries(currentLibs).filter(([path]) => path.includes('react') || path.includes('@types'));

    this.monaco.languages.typescript.typescriptDefaults.setExtraLibs({});

    // 重新添加保留的库
    reactLibs.forEach(([path, content]) => {
      this.monaco.languages.typescript.typescriptDefaults.addExtraLib(content, path);
    });

    // 重新添加 React 类型以防万一
    this.addReactTypes();

    let moduleDeclarations = '';
    const fileMap = new Map<string, any>();
    const filesByDirectory = new Map<string, any[]>();

    // 建立文件路径映射和目录映射
    for (const [fileId, file] of files) {
      if (file.type === 'file' && this.isScriptFile(file.name)) {
        const filePath = fileSystemManager.getFilePath(fileId);
        const directory = this.getDirectoryPath(filePath) || 'root';

        fileMap.set(filePath, { fileId, file, filePath, directory });

        if (!filesByDirectory.has(directory)) {
          filesByDirectory.set(directory, []);
        }
        filesByDirectory.get(directory)!.push({ fileId, file, filePath });
      }
    }

    // 为每个目录创建上下文相关的模块声明
    for (const [, dirFiles] of filesByDirectory) {
      // 为该目录中的每个文件创建声明
      for (const { filePath: currentPath } of dirFiles) {
        // 为同目录中的其他文件创建相对导入声明
        for (const { file: targetFile, filePath: targetPath } of dirFiles) {
          if (currentPath !== targetPath) {
            const targetBaseName = targetFile.name.replace(/\.(tsx?|jsx?)$/, '');
            const targetExportType = this.getExportType(targetFile.name);

            // 创建从当前文件到目标文件的相对导入声明
            moduleDeclarations += this.createContextualModuleDeclaration(
              currentPath,
              targetBaseName,
              targetFile.name,
              targetExportType,
            );
          }
        }
      }
    }

    // 添加全局模块声明
    for (const [, fileInfo] of fileMap) {
      const { file } = fileInfo;
      const baseName = file.name.replace(/\.(tsx?|jsx?)$/, '');
      const exportType = this.getExportType(file.name);

      // 全局声明（从任何位置都可以访问）
      moduleDeclarations += `
declare module "./${baseName}" {
  const defaultExport: ${exportType};
  export = defaultExport;
  export default defaultExport;
}

declare module "./${file.name}" {
  const defaultExport: ${exportType};
  export = defaultExport;
  export default defaultExport;
}
`;
    }

    if (moduleDeclarations) {
      this.monaco.languages.typescript.typescriptDefaults.addExtraLib(
        moduleDeclarations,
        'file:///virtual-modules.d.ts',
      );
    }
  }

  private createContextualModuleDeclaration(
    currentFilePath: string,
    targetBaseName: string,
    targetFileName: string,
    targetExportType: string,
  ): string {
    return `
// 从 ${currentFilePath} 导入
declare module "./${targetBaseName}" {
  const defaultExport: ${targetExportType};
  export = defaultExport;
  export default defaultExport;
}

declare module "./${targetFileName}" {
  const defaultExport: ${targetExportType};
  export = defaultExport;
  export default defaultExport;
}
`;
  }

  private isScriptFile(fileName: string): boolean {
    return /\.(tsx?|jsx?)$/.test(fileName);
  }

  private getExportType(fileName: string): string {
    return fileName.endsWith('.tsx') || fileName.endsWith('.jsx') ? 'React.ComponentType<any>' : 'any';
  }

  private getDirectoryPath(filePath: string): string {
    const lastSlash = filePath.lastIndexOf('/');
    return lastSlash > 0 ? filePath.substring(0, lastSlash) : '';
  }

  private getFileUri(filePath: string): string {
    // 确保路径是规范化的
    let normalizedPath = filePath;

    // 如果路径为空，返回默认
    if (!normalizedPath) {
      return 'file:///untitled.tsx';
    }

    // 移除开头的斜杠，Monaco 需要相对路径
    if (normalizedPath.startsWith('/')) {
      normalizedPath = normalizedPath.substring(1);
    }

    // 确保路径以 file:/// 开头，Monaco 需要这个格式
    return `file:///${normalizedPath}`;
  }

  private getLanguageFromFileName(fileName: string): string {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'tsx':
      case 'ts':
        return 'typescript';
      case 'jsx':
      case 'js':
        return 'javascript';
      case 'css':
        return 'css';
      case 'json':
        return 'json';
      case 'html':
        return 'html';
      case 'md':
        return 'markdown';
      default:
        return 'typescript';
    }
  }

  private createFileModel(fileId: string, uri: string, content: string, language: string, filePath?: string) {
    if (!this.monaco) return;

    try {
      const monacoUri = this.monaco.Uri.parse(uri);

      // 检查是否已存在相同 URI 的模型
      const existingModel = this.monaco.editor.getModel(monacoUri);
      if (existingModel) {
        existingModel.dispose();
      }

      // 创建新模型
      this.monaco.editor.createModel(content, language, monacoUri);

      this.fileModels.set(fileId, { uri, content, language });

      // 对于 TypeScript/JavaScript 文件，添加到语言服务
      if ((language === 'typescript' || language === 'javascript') && filePath) {
        // 使用文件路径作为库名
        this.monaco.languages.typescript.typescriptDefaults.addExtraLib(content, `file:///${filePath}`);
      }
    } catch (error) {
      console.error(`❌ 创建文件模型失败: ${uri}`, error);
    }
  }

  private updateFileModel(fileId: string, content: string) {
    if (!this.monaco) return;

    const fileModel = this.fileModels.get(fileId);
    if (!fileModel) return;

    try {
      const monacoUri = this.monaco.Uri.parse(fileModel.uri);
      const model = this.monaco.editor.getModel(monacoUri);

      if (model && model.getValue() !== content) {
        model.setValue(content);
        this.fileModels.set(fileId, { ...fileModel, content });

        // 更新语言服务中的库
        if (fileModel.language === 'typescript' || fileModel.language === 'javascript') {
          this.monaco.languages.typescript.typescriptDefaults.addExtraLib(content, fileModel.uri);
        }
      }
    } catch (error) {
      console.error(`❌ 更新文件模型失败: ${fileModel.uri}`, error);
    }
  }

  private removeFileModel(fileId: string) {
    if (!this.monaco) return;

    const fileModel = this.fileModels.get(fileId);
    if (!fileModel) return;

    try {
      const monacoUri = this.monaco.Uri.parse(fileModel.uri);
      const model = this.monaco.editor.getModel(monacoUri);

      if (model) {
        model.dispose();
      }

      this.fileModels.delete(fileId);
    } catch (error) {
      console.error(`删除文件模型失败: ${fileModel.uri}`, error);
    }
  }

  // 添加包类型定义
  addPackageTypes(packageName: string, typeDefinition: string) {
    if (!this.monaco) return;

    const uri = `node_modules/@types/${packageName}/index.d.ts`;
    this.monaco.languages.typescript.typescriptDefaults.addExtraLib(typeDefinition, uri);
  }

  // 获取文件的完整路径，用于模块解析
  getFilePath(fileName: string, currentDir = ''): string {
    if (fileName.startsWith('./') || fileName.startsWith('../')) {
      // 相对路径解析
      const parts = currentDir.split('/').filter(Boolean);
      const fileParts = fileName.split('/').filter(Boolean);

      for (const part of fileParts) {
        if (part === '..') {
          parts.pop();
        } else if (part !== '.') {
          parts.push(part);
        }
      }

      return `/${parts.join('/')}`;
    } else if (fileName.startsWith('/')) {
      // 绝对路径
      return fileName;
    } else {
      // 模块路径（如 'react'）
      return fileName;
    }
  }
}

export default MonacoService;
