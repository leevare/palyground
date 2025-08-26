import type React from 'react';
import { createContext, useCallback, useContext, useState } from 'react';
import { CompilerService } from '../services/CompilerService';
import type { FileNode, PackageInfo } from '../types';

interface CompilerContextType {
  compilerService: CompilerService;
  compiledCode: string;
  dependencies: Record<string, string>;
  error: string;
  consoleOutput: string[];
  compileFiles: (files: Map<string, FileNode>, entryFileId: string, installedPackages?: PackageInfo[]) => Promise<void>;
  clearError: () => void;
  addConsoleLog: (log: string) => void;
  clearConsole: () => void;
}

const CompilerContext = createContext<CompilerContextType | undefined>(undefined);

export const CompilerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [compilerService] = useState(() => new CompilerService());
  const [compiledCode, setCompiledCode] = useState<string>('');
  const [dependencies, setDependencies] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>('');
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);

  const compileFiles = useCallback(
    async (files: Map<string, FileNode>, entryFileId: string, installedPackages: PackageInfo[] = []) => {
      try {
        const compiledFiles = await compilerService.compileAllFiles(files);

        const entryFile = files.get(entryFileId);
        if (!entryFile) {
          throw new Error('入口文件不存在');
        }

        const { entryCode, modules, cssStyles } = compilerService.buildEntryCode(compiledFiles, entryFileId, files);

        // 构建依赖映射，完全依赖已安装包的CDN链接
        const allDeps: Record<string, string> = {};

        // 创建已安装包的映射，便于快速查找
        const installedPackageMap = new Map<string, PackageInfo>();
        installedPackages.forEach((pkg) => {
          installedPackageMap.set(pkg.name, pkg);
        });

        // 特殊处理react-dom/client路径
        if (installedPackageMap.has('react-dom')) {
          const reactDomPkg = installedPackageMap.get('react-dom')!;
          allDeps['react-dom/client'] = reactDomPkg.url.replace(/react-dom$/, 'react-dom/client');
        }

        for (const result of compiledFiles.values()) {
          result.dependencies.forEach((dep) => {
            if (!allDeps[dep]) {
              // 检查是否是已安装的包
              const installedPackage = installedPackageMap.get(dep);
              if (installedPackage) {
                allDeps[dep] = installedPackage.url;
              } else {
                // 如果没有找到已安装的包，使用默认CDN
                allDeps[dep] = `https://esm.sh/${dep}`;
                console.warn(`依赖包 "${dep}" 未安装，使用默认CDN`);
              }
            }
          });
        }

        setCompiledCode(
          JSON.stringify({
            entryCode,
            modules: Object.fromEntries(modules),
            cssStyles,
          }),
        );
        setDependencies(allDeps);
        setError('');
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : '编译失败';
        setError(errorMsg);
        console.error('编译错误:', err);
      }
    },
    [compilerService],
  );

  const clearError = useCallback(() => {
    setError('');
  }, []);

  const addConsoleLog = useCallback((log: string) => {
    setConsoleOutput((prev) => [...prev.slice(-49), log]);
  }, []);

  const clearConsole = useCallback(() => {
    setConsoleOutput([]);
  }, []);

  const value: CompilerContextType = {
    compilerService,
    compiledCode,
    dependencies,
    error,
    consoleOutput,
    compileFiles,
    clearError,
    addConsoleLog,
    clearConsole,
  };

  return <CompilerContext.Provider value={value}>{children}</CompilerContext.Provider>;
};

export const useCompiler = () => {
  const context = useContext(CompilerContext);
  if (!context) {
    throw new Error('useCompiler must be used within CompilerProvider');
  }
  return context;
};
