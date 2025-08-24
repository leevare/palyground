import type { PackageInfo } from '../types/index.js';

export class PackageManager {
  private installed = new Map<string, PackageInfo>();
  private cdnProviders = ['https://esm.sh/', 'https://cdn.skypack.dev/', 'https://cdn.jsdelivr.net/npm/'];
  private primaryCDN = this.cdnProviders[0];

  async installPackage(name: string, version?: string): Promise<PackageInfo> {
    const packageKey = `${name}${version ? `@${version}` : ''}`;

    // 检查是否已安装
    if (this.installed.has(packageKey)) {
      return this.installed.get(packageKey)!;
    }

    try {
      // 1. 构建包URL
      const packageUrl = this.buildPackageUrl(name, version);

      // 2. 验证包是否存在
      await this.validatePackage(packageUrl);

      // 3. 获取包信息
      const packageInfo = await this.fetchPackageInfo(name, version, packageUrl);

      // 4. 安装依赖
      if (packageInfo.dependencies) {
        await this.installDependencies(packageInfo.dependencies);
      }

      // 5. 加载类型定义
      await this.loadTypeDefinitions(name, version);

      // 6. 注册包
      this.installed.set(packageKey, packageInfo);

      console.log(`Package ${packageKey} installed successfully`);
      return packageInfo;
    } catch (error) {
      console.error(`Failed to install ${packageKey}:`, error);
      throw new Error(`Package installation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private buildPackageUrl(name: string, version?: string): string {
    const versionSuffix = version ? `@${version}` : '';
    return `${this.primaryCDN}${name}${versionSuffix}`;
  }

  private async validatePackage(url: string): Promise<void> {
    try {
      const response = await fetch(url, { method: 'HEAD' });
      if (!response.ok) {
        throw new Error(`Package not found: ${response.status}`);
      }
    } catch (_error) {
      // 尝试备用CDN
      await this.tryFallbackCDNs(url);
    }
  }

  private async tryFallbackCDNs(originalUrl: string): Promise<void> {
    const packageName = this.extractPackageName(originalUrl);

    for (const cdn of this.cdnProviders.slice(1)) {
      try {
        const fallbackUrl = `${cdn}${packageName}`;
        const response = await fetch(fallbackUrl, { method: 'HEAD' });
        if (response.ok) {
          this.primaryCDN = cdn; // 切换到可用的CDN
          return;
        }
      } catch {}
    }

    throw new Error('Package not available on any CDN');
  }

  private async fetchPackageInfo(name: string, version: string | undefined, url: string): Promise<PackageInfo> {
    // 从ESM.sh获取包信息
    const infoUrl = `https://esm.sh/${name}${version ? `@${version}` : ''}?meta`;

    try {
      const response = await fetch(infoUrl);
      if (response.ok) {
        const meta = await response.json();
        return {
          name,
          version: meta.version || version || 'latest',
          url,
          dependencies: meta.dependencies ? Object.keys(meta.dependencies) : [],
          size: meta.size,
        };
      }
    } catch {
      // 忽略元数据获取失败，使用基本信息
    }

    return {
      name,
      version: version || 'latest',
      url,
    };
  }

  private async installDependencies(dependencies: string[]): Promise<void> {
    const installPromises = dependencies.map((dep) => {
      if (!this.installed.has(dep)) {
        return this.installPackage(dep);
      }
      return Promise.resolve({} as PackageInfo);
    });

    await Promise.all(installPromises);
  }

  private async loadTypeDefinitions(name: string, version?: string): Promise<void> {
    try {
      // 尝试直接获取类型定义
      const typesUrl = this.buildTypesUrl(name, version);
      const response = await fetch(typesUrl);

      if (response.ok) {
        const typesDef = await response.text();
        this.addMonacoTypes(name, typesDef);
        return;
      }

      // 尝试@types包
      const atTypesUrl = this.buildPackageUrl(`@types/${name}`, version);
      const atTypesResponse = await fetch(atTypesUrl);

      if (atTypesResponse.ok) {
        const typesDef = await atTypesResponse.text();
        this.addMonacoTypes(name, typesDef);
      }
    } catch (error) {
      console.warn(`Types for ${name} not available:`, error instanceof Error ? error.message : 'Unknown error');
    }
  }

  private buildTypesUrl(name: string, version?: string): string {
    return `https://esm.sh/${name}${version ? `@${version}` : ''}/index.d.ts`;
  }

  private addMonacoTypes(packageName: string, typesDef: string): void {
    const uri = `node_modules/@types/${packageName}/index.d.ts`;

    // 添加到Monaco编辑器的类型系统
    // 注意: 这里需要在实际的Monaco实例中调用
    if (typeof window !== 'undefined' && (window as any).monaco) {
      (window as any).monaco.languages.typescript.typescriptDefaults.addExtraLib(typesDef, uri);
    }
  }

  private extractPackageName(url: string): string {
    const match = url.match(/https?:\/\/[^/]+\/(.+)/);
    return match ? match[1] : '';
  }

  // 获取已安装的包列表
  getInstalledPackages(): PackageInfo[] {
    return Array.from(this.installed.values());
  }

  // 卸载包
  uninstallPackage(name: string, version?: string): boolean {
    const packageKey = `${name}${version ? `@${version}` : ''}`;
    return this.installed.delete(packageKey);
  }

  // 搜索包（使用npmjs.com API）
  async searchPackages(query: string, limit = 10): Promise<any[]> {
    try {
      const response = await fetch(
        `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=${limit}`,
      );
      const data = await response.json();
      return data.objects.map((obj: any) => ({
        name: obj.package.name,
        description: obj.package.description,
        version: obj.package.version,
        keywords: obj.package.keywords || [],
      }));
    } catch (error) {
      console.error('Package search failed:', error);
      return [];
    }
  }

  // 清除所有已安装的包
  clear(): void {
    this.installed.clear();
  }

  // 检查包是否已安装
  isPackageInstalled(name: string, version?: string): boolean {
    const packageKey = `${name}${version ? `@${version}` : ''}`;
    return this.installed.has(packageKey);
  }
}
