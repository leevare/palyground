import { useCallback, useEffect, useState } from 'react';
import { CompilerService } from '../services/CompilerService.js';
import { FileSystemManager } from '../services/FileSystemManager.js';
import { PackageManager } from '../services/PackageManager.js';
import { URLShareService } from '../services/URLShareService.js';
import type { FileNode, PackageInfo } from '../types/index.js';

export const usePlaygroundState = () => {
  const [fileSystemManager] = useState(() => new FileSystemManager());
  const [compilerService] = useState(() => new CompilerService());
  const [packageManager] = useState(() => new PackageManager());
  const [shareService] = useState(() => new URLShareService());

  const [rootFolder, setRootFolderState] = useState<FileNode>(fileSystemManager.getRootFolder());
  const [activeFileId, setActiveFileId] = useState<string>('');
  const [fileContent, setFileContent] = useState<string>('');
  const [compiledCode, setCompiledCode] = useState<string>('');
  const [dependencies, setDependencies] = useState<Record<string, string>>({});
  const [consoleOutput, setConsoleOutput] = useState<string[]>([]);
  const [error, setError] = useState<string>('');
  const [installedPackages, setInstalledPackages] = useState<PackageInfo[]>([]);

  // 辅助函数
  const findFirstFile = useCallback((folder: FileNode): FileNode | null => {
    if (!folder.children) {
      return null;
    }

    for (const child of folder.children) {
      if (child.type === 'file' && (child.name.endsWith('.tsx') || child.name.endsWith('.ts'))) {
        return child;
      }
      if (child.type === 'folder') {
        const found = findFirstFile(child);
        if (found) {
          return found;
        }
      }
    }

    for (const child of folder.children) {
      if (child.type === 'file') {
        return child;
      }
    }

    return null;
  }, []);

  // 初始化时检查是否有分享的项目
  useEffect(() => {
    const loadSharedProject = async () => {
      try {
        const sharedProject = await shareService.loadShare();
        if (sharedProject) {
          // 加载分享的项目
          setRootFolderState(sharedProject.rootFolder);
          setActiveFileId(sharedProject.activeFile);
          const content = sharedProject.files.get(sharedProject.activeFile)?.content || '';
          setFileContent(content);
          setDependencies(sharedProject.dependencies);

          // 清除URL参数
          shareService.clearShareFromUrl();
          return;
        }
      } catch (error) {
        console.error('加载分享项目失败:', error);
      }

      // 默认选中第一个文件
      const firstFile = findFirstFile(rootFolder);
      if (firstFile) {
        setActiveFileId(firstFile.id);
        const content = fileSystemManager.getFileContent(firstFile.id) || '';
        setFileContent(content);
      }
    };

    loadSharedProject();
  }, [shareService, fileSystemManager, rootFolder, findFirstFile]);

  const findEntryFile = useCallback((files: Map<string, FileNode>): FileNode | null => {
    const priorities = ['index.tsx', 'App.tsx'];

    for (const priority of priorities) {
      for (const file of files.values()) {
        if (file.type === 'file' && file.name === priority) {
          return file;
        }
      }
    }

    for (const file of files.values()) {
      if (file.type === 'file' && file.name.endsWith('.tsx')) {
        return file;
      }
    }

    return null;
  }, []);

  const getCurrentLanguage = useCallback((): string => {
    if (!activeFileId) {
      return 'typescript';
    }
    const file = fileSystemManager.getAllFiles().get(activeFileId);
    if (!file) {
      return 'typescript';
    }

    const extension = file.name.split('.').pop()?.toLowerCase() || '';
    return extension;
  }, [activeFileId, fileSystemManager]);

  return {
    // 状态
    rootFolder,
    activeFileId,
    fileContent,
    compiledCode,
    dependencies,
    consoleOutput,
    error,
    installedPackages,

    // 服务
    fileSystemManager,
    compilerService,
    packageManager,
    shareService,

    // 状态更新函数
    setActiveFileId,
    setFileContent,
    setCompiledCode,
    setDependencies,
    setConsoleOutput,
    setError,
    setRootFolderState,
    setInstalledPackages,

    // 辅助函数
    findFirstFile,
    findEntryFile,
    getCurrentLanguage,
  };
};
