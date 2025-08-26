import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [isPackagesPanelCollapsed, setIsPackagesPanelCollapsed] = useState(false);
  const [packagesPanelHeight, setPackagesPanelHeight] = useState(300);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // 拖拽调整包管理区域高度
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isResizing || !sidebarRef.current) return;

      const sidebarRect = sidebarRef.current.getBoundingClientRect();
      const newHeight = sidebarRect.bottom - e.clientY - 8; // 减去安全边距
      const minHeight = 150;
      const maxHeight = sidebarRect.height - 200;

      setPackagesPanelHeight(Math.min(maxHeight, Math.max(minHeight, newHeight)));
    },
    [isResizing],
  );

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'row-resize';
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
      };
    }
  }, [isResizing, handleMouseMove, handleMouseUp]);

  return (
    <div ref={sidebarRef} className="h-full bg-gray-800 flex flex-col">
      {/* 文件资源管理器 */}
      <div className="flex-1 min-h-0 overflow-hidden">
        <div className="px-3 py-2 text-sm font-medium text-gray-300 border-b border-gray-700">EXPLORER</div>
        <div className="h-full overflow-auto" style={{ paddingBottom: '8px' }}>
          <FileTree
            rootFolder={rootFolder}
            activeFileId={activeFileId}
            onFileSelect={onFileSelect}
            onFileCreate={onFileCreate}
            onFolderCreate={onFolderCreate}
            onNodeDelete={onNodeDelete}
            onNodeRename={onNodeRename}
          />
        </div>
      </div>

      {/* 包管理器区域 */}
      <div className="border-t border-gray-700" style={{ marginBottom: '8px' }}>
        {/* 拖拽手柄 */}
        <div
          className="h-1 bg-gray-700 hover:bg-gray-600 cursor-row-resize transition-colors"
          onMouseDown={handleMouseDown}
        />

        <button
          className="w-full px-3 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 flex items-center justify-between"
          onClick={() => setIsPackagesPanelCollapsed(!isPackagesPanelCollapsed)}
        >
          <span>NPM PACKAGES</span>
          <svg
            className={`w-4 h-4 transform transition-transform ${isPackagesPanelCollapsed ? '-rotate-90' : 'rotate-0'}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {!isPackagesPanelCollapsed && (
          <div style={{ height: `${packagesPanelHeight}px` }} className="overflow-hidden">
            <PackageManagerUI
              onPackageInstall={onPackageInstall}
              onPackageUninstall={onPackageUninstall}
              installedPackages={installedPackages}
              packageManager={packageManager}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
