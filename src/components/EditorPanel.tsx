import type React from 'react';
import CodeEditor from './CodeEditor';

interface EditorPanelProps {
  activeFileId: string;
  fileName: string;
  fileContent: string;
  language: string;
  onChange: (content: string) => void;
}

const EditorPanel: React.FC<EditorPanelProps> = ({ activeFileId, fileName, fileContent, language, onChange }) => {
  return (
    <div className="flex flex-col h-full">
      {/* 编辑器标签 */}
      {activeFileId && (
        <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 text-sm text-gray-300">{fileName}</div>
      )}

      {/* 编辑器 */}
      <div className="flex-1">
        {activeFileId ? (
          <CodeEditor value={fileContent} language={language} onChange={onChange} fileName={fileName} />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500">选择一个文件开始编辑</div>
        )}
      </div>
    </div>
  );
};

export default EditorPanel;
