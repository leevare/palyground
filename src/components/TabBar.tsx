import type React from 'react';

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
}

const TabBar: React.FC<TabBarProps> = ({ tabs, activeTabId, onTabSelect, onTabClose }) => {
  const handleCloseTab = (e: React.MouseEvent, tabId: string) => {
    e.stopPropagation();
    onTabClose(tabId);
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

  if (tabs.length === 0) {
    return null;
  }

  return (
    <div className="flex bg-gray-800 border-b border-gray-700 overflow-x-auto">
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
            x
          </button>
        </div>
      ))}
    </div>
  );
};

export default TabBar;
