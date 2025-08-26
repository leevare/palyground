import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(true); // 默认折叠
  const [consoleHeight, setConsoleHeight] = useState(200);
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // 拖拽调整控制台高度
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isResizing || !panelRef.current) return;

      const panelRect = panelRef.current.getBoundingClientRect();
      const newHeight = panelRect.bottom - e.clientY - 8; // 减去安全边距
      const minHeight = 100;
      const maxHeight = panelRect.height - 200; // 为预览区域预留空间

      setConsoleHeight(Math.min(maxHeight, Math.max(minHeight, newHeight)));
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
    <div ref={panelRef} className="flex flex-col h-full">
      <div className="bg-gray-800 border-b border-gray-700 px-4 py-2 text-sm text-gray-300">预览</div>

      <div className="flex-1 flex flex-col" style={{ paddingBottom: '8px' }}>
        {/* 预览区域 */}
        <div className="flex-1 overflow-hidden">
          {compiledCode ? (
            <Preview code={compiledCode} dependencies={dependencies} onError={onError} onConsoleLog={onConsoleLog} />
          ) : (
            <div className="h-full flex items-center justify-center text-gray-500">点击"运行"查看预览</div>
          )}
        </div>

        {/* 控制台区域 */}
        <div className="border-t border-gray-700">
          {/* 拖拽手柄 */}
          <div
            className="h-1 bg-gray-700 hover:bg-gray-600 cursor-row-resize transition-colors"
            onMouseDown={handleMouseDown}
          />

          <button
            className="w-full px-4 py-2 text-sm font-medium text-gray-300 hover:bg-gray-700 flex items-center justify-between"
            onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
          >
            <span>CONSOLE</span>
            <svg
              className={`w-4 h-4 transform transition-transform ${isConsoleCollapsed ? 'rotate-180' : 'rotate-0'}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {!isConsoleCollapsed && (
            <div style={{ height: `${consoleHeight}px` }} className="overflow-hidden">
              <Console error={error} consoleOutput={consoleOutput} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PreviewPanel;
