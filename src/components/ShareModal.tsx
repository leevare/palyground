import type React from 'react';
import { useState } from 'react';
import { URLShareService } from '../services/URLShareService.js';
import type { ProjectState } from '../types/index.js';

interface ShareModalProps {
  project: ProjectState;
  onClose: () => void;
}

const ShareModal: React.FC<ShareModalProps> = ({ project, onClose }) => {
  const [shareUrl, setShareUrl] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [stats, setStats] = useState<any>(null);
  const [copied, setCopied] = useState(false);

  const shareService = new URLShareService();

  const generateShareUrl = async () => {
    setIsGenerating(true);
    setError('');
    setCopied(false);

    try {
      const url = await shareService.createShare(project);
      setShareUrl(url);
      setStats(shareService.getShareStats(url));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_err) {
      // 旧浏览器的备用方案
      const textArea = document.createElement('textarea');
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (err) {
        console.error('复制到剪贴板失败:', err);
      }
      document.body.removeChild(textArea);
    }
  };

  const openInNewTab = () => {
    window.open(shareUrl, '_blank');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-lg max-w-md w-full border border-gray-700">
        {/* 标题栏 */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">分享您的项目</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            ×
          </button>
        </div>

        {/* 内容 */}
        <div className="p-4">
          {!shareUrl && !isGenerating && (
            <div className="text-center">
              <div className="text-6xl mb-4">🚀</div>
              <p className="text-gray-300 mb-4">为您的 React 代码生成分享链接</p>
              <button
                onClick={generateShareUrl}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded font-medium"
              >
                生成分享链接
              </button>
            </div>
          )}

          {isGenerating && (
            <div className="text-center py-8">
              <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-gray-300">正在生成分享链接...</p>
            </div>
          )}

          {error && (
            <div className="text-center">
              <div className="text-4xl mb-4">⚠️</div>
              <div className="bg-red-900/20 border border-red-500/50 rounded p-4 mb-4">
                <p className="text-red-400 font-medium mb-2">错误</p>
                <p className="text-red-300 text-sm">{error}</p>
              </div>
              <p className="text-gray-400 text-sm mb-4">请尝试删除不必要的文件或缩短代码来减小项目大小。</p>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={generateShareUrl}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded text-sm"
                >
                  重试
                </button>
                <button
                  onClick={onClose}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded text-sm"
                >
                  关闭
                </button>
              </div>
            </div>
          )}

          {shareUrl && (
            <div>
              <div className="text-center mb-4">
                <div className="text-4xl mb-2">✅</div>
                <p className="text-green-400 font-medium">分享链接已生成！</p>
              </div>

              {/* URL 展示 */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-300 mb-2">分享链接</label>
                <div className="flex rounded border border-gray-600 overflow-hidden">
                  <input
                    type="text"
                    value={shareUrl}
                    readOnly
                    className="flex-1 bg-gray-700 px-3 py-2 text-sm text-gray-300 focus:outline-none"
                  />
                  <button
                    onClick={copyToClipboard}
                    className={`px-3 py-2 text-sm font-medium transition-colors ${
                      copied ? 'bg-green-600 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {copied ? '✓ 已复制' : '复制'}
                  </button>
                </div>
              </div>

              {/* 统计信息 */}
              {stats && (
                <div className="grid grid-cols-2 gap-4 mb-4 text-center">
                  <div className="bg-gray-700 rounded p-3">
                    <div className="text-lg font-bold text-white">{stats.compressed}</div>
                    <div className="text-xs text-gray-400">URL 字符数</div>
                  </div>
                  <div className="bg-gray-700 rounded p-3">
                    <div className="text-lg font-bold text-white">{(stats.ratio * 100).toFixed(1)}%</div>
                    <div className="text-xs text-gray-400">压缩率</div>
                  </div>
                </div>
              )}

              {/* 操作按钮 */}
              <div className="flex gap-2">
                <button
                  onClick={openInNewTab}
                  className="flex-1 bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded text-sm font-medium"
                >
                  新标签页打开
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded text-sm font-medium"
                >
                  完成
                </button>
              </div>

              {/* 提示 */}
              <div className="mt-4 p-3 bg-blue-900/20 border border-blue-500/30 rounded">
                <p className="text-blue-300 text-xs">
                  💡 <strong>提示：</strong> 此链接包含您的完整项目，已压缩存储在URL中。
                  拥有此链接的任何人都可以查看和编辑您的代码。
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ShareModal;
