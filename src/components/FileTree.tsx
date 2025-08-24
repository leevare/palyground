import type React from 'react';
import { useState } from 'react';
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
}) => {
  const [isExpanded, setIsExpanded] = useState(level < 2);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(node.name);
  const [showContextMenu, setShowContextMenu] = useState(false);

  const handleClick = () => {
    if (node.type === 'file') {
      onFileSelect(node.id);
    } else {
      setIsExpanded(!isExpanded);
    }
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
          flex items-center py-1 px-2 cursor-pointer hover:bg-gray-700/50 text-sm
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
          <div className="absolute z-10 mt-8 bg-gray-800 border border-gray-600 rounded shadow-lg py-1 text-xs">
            {node.type === 'folder' && (
              <>
                <button
                  className="block w-full text-left px-3 py-1 hover:bg-gray-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    const name = prompt('New file name:');
                    if (name) {
                      onFileCreate(node.id, name);
                    }
                    setShowContextMenu(false);
                  }}
                >
                  New File
                </button>
                <button
                  className="block w-full text-left px-3 py-1 hover:bg-gray-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    const name = prompt('New folder name:');
                    if (name) {
                      onFolderCreate(node.id, name);
                    }
                    setShowContextMenu(false);
                  }}
                >
                  New Folder
                </button>
              </>
            )}
            {node.id !== 'root' && (
              <>
                <button
                  className="block w-full text-left px-3 py-1 hover:bg-gray-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsEditing(true);
                    setShowContextMenu(false);
                  }}
                >
                  Rename
                </button>
                <button
                  className="block w-full text-left px-3 py-1 hover:bg-gray-700 text-red-400"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete ${node.name}?`)) {
                      onNodeDelete(node.id);
                    }
                    setShowContextMenu(false);
                  }}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {node.type === 'folder' && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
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
  return (
    <div className="file-tree bg-gray-800 text-gray-300 h-full overflow-auto">
      <div className="p-2 border-b border-gray-700">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Explorer</span>
          <div className="flex gap-1">
            <button
              className="p-1 hover:bg-gray-700 rounded"
              onClick={() => {
                const name = prompt('New file name:');
                if (name) {
                  onFileCreate('root', name);
                }
              }}
              title="New File"
            >
              📄
            </button>
            <button
              className="p-1 hover:bg-gray-700 rounded"
              onClick={() => {
                const name = prompt('New folder name:');
                if (name) {
                  onFolderCreate('root', name);
                }
              }}
              title="New Folder"
            >
              📁
            </button>
          </div>
        </div>
      </div>

      <div className="relative">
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
          />
        ))}
      </div>
    </div>
  );
};

export default FileTree;
