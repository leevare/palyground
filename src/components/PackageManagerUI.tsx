import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { PackageInfo } from '../types/index.js';

// 版本选择器组件
interface VersionSelectorProps {
  packageName: string;
  currentVersion?: string;
  onVersionSelect: (version: string) => void;
}

const VersionSelector: React.FC<VersionSelectorProps> = ({ packageName, currentVersion, onVersionSelect }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [allVersions, setAllVersions] = useState<string[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const VERSIONS_PER_PAGE = 10;

  const fetchVersions = useCallback(async () => {
    if (loading || allVersions.length > 0) return;

    setLoading(true);
    try {
      const response = await fetch(`https://registry.npmjs.org/${packageName}`);
      const data = await response.json();
      const versionList = Object.keys(data.versions).reverse(); // 最新版本在前
      setAllVersions(versionList);
    } catch (error) {
      console.error(`Failed to fetch versions for ${packageName}:`, error);
    } finally {
      setLoading(false);
    }
  }, [packageName, loading, allVersions.length]);

  useEffect(() => {
    if (isOpen && allVersions.length === 0) {
      fetchVersions();
    }
  }, [isOpen, fetchVersions, allVersions.length]);

  useEffect(() => {
    // 点击外部关闭下拉框
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const filteredVersions = searchTerm ? allVersions.filter((version) => version.includes(searchTerm)) : allVersions;

  const displayedVersions = filteredVersions.slice(0, page * VERSIONS_PER_PAGE);
  const hasMore = displayedVersions.length < filteredVersions.length;

  const handleLoadMore = () => {
    setPage((prev) => prev + 1);
  };

  const handleVersionSelect = (version: string) => {
    onVersionSelect(version);
    setIsOpen(false);
  };

  const selectedVersion = currentVersion || '选择版本';

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        className="bg-gray-600 border border-gray-500 rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-blue-500 flex-1 min-w-0 w-full text-left flex items-center justify-between"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="truncate">v{selectedVersion}</span>
        <span className={`ml-1 transition-transform ${isOpen ? 'rotate-180' : 'rotate-0'}`}>▼</span>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 z-50 bg-gray-700 border border-gray-500 rounded mt-1 shadow-lg max-h-64 overflow-hidden">
          <div className="p-2 border-b border-gray-600">
            <input
              type="text"
              placeholder="搜索版本..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              className="w-full bg-gray-600 border border-gray-500 rounded px-2 py-1 text-xs text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="overflow-y-auto max-h-48">
            {loading && displayedVersions.length === 0 ? (
              <div className="p-2 text-xs text-gray-400 text-center">加载中...</div>
            ) : displayedVersions.length === 0 ? (
              <div className="p-2 text-xs text-gray-400 text-center">未找到版本</div>
            ) : (
              <>
                {displayedVersions.map((version) => (
                  <button
                    key={version}
                    className={`w-full text-left px-2 py-1 text-xs hover:bg-gray-600 ${
                      version === currentVersion ? 'bg-blue-600 text-white' : 'text-gray-300'
                    }`}
                    onClick={() => handleVersionSelect(version)}
                  >
                    v{version}
                    {version === currentVersion && ' (current)'}
                  </button>
                ))}

                {hasMore && (
                  <button
                    className="w-full text-left px-2 py-1 text-xs text-blue-400 hover:bg-gray-600"
                    onClick={handleLoadMore}
                  >
                    加载更多...
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface PackageManagerUIProps {
  onPackageInstall: (packageInfo: PackageInfo) => void;
  onPackageUninstall: (name: string) => void;
  installedPackages: PackageInfo[];
  packageManager: any; // 我们稍后会传入PackageManager实例
}

interface SearchResult {
  name: string;
  description: string;
  version: string;
  keywords: string[];
  originalName?: string; // 用于版本搜索时保存原始包名
}

// 防抖Hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

const PackageManagerUI: React.FC<PackageManagerUIProps> = ({
  onPackageInstall,
  onPackageUninstall,
  installedPackages,
  packageManager,
}) => {
  const [activeTab, setActiveTab] = useState<'installed' | 'search'>('installed');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isInstalling, setIsInstalling] = useState<string | null>(null);
  const [selectedPackageVersions, setSelectedPackageVersions] = useState<Record<string, string>>({});

  // 使用防抖搜索
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  // 执行搜索
  const performSearch = useCallback(
    async (query: string) => {
      if (!query.trim() || !packageManager) {
        return;
      }

      setIsSearching(true);
      try {
        // 解析查询字符串，检查是否包含版本信息
        const [packageName, versionQuery] = query.includes('@') ? query.split('@') : [query, ''];

        // 先搜索包
        const results = await packageManager.searchPackages(packageName);

        // 如果有版本查询，需要为匹配的包获取版本信息并过滤
        if (versionQuery && results.length > 0) {
          const filteredResults = [];

          for (const pkg of results) {
            try {
              const response = await fetch(`https://registry.npmjs.org/${pkg.name}`);
              const data = await response.json();
              const allVersions = Object.keys(data.versions).reverse(); // 最新版本在前

              // 根据版本查询过滤版本
              let matchingVersions: string[] = [];

              if (versionQuery.includes('.')) {
                // 具体版本号搜索，如 react@17.0.2
                matchingVersions = allVersions.filter((v) => v.includes(versionQuery));
              } else {
                // 主版本号搜索，如 react@17
                matchingVersions = allVersions.filter((v) => v.startsWith(`${versionQuery}.`));
              }

              // 为每个匹配的版本创建一个结果项
              if (matchingVersions.length > 0) {
                for (const version of matchingVersions.slice(0, 5)) {
                  // 限制每个包最多显示5个版本
                  filteredResults.push({
                    ...pkg,
                    version,
                    name: `${pkg.name}@${version}`, // 显示完整的包名@版本
                    originalName: pkg.name, // 保存原始包名用于安装
                  });
                }
              }
            } catch (error) {
              console.error(`Failed to fetch versions for ${pkg.name}:`, error);
              // 如果获取版本失败，仍然显示原始包
              filteredResults.push(pkg);
            }
          }

          setSearchResults(filteredResults);
        } else {
          setSearchResults(results);
        }
      } catch (error) {
        console.error('Search failed:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    },
    [packageManager],
  );

  // 当搜索查询改变时执行搜索
  React.useEffect(() => {
    if (debouncedSearchQuery) {
      performSearch(debouncedSearchQuery);
    } else {
      setSearchResults([]);
    }
  }, [debouncedSearchQuery, performSearch]);

  // 安装包
  const handleInstall = async (name: string, version?: string) => {
    if (!packageManager) {
      return;
    }

    const packageKey = `${name}${version ? `@${version}` : ''}`;
    setIsInstalling(packageKey);

    try {
      const packageInfo = await packageManager.installPackage(name, version);
      onPackageInstall(packageInfo);
    } catch (error) {
      alert(`Installation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsInstalling(null);
    }
  };

  // 卸载包
  const handleUninstall = (name: string) => {
    if (!packageManager) {
      return;
    }

    if (confirm(`确定要卸载 ${name} 吗？`)) {
      packageManager.uninstallPackage(name);
      onPackageUninstall(name);
    }
  };

  // 获取包的图标
  const getPackageIcon = (name: string): string => {
    if (name.includes('react')) {
      return '⚛️';
    }
    if (name.includes('vue')) {
      return '💚';
    }
    if (name.includes('lodash') || name.includes('utility')) {
      return '🔧';
    }
    if (name.includes('axios') || name.includes('fetch')) {
      return '🌐';
    }
    if (name.includes('moment') || name.includes('date')) {
      return '📅';
    }
    if (name.includes('chart') || name.includes('graph')) {
      return '📊';
    }
    if (name.includes('ui') || name.includes('component')) {
      return '🎨';
    }
    return '📦';
  };

  const popularPackages = [
    { name: 'lodash', description: 'A modern JavaScript utility library' },
    { name: 'axios', description: 'Promise based HTTP client' },
    { name: 'date-fns', description: 'Modern JavaScript date utility library' },
    { name: 'uuid', description: 'Generate RFC-compliant UUIDs' },
    { name: 'classnames', description: 'A simple utility for conditionally joining classNames' },
  ];

  return (
    <div className="package-manager h-full bg-gray-800 text-gray-300 flex flex-col">
      {/* 精简的标签页 */}
      <div className="p-2 border-b border-gray-700">
        <div className="flex rounded border border-gray-600 overflow-hidden">
          <button
            className={`flex-1 px-2 py-1 text-xs ${
              activeTab === 'installed' ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
            }`}
            onClick={() => setActiveTab('installed')}
          >
            已安装 ({installedPackages.length})
          </button>
          <button
            className={`flex-1 px-2 py-1 text-xs ${
              activeTab === 'search' ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
            }`}
            onClick={() => setActiveTab('search')}
          >
            搜索
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === 'installed' && (
          <div className="p-2">
            {installedPackages.length === 0 ? (
              <div className="text-center text-gray-500 text-sm py-4">暂无已安装的包</div>
            ) : (
              installedPackages.map((pkg) => (
                <div key={pkg.name} className="flex items-center justify-between p-2 hover:bg-gray-700 rounded">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="text-lg">{getPackageIcon(pkg.name)}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{pkg.name}</div>
                      <div className="text-xs text-gray-400 truncate">v{pkg.version}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleUninstall(pkg.name)}
                    className="px-2 py-1 bg-red-600 hover:bg-red-700 text-xs rounded flex-shrink-0"
                    title="卸载"
                  >
                    ×
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'search' && (
          <div className="h-full flex flex-col">
            <div className="p-2 border-b border-gray-700">
              <div className="relative">
                <input
                  type="text"
                  placeholder="搜索 npm 包... (支持版本搜索，如: react@17)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500"
                />
                {isSearching && (
                  <div className="absolute right-2 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin w-3 h-3 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              {!searchQuery && (
                <div className="p-2">
                  <div className="text-xs font-medium text-gray-400 mb-2">搜索示例</div>
                  <div className="text-xs text-gray-500 mb-3 space-y-1">
                    <div>
                      • <code className="bg-gray-700 px-1 rounded">react</code> - 搜索react包
                    </div>
                    <div>
                      • <code className="bg-gray-700 px-1 rounded">react@17</code> - 搜索react的17.x版本
                    </div>
                    <div>
                      • <code className="bg-gray-700 px-1 rounded">react@17.0.2</code> - 搜索包含17.0.2的版本
                    </div>
                  </div>
                  <div className="text-xs font-medium text-gray-400 mb-2">热门包</div>
                  {popularPackages.map((pkg) => (
                    <div key={pkg.name} className="flex items-center justify-between p-2 hover:bg-gray-700 rounded">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-lg">{getPackageIcon(pkg.name)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">{pkg.name}</div>
                          <div className="text-xs text-gray-400 truncate">{pkg.description}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleInstall(pkg.name)}
                        disabled={isInstalling === pkg.name}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-xs rounded flex-shrink-0"
                      >
                        {isInstalling === pkg.name ? '...' : '+'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {searchResults.length > 0 && (
                <div className="p-2">
                  <div className="text-xs font-medium text-gray-400 mb-2">搜索结果 ({searchResults.length})</div>
                  {searchResults.map((pkg, index) => (
                    <div
                      key={`${pkg.originalName || pkg.name}-${pkg.version}-${index}`}
                      className="p-2 hover:bg-gray-700 rounded mb-2"
                    >
                      <div className="flex items-start gap-2">
                        <span className="text-lg mt-1">{getPackageIcon(pkg.originalName || pkg.name)}</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium truncate">
                            {pkg.originalName ? (
                              <>
                                <span>{pkg.originalName}</span>
                                <span className="text-blue-400 ml-1">@{pkg.version}</span>
                              </>
                            ) : (
                              pkg.name
                            )}
                          </div>
                          <div className="text-xs text-gray-400 truncate mb-2">{pkg.description}</div>

                          <div className="flex items-center gap-2">
                            <VersionSelector
                              packageName={pkg.originalName || pkg.name}
                              currentVersion={
                                pkg.originalName ? pkg.version : selectedPackageVersions[pkg.name] || pkg.version
                              }
                              onVersionSelect={(version) =>
                                setSelectedPackageVersions((prev) => ({
                                  ...prev,
                                  [pkg.originalName || pkg.name]: version,
                                }))
                              }
                            />

                            <button
                              onClick={() =>
                                handleInstall(
                                  pkg.originalName || pkg.name,
                                  selectedPackageVersions[pkg.originalName || pkg.name] || pkg.version,
                                )
                              }
                              disabled={
                                isInstalling ===
                                `${pkg.originalName || pkg.name}@${selectedPackageVersions[pkg.originalName || pkg.name] || pkg.version}`
                              }
                              className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-xs rounded flex-shrink-0"
                            >
                              {isInstalling ===
                              `${pkg.originalName || pkg.name}@${selectedPackageVersions[pkg.originalName || pkg.name] || pkg.version}`
                                ? '...'
                                : '+'}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {searchQuery && searchResults.length === 0 && !isSearching && (
                <div className="text-center text-gray-500 text-sm py-4">未找到包</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PackageManagerUI;
