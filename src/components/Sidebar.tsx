import type React from 'react';
import { useState } from 'react';
import type { FileNode, PackageInfo } from '../types/index.js';
import FileTree from './FileTree';
import PackageManagerUI from './PackageManagerUI';

interface SidebarProps {
  rootFolder: FileNode;
  activeFileId: string;
  installedPackages: PackageInfo[];
  packageManager: any;
  onFileSelect: (fileId: string) => void;
  onFileCreate: (parentId: string, name: string) => void;
  onFolderCreate: (parentId: string, name: string) => void;
  onNodeDelete: (nodeId: string) => void;
  onNodeRename: (nodeId: string, newName: string) => void;
  onPackageInstall: (packageInfo: PackageInfo) => void;
  onPackageUninstall: (name: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  rootFolder,
  activeFileId,
  installedPackages,
  packageManager,
  onFileSelect,
  onFileCreate,
  onFolderCreate,
  onNodeDelete,
  onNodeRename,
  onPackageInstall,
  onPackageUninstall,
}) => {
  const [activeTab, setActiveTab] = useState<'files' | 'packages'>('files');

  return (
    <div className="h-full bg-gray-800 flex flex-col">
      {/* 选项卡 */}
      <div className="flex border-b border-gray-700">
        <button
          className={`flex-1 px-3 py-2 text-sm ${
            activeTab === 'files'
              ? 'bg-gray-700 text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
          onClick={() => setActiveTab('files')}
        >
          文件
        </button>
        <button
          className={`flex-1 px-3 py-2 text-sm ${
            activeTab === 'packages'
              ? 'bg-gray-700 text-white border-b-2 border-blue-500'
              : 'text-gray-400 hover:text-white'
          }`}
          onClick={() => setActiveTab('packages')}
        >
          包管理
        </button>
      </div>

      {/* 内容 */}
      <div className="flex-1 overflow-hidden">
        {activeTab === 'files' && (
          <FileTree
            rootFolder={rootFolder}
            activeFileId={activeFileId}
            onFileSelect={onFileSelect}
            onFileCreate={onFileCreate}
            onFolderCreate={onFolderCreate}
            onNodeDelete={onNodeDelete}
            onNodeRename={onNodeRename}
          />
        )}

        {activeTab === 'packages' && (
          <PackageManagerUI
            onPackageInstall={onPackageInstall}
            onPackageUninstall={onPackageUninstall}
            installedPackages={installedPackages}
            packageManager={packageManager}
          />
        )}
      </div>
    </div>
  );
};

export default Sidebar;
