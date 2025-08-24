import type React from 'react';

interface ConsoleProps {
  error: string;
  consoleOutput: string[];
}

const Console: React.FC<ConsoleProps> = ({ error, consoleOutput }) => {
  return (
    <div className="h-32 bg-gray-900 border-t border-gray-700 flex flex-col">
      <div className="bg-gray-800 px-4 py-1 text-xs font-medium border-b border-gray-700 text-gray-300">
        控制台 {error && <span className="text-red-400 ml-2">错误</span>}
      </div>
      <div className="flex-1 overflow-auto p-2 font-mono text-xs">
        {error && <div className="text-red-400 mb-2 p-2 bg-red-900/20 rounded">错误: {error}</div>}
        {consoleOutput.map((log, index) => (
          <div key={index} className="text-gray-300 whitespace-pre-wrap">
            {log}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Console;
