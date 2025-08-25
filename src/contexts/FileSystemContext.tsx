import type React from 'react';
import { createContext, useCallback, useContext, useState } from 'react';
import { FileSystemManager } from '../services/FileSystemManager';
import type { FileNode } from '../types';

interface FileSystemContextType {
  fileSystemManager: FileSystemManager;
  rootFolder: FileNode;
  setRootFolder: (folder: FileNode) => void;
  createFile: (parentId: string, name: string) => FileNode;
  createFolder: (parentId: string, name: string) => FileNode;
  deleteNode: (nodeId: string) => void;
  renameNode: (nodeId: string, newName: string) => void;
  getFileContent: (fileId: string) => string | undefined;
  updateFileContent: (fileId: string, content: string) => void;
  getAllFiles: () => Map<string, FileNode>;
}

const FileSystemContext = createContext<FileSystemContextType | undefined>(undefined);

export const FileSystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [fileSystemManager] = useState(() => new FileSystemManager());
  const [rootFolder, setRootFolderState] = useState<FileNode>(fileSystemManager.getRootFolder());

  const setRootFolder = useCallback((folder: FileNode) => {
    setRootFolderState({ ...folder });
  }, []);

  const createFile = useCallback(
    (parentId: string, name: string) => {
      const file = fileSystemManager.createFile(parentId, name);
      setRootFolder(fileSystemManager.getRootFolder());
      return file;
    },
    [fileSystemManager, setRootFolder],
  );

  const createFolder = useCallback(
    (parentId: string, name: string) => {
      const folder = fileSystemManager.createFolder(parentId, name);
      setRootFolder(fileSystemManager.getRootFolder());
      return folder;
    },
    [fileSystemManager, setRootFolder],
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      fileSystemManager.deleteNode(nodeId);
      setRootFolder(fileSystemManager.getRootFolder());
    },
    [fileSystemManager, setRootFolder],
  );

  const renameNode = useCallback(
    (nodeId: string, newName: string) => {
      fileSystemManager.renameNode(nodeId, newName);
      setRootFolder(fileSystemManager.getRootFolder());
    },
    [fileSystemManager, setRootFolder],
  );

  const value: FileSystemContextType = {
    fileSystemManager,
    rootFolder,
    setRootFolder,
    createFile,
    createFolder,
    deleteNode,
    renameNode,
    getFileContent: fileSystemManager.getFileContent.bind(fileSystemManager),
    updateFileContent: fileSystemManager.updateFileContent.bind(fileSystemManager),
    getAllFiles: fileSystemManager.getAllFiles.bind(fileSystemManager),
  };

  return <FileSystemContext.Provider value={value}>{children}</FileSystemContext.Provider>;
};

export const useFileSystem = () => {
  const context = useContext(FileSystemContext);
  if (!context) {
    throw new Error('useFileSystem must be used within FileSystemProvider');
  }
  return context;
};
