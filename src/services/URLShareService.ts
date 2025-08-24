import * as pako from 'pako';
import type { FileNode, ProjectState, ShareableProject } from '../types/index.js';

export class URLShareService {
  private maxUrlLength = 8192; // 浏览器URL长度限制

  async createShare(project: ProjectState): Promise<string> {
    try {
      // 1. 序列化项目数据
      const shareData = this.serializeProject(project);

      // 2. 压缩数据
      const compressed = this.compressData(JSON.stringify(shareData));

      // 3. Base64编码
      const encoded = this.base64Encode(compressed);

      // 4. 检查URL长度
      if (encoded.length > this.maxUrlLength) {
        throw new Error('Project too large for URL sharing. Please reduce code size or remove unused files.');
      }

      // 5. 生成分享URL
      const shareUrl = `${window.location.origin}${window.location.pathname}?code=${encoded}`;

      return shareUrl;
    } catch (error) {
      console.error('Failed to create share:', error);
      throw new Error(`Share creation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async loadShare(): Promise<ProjectState | null> {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const encodedData = urlParams.get('code');

      if (!encodedData) {
        return null;
      }

      // 1. Base64解码
      const compressed = this.base64Decode(encodedData);

      // 2. 解压缩
      const decompressed = this.decompressData(compressed);

      // 3. 反序列化项目数据
      const shareData: ShareableProject = JSON.parse(decompressed);

      // 4. 转换为项目状态
      const project = this.deserializeProject(shareData);

      return project;
    } catch (error) {
      console.error('Failed to load shared project:', error);
      return null;
    }
  }

  private serializeProject(project: ProjectState): ShareableProject {
    const files: Record<string, { content: string; type: 'file' | 'folder' }> = {};

    // 递归序列化文件树
    const serializeNode = (node: FileNode, path = '') => {
      const fullPath = path ? `${path}/${node.name}` : node.name;

      if (node.type === 'file') {
        files[fullPath] = {
          content: node.content || '',
          type: 'file',
        };
      } else {
        files[fullPath] = {
          content: '',
          type: 'folder',
        };

        // 递归处理子节点
        node.children?.forEach((child) => {
          serializeNode(child, fullPath);
        });
      }
    };

    project.rootFolder.children?.forEach((child) => {
      serializeNode(child);
    });

    return {
      files,
      dependencies: project.dependencies,
      metadata: {
        name: project.name,
        created: Date.now(),
        version: '1.0.0',
      },
    };
  }

  private deserializeProject(shareData: ShareableProject): ProjectState {
    const files = new Map<string, FileNode>();
    const rootFolder: FileNode = {
      id: 'root',
      name: 'root',
      type: 'folder',
      children: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // 构建文件树
    Object.entries(shareData.files).forEach(([path, fileData]) => {
      const pathParts = path.split('/');
      let currentNode = rootFolder;

      for (let i = 0; i < pathParts.length; i++) {
        const part = pathParts[i];
        const isLastPart = i === pathParts.length - 1;

        if (!currentNode.children) {
          currentNode.children = [];
        }

        let childNode = currentNode.children.find((child) => child.name === part);

        if (!childNode) {
          const nodeId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          childNode = {
            id: nodeId,
            name: part,
            type: isLastPart ? fileData.type : 'folder',
            content: isLastPart && fileData.type === 'file' ? fileData.content : undefined,
            children: isLastPart ? undefined : [],
            parent: currentNode.id,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          currentNode.children.push(childNode);
          files.set(nodeId, childNode);
        }

        currentNode = childNode;
      }
    });

    files.set('root', rootFolder);

    return {
      id: `shared_${Date.now()}`,
      name: shareData.metadata.name || 'Shared Project',
      files,
      activeFile: this.findFirstFile(files) || '',
      rootFolder,
      dependencies: shareData.dependencies,
    };
  }

  private findFirstFile(files: Map<string, FileNode>): string | null {
    // 优先找入口文件
    for (const [fileId, file] of files) {
      if (file.type === 'file' && (file.name === 'index.tsx' || file.name === 'App.tsx')) {
        return fileId;
      }
    }

    // 找第一个tsx文件
    for (const [fileId, file] of files) {
      if (file.type === 'file' && file.name.endsWith('.tsx')) {
        return fileId;
      }
    }

    // 找第一个文件
    for (const [fileId, file] of files) {
      if (file.type === 'file') {
        return fileId;
      }
    }

    return null;
  }

  private compressData(data: string): Uint8Array {
    // 使用pako库进行gzip压缩
    return pako.gzip(data, { level: 9 });
  }

  private decompressData(data: Uint8Array): string {
    return pako.ungzip(data, { to: 'string' });
  }

  private base64Encode(data: Uint8Array): string {
    return btoa(String.fromCharCode(...data))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  private base64Decode(encoded: string): Uint8Array {
    // 还原Base64字符
    const base64 = encoded
      .replace(/-/g, '+')
      .replace(/_/g, '/')
      .padEnd(encoded.length + ((4 - (encoded.length % 4)) % 4), '=');

    const binary = atob(base64);
    return new Uint8Array(binary.length).map((_, i) => binary.charCodeAt(i));
  }

  // 获取分享URL的统计信息
  getShareStats(url: string): { size: number; compressed: number; ratio: number } {
    const codeParam = new URL(url).searchParams.get('code');
    if (!codeParam) {
      return { size: 0, compressed: 0, ratio: 0 };
    }

    const compressed = codeParam.length;
    const estimated = compressed * 1.5; // 估算原始大小

    return {
      size: Math.round(estimated),
      compressed,
      ratio: compressed / estimated,
    };
  }

  // 清除URL参数
  clearShareFromUrl(): void {
    const url = new URL(window.location.href);
    url.searchParams.delete('code');
    window.history.replaceState({}, '', url.toString());
  }
}
