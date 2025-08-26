import type React from 'react';
import { useEffect, useRef, useState } from 'react';

interface Tab {
  id: string;
  name: string;
  isDirty?: boolean;
}

interface TabBarProps {
  tabs: Tab[];
  activeTabId: string;
  onTabSelect: (tabId: string) => void;
  onTabClose: (tabId: string) => void;
  onNewFile: (fileName: string) => void;
}

const TabBar: React.FC<TabBarProps> = ({ tabs, activeTabId, onTabSelect, onTabClose, onNewFile }) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isCreating && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isCreating]);

  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    onTabClose(tabId);
  };

  const handleNewFileKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && newFileName.trim()) {
      onNewFile(newFileName.trim());
      setNewFileName('');
      setIsCreating(false);
    } else if (e.key === 'Escape') {
      setNewFileName('');
      setIsCreating(false);
    }
  };

  const handleNewFileBlur = () => {
    if (newFileName.trim()) {
      onNewFile(newFileName.trim());
    }
    setNewFileName('');
    setIsCreating(false);
  };

  const getFileIcon = (fileName: string): string => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'tsx':
      case 'jsx':
        return '⚛️';
      case 'ts':
      case 'js':
        return '📄';
      case 'css':
        return '🎨';
      case 'json':
        return '{}';
      case 'html':
        return '🌐';
      case 'md':
        return '📝';
      default:
        return '📄';
    }
  };

  return (
    <div className="flex bg-gray-800 border-b border-gray-700">
      <div className="flex overflow-x-auto">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`
              group flex items-center gap-2 px-3 py-2 text-sm cursor-pointer
              border-r border-gray-700 min-w-[120px] max-w-[200px]
              hover:bg-gray-700 transition-colors
              ${activeTabId === tab.id ? 'bg-gray-700 text-white' : 'text-gray-400'}
            `}
            onClick={() => onTabSelect(tab.id)}
            title={tab.name}
          >
            <span className="flex-shrink-0">{getFileIcon(tab.name)}</span>
            <span className="flex-1 truncate">
              {tab.name}
              {tab.isDirty && <span className="ml-1 text-yellow-500">•</span>}
            </span>
            <button
              className="flex-shrink-0 p-0.5 rounded hover:bg-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => handleCloseTab(e, tab.id)}
              title="关闭"
            >
              ×
            </button>
          </div>
        ))}

        {/* 新建文件输入框 */}
        {isCreating && (
          <div className="flex items-center gap-2 px-3 py-2 text-sm border-r border-gray-700 min-w-[120px] max-w-[200px] bg-gray-700">
            <span className="flex-shrink-0">📄</span>
            <input
              ref={inputRef}
              type="text"
              value={newFileName}
              onChange={(e) => setNewFileName(e.target.value)}
              onBlur={handleNewFileBlur}
              onKeyDown={handleNewFileKeyDown}
              placeholder="文件名.tsx"
              className="flex-1 bg-transparent outline-none text-white placeholder-gray-400"
            />
          </div>
        )}
      </div>

      {/* 新建按钮 */}
      <button
        className="flex items-center justify-center w-10 h-10 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors flex-shrink-0"
        onClick={() => setIsCreating(true)}
        title="新建文件"
      >
        +
      </button>
    </div>
  );
};

export default TabBar;
