import { useCallback, useEffect, useState } from 'react';
import EditorPanel from './components/EditorPanel';
import Header from './components/Header';
import PreviewPanel from './components/PreviewPanel';
import ShareModal from './components/ShareModal';
import Sidebar from './components/Sidebar';
import SplitPane from './components/SplitPane';
import { AppProviders } from './contexts/AppProviders';
import { useCompiler } from './contexts/CompilerContext';
import { useFileSystem } from './contexts/FileSystemContext';
import { useTabManager } from './hooks/useTabManager';
import { PackageManager } from './services/PackageManager';
import type { PackageInfo } from './types/index.js';

function AppContent() {
  const { rootFolder, getAllFiles, createFile, createFolder, deleteNode, renameNode } = useFileSystem();

  const { compiledCode, dependencies, error, consoleOutput, compileFiles, clearError, addConsoleLog } = useCompiler();

  const { handleFileSelect, saveAllTabs, tabs } = useTabManager();

  const [packageManager] = useState(() => new PackageManager());
  const [installedPackages, setInstalledPackages] = useState<PackageInfo[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);

  // 初始化默认包
  useEffect(() => {
    const initializeDefaultPackages = async () => {
      try {
        // 默认安装React包
        const reactPackage = await packageManager.installPackage('react', '18');
        const reactDomPackage = await packageManager.installPackage('react-dom', '18');

        setInstalledPackages(packageManager.getInstalledPackages());
        console.log('默认包安装完成:', [reactPackage, reactDomPackage]);
      } catch (error) {
        console.warn('默认包安装失败:', error);
      }
    };

    initializeDefaultPackages();
  }, [packageManager]);

  // 查找入口文件
  const findEntryFile = useCallback(() => {
    const files = getAllFiles();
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
  }, [getAllFiles]);

  // 自动打开默认文件
  useEffect(() => {
    // 如果没有打开任何标签，自动打开默认文件
    if (tabs.length === 0) {
      const defaultFile = findEntryFile();

      if (defaultFile) {
        // 延迟打开，确保编辑器已经初始化
        setTimeout(() => {
          handleFileSelect(defaultFile.id);
        }, 100);
      }
    }
  }, [tabs.length, findEntryFile, handleFileSelect]);

  // 编译和预览
  const compileAndPreview = useCallback(async () => {
    // 保存所有打开的文件
    saveAllTabs();

    const files = getAllFiles();
    const entryFile = findEntryFile();

    if (!entryFile) {
      clearError();
      return;
    }

    await compileFiles(files, entryFile.id, installedPackages);
  }, [getAllFiles, findEntryFile, compileFiles, saveAllTabs, clearError, installedPackages]);

  // 文件操作处理
  const handleFileCreate = useCallback(
    (parentId: string, name: string) => {
      const file = createFile(parentId, name);
      handleFileSelect(file.id);
    },
    [createFile, handleFileSelect],
  );

  const handleFolderCreate = useCallback(
    (parentId: string, name: string) => {
      createFolder(parentId, name);
    },
    [createFolder],
  );

  const handleNodeDelete = useCallback(
    (nodeId: string) => {
      deleteNode(nodeId);
    },
    [deleteNode],
  );

  const handleNodeRename = useCallback(
    (nodeId: string, newName: string) => {
      renameNode(nodeId, newName);
    },
    [renameNode],
  );

  // 包管理
  const handlePackageInstall = useCallback(
    (_packageInfo: PackageInfo) => {
      setInstalledPackages(packageManager.getInstalledPackages());
    },
    [packageManager],
  );

  const handlePackageUninstall = useCallback(
    (_name: string) => {
      setInstalledPackages(packageManager.getInstalledPackages());
    },
    [packageManager],
  );

  const getProjectState = () => ({
    id: 'current',
    name: 'React 实验项目',
    files: getAllFiles(),
    activeFile: '',
    rootFolder,
    dependencies,
  });

  return (
    <div className="app h-screen flex flex-col bg-gray-900 text-white">
      <Header onRun={compileAndPreview} onShare={() => setShowShareModal(true)} />

      <div className="flex-1 flex">
        <SplitPane split="vertical" minSize={200} defaultSize={300}>
          <Sidebar
            rootFolder={rootFolder}
            activeFileId=""
            installedPackages={installedPackages}
            packageManager={packageManager}
            onFileSelect={handleFileSelect}
            onFileCreate={handleFileCreate}
            onFolderCreate={handleFolderCreate}
            onNodeDelete={handleNodeDelete}
            onNodeRename={handleNodeRename}
            onPackageInstall={handlePackageInstall}
            onPackageUninstall={handlePackageUninstall}
          />

          <SplitPane split="vertical" minSize={300} defaultSize="60%">
            <EditorPanel />

            <PreviewPanel
              compiledCode={compiledCode}
              dependencies={dependencies}
              error={error}
              consoleOutput={consoleOutput}
              onError={clearError}
              onConsoleLog={(logs) => {
                const logString = logs.join(' ');
                addConsoleLog(logString);
              }}
            />
          </SplitPane>
        </SplitPane>
      </div>

      {showShareModal && <ShareModal project={getProjectState()} onClose={() => setShowShareModal(false)} />}
    </div>
  );
}

function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}

export default App;
