import type React from 'react';
import { createContext, useCallback, useContext, useState } from 'react';
import { CompilerService } from '../services/CompilerService';
import type { FileNode } from '../types';

interface CompilerContextType {
  compilerService: CompilerService;
  compiledCode: string;
  dependencies: Record<string, string>;
  error: string;
  consoleOutput: string[];
  compileFiles: (files: Map<string, FileNode>, entryFileId: string) => Promise<void>;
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
    async (files: Map<string, FileNode>, entryFileId: string) => {
      try {
        const compiledFiles = await compilerService.compileAllFiles(files);

        const entryFile = files.get(entryFileId);
        if (!entryFile) {
          throw new Error('入口文件不存在');
        }

        const { entryCode, modules, cssStyles } = compilerService.buildEntryCode(compiledFiles, entryFileId, files);

        const allDeps: Record<string, string> = {
          react: 'https://esm.sh/react@18',
          'react-dom/client': 'https://esm.sh/react-dom@18/client',
        };

        for (const result of compiledFiles.values()) {
          result.dependencies.forEach((dep) => {
            if (!allDeps[dep]) {
              allDeps[dep] = `https://esm.sh/${dep}`;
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
