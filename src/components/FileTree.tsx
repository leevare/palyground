import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import type { FileNode } from '../types';

interface FileTreeProps {
  rootFolder: FileNode;
  activeFileId: string;
  onFileSelect: (fileId: string) => void;
  onFileCreate: (parentId: string, name: string) => void;
  onFolderCreate: (parentId: string, name: string) => void;
  onNodeDelete: (nodeId: string) => void;
  onNodeRename: (nodeId: string, newName: string) => void;
}

interface FileTreeNodeProps {
  node: FileNode;
  level: number;
  activeFileId: string;
  onFileSelect: (fileId: string) => void;
  onFileCreate: (parentId: string, name: string) => void;
  onFolderCreate: (parentId: string, name: string) => void;
  onNodeDelete: (nodeId: string) => void;
  onNodeRename: (nodeId: string, newName: string) => void;
  creatingFile?: { parentId: string; type: 'file' | 'folder' } | null;
  onCancelCreate?: () => void;
}

const FileTreeNode: React.FC<FileTreeNodeProps> = ({
  node,
  level,
  activeFileId,
  onFileSelect,
  onFileCreate,
  onFolderCreate,
  onNodeDelete,
  onNodeRename,
  creatingFile,
  onCancelCreate,
}) => {
  const [isExpanded, setIsExpanded] = useState(level < 2);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);
  const [showContextMenu, setShowContextMenu] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isCreatingInThisFolder = creatingFile && creatingFile.parentId === node.id;

  useEffect(() => {
    if (isCreatingInThisFolder && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreatingInThisFolder]);

  // 点击外部关闭菜单
  useEffect(() => {
    if (showContextMenu) {
      const handleClickOutside = () => {
        setShowContextMenu(false);
      };
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showContextMenu]);

  const handleClick = () => {
    if (node.type === 'file') {
      onFileSelect(node.id);
    } else {
      setIsExpanded(!isExpanded);
    }
    setShowContextMenu(false);
  };

  const handleRename = () => {
    if (editName.trim() && editName !== node.name) {
      onNodeRename(node.id, editName.trim());
    }
    setIsEditing(false);
    setShowContextMenu(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRename();
    } else if (e.key === 'Escape') {
      setEditName(node.name);
      setIsEditing(false);
      setShowContextMenu(false);
    }
  };

  const handleNewItemKeyDown = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Enter' && newItemName.trim()) {
      if (creatingFile?.type === 'file') {
        onFileCreate(node.id, newItemName.trim());
      } else if (creatingFile?.type === 'folder') {
        onFolderCreate(node.id, newItemName.trim());
      }
      setNewItemName('');
      onCancelCreate?.();
    } else if (e.key === 'Escape') {
      setNewItemName('');
      onCancelCreate?.();
    }
  };

  const handleNewItemBlur = () => {
    if (newItemName.trim()) {
      if (creatingFile?.type === 'file') {
        onFileCreate(node.id, newItemName.trim());
      } else if (creatingFile?.type === 'folder') {
        onFolderCreate(node.id, newItemName.trim());
      }
    }
    setNewItemName('');
    onCancelCreate?.();
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setShowContextMenu(!showContextMenu);
  };

  const getIcon = () => {
    if (node.type === 'folder') {
      return isExpanded ? '📁' : '📂';
    }

    const ext = node.name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'tsx':
      case 'ts':
        return '📄';
      case 'js':
      case 'jsx':
        return '📜';
      case 'css':
        return '🎨';
      case 'json':
        return '⚙️';
      case 'md':
        return '📝';
      default:
        return '📄';
    }
  };

  return (
    <div className="file-tree-node">
      <div
        className={`
          flex items-center py-1 px-2 cursor-pointer hover:bg-gray-700/50 text-sm relative
          ${node.type === 'file' && node.id === activeFileId ? 'bg-blue-600/30 text-blue-200' : 'text-gray-300'}
          ${level > 0 ? 'ml-4' : ''}
        `}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
      >
        {node.type === 'folder' && <span className="mr-1 text-gray-400">{isExpanded ? '▼' : '▶'}</span>}
        <span className="mr-2">{getIcon()}</span>

        {isEditing ? (
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={handleKeyDown}
            className="bg-gray-800 border border-gray-600 rounded px-1 py-0 text-sm min-w-0 flex-1"
          />
        ) : (
          <span className="truncate">{node.name}</span>
        )}

        {showContextMenu && (
          <div className="absolute z-10 mt-8 left-0 bg-gray-800 border border-gray-600 rounded shadow-lg py-1 text-xs min-w-32">
            {node.type === 'folder' && (
              <>
                <button
                  className="block w-full text-left px-3 py-1 hover:bg-gray-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(true);
                    setShowContextMenu(false);
                    onFileCreate(node.id, 'new-file.tsx');
                  }}
                >
                  新建文件
                </button>
                <button
                  className="block w-full text-left px-3 py-1 hover:bg-gray-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsExpanded(true);
                    setShowContextMenu(false);
                    onFolderCreate(node.id, 'new-folder');
                  }}
                >
                  新建文件夹
                </button>
              </>
            )}
            <button
              className="block w-full text-left px-3 py-1 hover:bg-gray-700"
              onClick={(e) => {
                e.stopPropagation();
                setIsEditing(true);
                setShowContextMenu(false);
              }}
            >
              重命名
            </button>
            <button
              className="block w-full text-left px-3 py-1 hover:bg-gray-700 text-red-400"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`确认删除 "${node.name}"?`)) {
                  onNodeDelete(node.id);
                }
                setShowContextMenu(false);
              }}
            >
              删除
            </button>
          </div>
        )}
      </div>

      {node.type === 'folder' && isExpanded && (
        <div>
          {/* 创建新项目的输入框 */}
          {isCreatingInThisFolder && (
            <div
              className="flex items-center py-1 px-2 text-sm text-gray-300"
              style={{ paddingLeft: `${(level + 1) * 16 + 8}px` }}
            >
              <span className="mr-2">{creatingFile.type === 'file' ? '📄' : '📂'}</span>
              <input
                ref={inputRef}
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                onBlur={handleNewItemBlur}
                onKeyDown={handleNewItemKeyDown}
                placeholder={creatingFile.type === 'file' ? '文件名' : '文件夹名'}
                className="bg-gray-800 border border-gray-600 rounded px-1 py-0 text-sm min-w-0 flex-1"
              />
            </div>
          )}

          {/* 子项目 */}
          {node.children?.map((child) => (
            <FileTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              activeFileId={activeFileId}
              onFileSelect={onFileSelect}
              onFileCreate={onFileCreate}
              onFolderCreate={onFolderCreate}
              onNodeDelete={onNodeDelete}
              onNodeRename={onNodeRename}
              creatingFile={creatingFile}
              onCancelCreate={onCancelCreate}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const FileTree: React.FC<FileTreeProps> = ({
  rootFolder,
  activeFileId,
  onFileSelect,
  onFileCreate,
  onFolderCreate,
  onNodeDelete,
  onNodeRename,
}) => {
  const [creatingFile, setCreatingFile] = useState<{ parentId: string; type: 'file' | 'folder' } | null>(null);

  const handleCancelCreate = () => {
    setCreatingFile(null);
  };

  return (
    <div className="file-tree p-2 h-full overflow-auto">
      {/* 根级别的新建按钮 */}
      <div className="flex gap-2 mb-2 pb-2 border-b border-gray-700">
        <button
          className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
          onClick={() => onFileCreate(rootFolder.id, 'new-file.tsx')}
        >
          <span>📄</span>
          新建文件
        </button>
        <button
          className="flex items-center gap-1 px-2 py-1 text-xs bg-gray-700 hover:bg-gray-600 rounded text-gray-300"
          onClick={() => onFolderCreate(rootFolder.id, 'new-folder')}
        >
          <span>📂</span>
          新建文件夹
        </button>
      </div>

      {/* root文件夹的子项 */}
      <div>
        {rootFolder.children?.map((child) => (
          <FileTreeNode
            key={child.id}
            node={child}
            level={0}
            activeFileId={activeFileId}
            onFileSelect={onFileSelect}
            onFileCreate={onFileCreate}
            onFolderCreate={onFolderCreate}
            onNodeDelete={onNodeDelete}
            onNodeRename={onNodeRename}
            creatingFile={creatingFile}
            onCancelCreate={handleCancelCreate}
          />
        ))}
      </div>
    </div>
  );
};

export default FileTree;
