import type React from 'react';
import { createContext, useCallback, useContext, useState } from 'react';

interface EditorTab {
  id: string;
  name: string;
  content: string;
  language: string;
  isDirty: boolean;
}

interface EditorContextType {
  tabs: EditorTab[];
  activeTabId: string | null;
  openFile: (fileId: string, name: string, content: string, language: string) => void;
  closeTab: (tabId: string) => void;
  switchTab: (tabId: string) => void;
  updateTabContent: (tabId: string, content: string) => void;
  getActiveTab: () => EditorTab | undefined;
  isFileOpen: (fileId: string) => boolean;
  saveTab: (tabId: string) => void;
}

const EditorContext = createContext<EditorContextType | undefined>(undefined);

export const EditorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tabs, setTabs] = useState<EditorTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<string | null>(null);

  const openFile = useCallback((fileId: string, name: string, content: string, language: string) => {
    setTabs((prevTabs) => {
      const existingTab = prevTabs.find((tab) => tab.id === fileId);
      if (existingTab) {
        setActiveTabId(fileId);
        return prevTabs;
      }

      const newTab: EditorTab = {
        id: fileId,
        name,
        content,
        language,
        isDirty: false,
      };

      setActiveTabId(fileId);
      return [...prevTabs, newTab];
    });
  }, []);

  const closeTab = useCallback(
    (tabId: string) => {
      setTabs((prevTabs) => {
        const newTabs = prevTabs.filter((tab) => tab.id !== tabId);

        if (activeTabId === tabId && newTabs.length > 0) {
          const currentIndex = prevTabs.findIndex((tab) => tab.id === tabId);
          const nextIndex = Math.min(currentIndex, newTabs.length - 1);
          setActiveTabId(newTabs[nextIndex].id);
        } else if (newTabs.length === 0) {
          setActiveTabId(null);
        }

        return newTabs;
      });
    },
    [activeTabId],
  );

  const switchTab = useCallback(
    (tabId: string) => {
      if (tabs.find((tab) => tab.id === tabId)) {
        setActiveTabId(tabId);
      }
    },
    [tabs],
  );

  const updateTabContent = useCallback((tabId: string, content: string) => {
    setTabs((prevTabs) => prevTabs.map((tab) => (tab.id === tabId ? { ...tab, content, isDirty: true } : tab)));
  }, []);

  const saveTab = useCallback((tabId: string) => {
    setTabs((prevTabs) => prevTabs.map((tab) => (tab.id === tabId ? { ...tab, isDirty: false } : tab)));
  }, []);

  const getActiveTab = useCallback(() => {
    return tabs.find((tab) => tab.id === activeTabId);
  }, [tabs, activeTabId]);

  const isFileOpen = useCallback(
    (fileId: string) => {
      return tabs.some((tab) => tab.id === fileId);
    },
    [tabs],
  );

  const value: EditorContextType = {
    tabs,
    activeTabId,
    openFile,
    closeTab,
    switchTab,
    updateTabContent,
    getActiveTab,
    isFileOpen,
    saveTab,
  };

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
};

export const useEditor = () => {
  const context = useContext(EditorContext);
  if (!context) {
    throw new Error('useEditor must be used within EditorProvider');
  }
  return context;
};
