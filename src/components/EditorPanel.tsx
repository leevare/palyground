import type React from 'react';
import { useTabManager } from '../hooks/useTabManager';
import CodeEditor from './CodeEditor';
import TabBar from './TabBar';

const EditorPanel: React.FC = () => {
  const { tabs, activeTab, handleTabSwitch, handleTabClose, handleContentChange, handleNewFile } = useTabManager();

  return (
    <div className="flex flex-col h-full">
      {/* 标签栏 */}
      <TabBar
        tabs={tabs.map((tab) => ({
          id: tab.id,
          name: tab.name,
          isDirty: tab.isDirty,
        }))}
        activeTabId={activeTab?.id || ''}
        onTabSelect={handleTabSwitch}
        onTabClose={handleTabClose}
        onNewFile={handleNewFile}
      />

      {/* 编辑器 */}
      <div className="flex-1">
        {activeTab ? (
          <CodeEditor
            key={activeTab.id}
            value={activeTab.content}
            language={activeTab.language}
            onChange={handleContentChange}
            fileName={activeTab.name}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500">选择一个文件开始编辑</div>
        )}
      </div>
    </div>
  );
};

export default EditorPanel;
