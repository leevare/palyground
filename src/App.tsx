import { useCallback, useState } from 'react';
import EditorPanel from './components/EditorPanel';
import Header from './components/Header';
import PreviewPanel from './components/PreviewPanel';
import ShareModal from './components/ShareModal';
import Sidebar from './components/Sidebar';
import SplitPane from './components/SplitPane';
import { usePlaygroundState } from './hooks/usePlaygroundState';
import type { PackageInfo } from './types/index.js';

function App() {
  const {
    rootFolder,
    activeFileId,
    fileContent,
    compiledCode,
    dependencies,
    consoleOutput,
    error,
    installedPackages,
    fileSystemManager,
    compilerService,
    packageManager,
    setActiveFileId,
    setFileContent,
    setCompiledCode,
    setDependencies,
    setConsoleOutput,
    setError,
    setRootFolderState,
    setInstalledPackages,
    findEntryFile,
    getCurrentLanguage,
  } = usePlaygroundState();

  const [showShareModal, setShowShareModal] = useState(false);

  // 文件选择处理
  const handleFileSelect = useCallback(
    (fileId: string) => {
      if (activeFileId) {
        fileSystemManager.updateFileContent(activeFileId, fileContent);
      }

      setActiveFileId(fileId);
      const content = fileSystemManager.getFileContent(fileId) || '';
      setFileContent(content);
      setError('');
    },
    [activeFileId, fileContent, fileSystemManager, setActiveFileId, setError, setFileContent],
  );

  // 编译和预览
  const compileAndPreview = useCallback(async () => {
    try {
      if (activeFileId) {
        fileSystemManager.updateFileContent(activeFileId, fileContent);
      }

      const files = fileSystemManager.getAllFiles();
      const compiledFiles = await compilerService.compileAllFiles(files);

      const entryFile = findEntryFile(files);
      if (!entryFile) {
        setError('未找到入口文件 (index.tsx 或 App.tsx)');
        return;
      }

      const { entryCode, modules, cssStyles } = compilerService.buildEntryCode(compiledFiles, entryFile.id, files);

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

      setCompiledCode(JSON.stringify({ entryCode, modules: Object.fromEntries(modules), cssStyles }));
      setDependencies(allDeps);
      setError('');
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : '编译失败';
      setError(errorMsg);
    }
  }, [
    activeFileId,
    fileContent,
    fileSystemManager,
    compilerService,
    findEntryFile,
    setCompiledCode,
    setDependencies,
    setError,
  ]);

  // 文件操作
  const handleFileCreate = useCallback(
    (parentId: string, name: string) => {
      const file = fileSystemManager.createFile(parentId, name);
      setActiveFileId(file.id);
      setFileContent('');
      setRootFolderState({ ...fileSystemManager.getRootFolder() });
    },
    [fileSystemManager, setActiveFileId, setFileContent, setRootFolderState],
  );

  const handleFolderCreate = useCallback(
    (parentId: string, name: string) => {
      fileSystemManager.createFolder(parentId, name);
      setRootFolderState({ ...fileSystemManager.getRootFolder() });
    },
    [fileSystemManager, setRootFolderState],
  );

  const handleNodeDelete = useCallback(
    (nodeId: string) => {
      fileSystemManager.deleteNode(nodeId);
      if (nodeId === activeFileId) {
        setActiveFileId('');
        setFileContent('');
      }
      setRootFolderState({ ...fileSystemManager.getRootFolder() });
    },
    [fileSystemManager, activeFileId, setActiveFileId, setFileContent, setRootFolderState],
  );

  const handleNodeRename = useCallback(
    (nodeId: string, newName: string) => {
      fileSystemManager.renameNode(nodeId, newName);
      setRootFolderState({ ...fileSystemManager.getRootFolder() });
    },
    [fileSystemManager, setRootFolderState],
  );

  // 包管理
  const handlePackageInstall = useCallback(
    (_packageInfo: PackageInfo) => {
      setInstalledPackages(packageManager.getInstalledPackages());
    },
    [packageManager, setInstalledPackages],
  );

  const handlePackageUninstall = useCallback(
    (_name: string) => {
      setInstalledPackages(packageManager.getInstalledPackages());
    },
    [packageManager, setInstalledPackages],
  );

  // 其他处理
  const getCurrentFileName = (): string => {
    if (!activeFileId) {
      return '';
    }
    const file = fileSystemManager.getAllFiles().get(activeFileId);
    return file ? file.name : '';
  };

  const getProjectState = () => ({
    id: 'current',
    name: 'React 实验项目',
    files: fileSystemManager.getAllFiles(),
    activeFile: activeFileId,
    rootFolder: fileSystemManager.getRootFolder(),
    dependencies,
  });

  return (
    <div className="app h-screen flex flex-col bg-gray-900 text-white">
      <Header onRun={compileAndPreview} onShare={() => setShowShareModal(true)} />

      <div className="flex-1 flex">
        <SplitPane split="vertical" minSize={200} defaultSize={300}>
          <Sidebar
            rootFolder={rootFolder}
            activeFileId={activeFileId}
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
            <EditorPanel
              activeFileId={activeFileId}
              fileName={getCurrentFileName()}
              fileContent={fileContent}
              language={getCurrentLanguage()}
              onChange={setFileContent}
            />

            <PreviewPanel
              compiledCode={compiledCode}
              dependencies={dependencies}
              error={error}
              consoleOutput={consoleOutput}
              onError={setError}
              onConsoleLog={(logs) => {
                const logString = logs.join(' ');
                setConsoleOutput((prev) => [...prev.slice(-49), logString]);
              }}
            />
          </SplitPane>
        </SplitPane>
      </div>

      {showShareModal && <ShareModal project={getProjectState()} onClose={() => setShowShareModal(false)} />}
    </div>
  );
}

export default App;
