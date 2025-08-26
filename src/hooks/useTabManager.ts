import { useCallback } from 'react';
import { useEditor } from '../contexts/EditorContext';
import { useFileSystem } from '../contexts/FileSystemContext';
import MonacoService from '../services/MonacoService';

export const useTabManager = () => {
  const { getFileContent, updateFileContent, getAllFiles, fileSystemManager } = useFileSystem();
  const { tabs, activeTabId, openFile, closeTab, switchTab, updateTabContent, getActiveTab, isFileOpen, saveTab } =
    useEditor();

  const getFileLanguage = useCallback((fileName: string): string => {
    const extension = fileName.split('.').pop()?.toLowerCase() || '';
    return extension;
  }, []);

  const handleFileSelect = useCallback(
    (fileId: string) => {
      // 如果文件已经打开，直接切换到该标签
      if (isFileOpen(fileId)) {
        switchTab(fileId);
        return;
      }

      // 获取文件信息
      const file = getAllFiles().get(fileId);
      if (!file || file.type !== 'file') {
        return;
      }

      // 获取文件内容
      const content = getFileContent(fileId) || '';
      const language = getFileLanguage(file.name);

      // 打开新标签
      openFile(fileId, file.name, content, language);
    },
    [getAllFiles, getFileContent, getFileLanguage, isFileOpen, openFile, switchTab],
  );

  const handleTabClose = useCallback(
    (tabId: string) => {
      // 如果标签有未保存的内容，先保存
      const tab = tabs.find((t) => t.id === tabId);
      if (tab?.isDirty) {
        updateFileContent(tabId, tab.content);
      }

      closeTab(tabId);
    },
    [tabs, updateFileContent, closeTab],
  );

  const handleContentChange = useCallback(
    (content: string) => {
      if (activeTabId) {
        updateTabContent(activeTabId, content);
      }
    },
    [activeTabId, updateTabContent],
  );

  const saveCurrentTab = useCallback(() => {
    const activeTab = getActiveTab();
    if (activeTab?.isDirty) {
      updateFileContent(activeTab.id, activeTab.content);
      saveTab(activeTab.id);

      // 同步到 Monaco
      const monacoService = MonacoService.getInstance();
      const files = getAllFiles();
      monacoService.syncFiles(files, fileSystemManager);
    }
  }, [getActiveTab, updateFileContent, saveTab, getAllFiles, fileSystemManager]);

  const saveAllTabs = useCallback(() => {
    tabs.forEach((tab) => {
      if (tab.isDirty) {
        updateFileContent(tab.id, tab.content);
        saveTab(tab.id);
      }
    });

    // 同步到 Monaco
    const monacoService = MonacoService.getInstance();
    const files = getAllFiles();
    monacoService.syncFiles(files, fileSystemManager);
  }, [tabs, updateFileContent, saveTab, getAllFiles, fileSystemManager]);

  // 查找src文件夹的辅助函数
  const findSrcFolder = useCallback((allFiles: Map<string, any>): string => {
    // 先查找名为src的文件夹
    const srcFolder = Array.from(allFiles.values()).find((file) => file.type === 'folder' && file.name === 'src');

    if (srcFolder) {
      return srcFolder.id;
    }

    // 如果没有src文件夹，返回根文件夹
    const rootFolder = Array.from(allFiles.values()).find((f) => f.type === 'folder');
    return rootFolder?.id || '';
  }, []);

  const handleNewFile = useCallback(
    (fileName: string) => {
      // 智能确定新文件的创建位置
      let targetFolderId: string;
      const allFiles = getAllFiles();

      if (activeTabId) {
        // 如果有活动的文件，获取该文件所在的文件夹
        const activeFile = allFiles.get(activeTabId);
        if (activeFile) {
          // 查找文件的父目录
          const parentFolder = Array.from(allFiles.values()).find(
            (file) => file.type === 'folder' && file.children?.some((child) => child.id === activeTabId),
          );
          targetFolderId = parentFolder ? parentFolder.id : findSrcFolder(allFiles);
        } else {
          targetFolderId = findSrcFolder(allFiles);
        }
      } else {
        // 没有活动文件时，默认在src目录创建
        targetFolderId = findSrcFolder(allFiles);
      }

      const newFile = fileSystemManager.createFile(targetFolderId, fileName);
      // 自动打开新建的文件
      handleFileSelect(newFile.id);
    },
    [activeTabId, getAllFiles, fileSystemManager, handleFileSelect, findSrcFolder],
  );

  return {
    tabs,
    activeTabId,
    activeTab: getActiveTab(),
    handleFileSelect,
    handleTabClose,
    handleTabSwitch: switchTab,
    handleContentChange,
    handleNewFile,
    saveCurrentTab,
    saveAllTabs,
  };
};
