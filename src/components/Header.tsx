import type React from 'react';
import ThemeToggle from './ThemeToggle';

interface HeaderProps {
  onRun: () => void;
  onShare: () => void;
}

const Header: React.FC<HeaderProps> = ({ onRun, onShare }) => {
  return (
    <header className="bg-gray-800 border-b border-gray-700 px-4 py-2">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-white">React 代码实验室</h1>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm text-white" onClick={onRun}>
            运行
          </button>
          <button className="px-3 py-1 bg-green-600 hover:bg-green-700 rounded text-sm text-white" onClick={onShare}>
            分享
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
