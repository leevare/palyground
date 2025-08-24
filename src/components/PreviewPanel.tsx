import type React from 'react';
import Console from './Console';
import Preview from './Preview';

interface PreviewPanelProps {
  compiledCode: string;
  dependencies: Record<string, string>;
  error: string;
  consoleOutput: string[];
  onError: (error: string) => void;
  onConsoleLog: (logs: any[]) => void;
}

const PreviewPanel: React.FC<PreviewPanelProps> = ({
  compiledCode,
  dependencies,
  error,
  consoleOutput,
  onError,
  onConsoleLog,
}) => {
  return (
    <div className="flex flex-col h-full">
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 text-sm text-gray-300">预览</div>

      <div className="flex-1 flex flex-col">
        {/* 预览区域 */}
        <div className="flex-1">
          {compiledCode ? (
            <Preview code={compiledCode} dependencies={dependencies} onError={onError} onConsoleLog={onConsoleLog} />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">点击"运行"查看预览</div>
          )}
        </div>

        {/* 控制台 */}
        <Console error={error} consoleOutput={consoleOutput} />
      </div>
    </div>
  );
};

export default PreviewPanel;
