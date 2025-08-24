import React, { useCallback, useState } from 'react';
import type { PackageInfo } from '../types/index.js';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isInstalling, setIsInstalling] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'search' | 'installed'>('installed');

  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  // 执行搜索
  const performSearch = useCallback(
    async (query: string) => {
      if (!query.trim() || !packageManager) {
        return;
      }

      setIsSearching(true);
      try {
        const results = await packageManager.searchPackages(query);
        setSearchResults(results);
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

    if (confirm(`Are you sure you want to uninstall ${name}?`)) {
      packageManager.uninstallPackage(name);
      onPackageUninstall(name);
    }
  };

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
      {/* Header with Tabs */}
      <div className="p-3 border-b border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Package Manager</span>
        </div>

        <div className="flex rounded border border-gray-600 overflow-hidden">
          <button
            className={`flex-1 px-3 py-1 text-xs ${
              activeTab === 'installed' ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
            }`}
            onClick={() => setActiveTab('installed')}
          >
            Installed ({installedPackages.length})
          </button>
          <button
            className={`flex-1 px-3 py-1 text-xs ${
              activeTab === 'search' ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'
            }`}
            onClick={() => setActiveTab('search')}
          >
            Search
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === 'search' && (
          <div className="h-full flex flex-col">
            {/* Search Input */}
            <div className="p-3 border-b border-gray-700">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search npm packages..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-sm placeholder-gray-400 focus:outline-none focus:border-blue-500"
                />
                {isSearching && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="animate-spin w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-auto">
              {!searchQuery && (
                <div className="p-3">
                  <div className="text-xs font-medium text-gray-400 mb-2">Popular Packages</div>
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
                <div className="p-3">
                  <div className="text-xs font-medium text-gray-400 mb-2">Search Results ({searchResults.length})</div>
                  {searchResults.map((pkg) => (
                    <div key={pkg.name} className="flex items-center justify-between p-2 hover:bg-gray-700 rounded">
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="text-lg">{getPackageIcon(pkg.name)}</span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium truncate">{pkg.name}</div>
                          <div className="text-xs text-gray-400 truncate">{pkg.description}</div>
                          <div className="text-xs text-gray-500">v{pkg.version}</div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleInstall(pkg.name, pkg.version)}
                        disabled={isInstalling === `${pkg.name}@${pkg.version}`}
                        className="px-2 py-1 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-xs rounded flex-shrink-0"
                      >
                        {isInstalling === `${pkg.name}@${pkg.version}` ? '...' : '+'}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {searchQuery && searchResults.length === 0 && !isSearching && (
                <div className="p-3 text-center text-gray-400 text-sm">No packages found for "{searchQuery}"</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'installed' && (
          <div className="h-full overflow-auto">
            {installedPackages.length === 0 ? (
              <div className="p-3 text-center text-gray-400 text-sm">
                <div className="mb-2">📦</div>
                <div>No packages installed yet</div>
                <div className="text-xs mt-1">Switch to Search tab to install packages</div>
              </div>
            ) : (
              <div className="p-3">
                {installedPackages.map((pkg) => (
                  <div
                    key={`${pkg.name}@${pkg.version}`}
                    className="flex items-center justify-between p-2 hover:bg-gray-700 rounded"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="text-lg">{getPackageIcon(pkg.name)}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-medium truncate">{pkg.name}</div>
                        <div className="text-xs text-gray-400">v{pkg.version}</div>
                        {pkg.size && <div className="text-xs text-gray-500">{(pkg.size / 1024).toFixed(1)}KB</div>}
                      </div>
                    </div>
                    <button
                      onClick={() => handleUninstall(pkg.name)}
                      className="px-2 py-1 bg-red-600 hover:bg-red-700 text-xs rounded flex-shrink-0"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PackageManagerUI;
