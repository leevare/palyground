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

  return {
    tabs,
    activeTabId,
    activeTab: getActiveTab(),
    handleFileSelect,
    handleTabClose,
    handleTabSwitch: switchTab,
    handleContentChange,
    saveCurrentTab,
    saveAllTabs,
  };
};
