import type { FileNode } from '../types';

export class FileSystemManager {
  private files: Map<string, FileNode>;
  private rootFolder: FileNode;

  constructor() {
    this.files = new Map();
    this.rootFolder = this.createRootFolder();
    this.initializeDefaultProject();
  }

  private createRootFolder(): FileNode {
    const root: FileNode = {
      id: 'root',
      name: 'root',
      type: 'folder',
      children: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.files.set('root', root);
    return root;
  }

  private initializeDefaultProject() {
    // 创建默认的项目结构
    const srcFolder = this.createFolder('root', 'src');
    this.createFile(srcFolder.id, 'App.tsx', this.getDefaultAppContent());
    this.createFile(srcFolder.id, 'index.tsx', this.getDefaultIndexContent());
    this.createFile(srcFolder.id, 'style.css', this.getDefaultStyleContent());
  }

  createFile(parentId: string, name: string, content = ''): FileNode {
    const parent = this.files.get(parentId);
    if (!parent || parent.type !== 'folder') {
      throw new Error('Parent must be a folder');
    }

    const fileId = this.generateId();
    const file: FileNode = {
      id: fileId,
      name,
      type: 'file',
      content,
      parent: parentId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.files.set(fileId, file);

    if (!parent.children) {
      parent.children = [];
    }
    parent.children.push(file);

    return file;
  }

  createFolder(parentId: string, name: string): FileNode {
    const parent = this.files.get(parentId);
    if (!parent || parent.type !== 'folder') {
      throw new Error('Parent must be a folder');
    }

    const folderId = this.generateId();
    const folder: FileNode = {
      id: folderId,
      name,
      type: 'folder',
      children: [],
      parent: parentId,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.files.set(folderId, folder);

    if (!parent.children) {
      parent.children = [];
    }
    parent.children.push(folder);

    return folder;
  }

  deleteNode(nodeId: string): boolean {
    const node = this.files.get(nodeId);
    if (!node || nodeId === 'root') {
      return false;
    }

    // 递归删除子节点
    if (node.type === 'folder' && node.children) {
      node.children.forEach((child) => {
        this.deleteNode(child.id);
      });
    }

    // 从父节点中移除
    if (node.parent) {
      const parent = this.files.get(node.parent);
      if (parent?.children) {
        parent.children = parent.children.filter((child) => child.id !== nodeId);
      }
    }

    // 删除自己
    this.files.delete(nodeId);
    return true;
  }

  renameNode(nodeId: string, newName: string): boolean {
    const node = this.files.get(nodeId);
    if (!node || nodeId === 'root') {
      return false;
    }

    node.name = newName;
    node.updatedAt = new Date();
    return true;
  }

  updateFileContent(fileId: string, content: string): boolean {
    const file = this.files.get(fileId);
    if (!file || file.type !== 'file') {
      return false;
    }

    file.content = content;
    file.updatedAt = new Date();
    return true;
  }

  getFileContent(fileId: string): string | undefined {
    const file = this.files.get(fileId);
    return file && file.type === 'file' ? file.content || '' : undefined;
  }

  getFilePath(fileId: string): string {
    const file = this.files.get(fileId);
    if (!file) {
      return '';
    }

    const path: string[] = [];
    let current: FileNode | undefined = file;

    while (current && current.id !== 'root') {
      path.unshift(current.name);
      current = current.parent ? this.files.get(current.parent) : undefined;
    }

    return path.join('/');
  }

  searchFiles(query: string): FileNode[] {
    const results: FileNode[] = [];
    const searchLower = query.toLowerCase();

    for (const file of this.files.values()) {
      if (file.type === 'file' && file.name.toLowerCase().includes(searchLower)) {
        results.push(file);
      }
    }

    return results;
  }

  getAllFiles(): Map<string, FileNode> {
    return new Map(this.files);
  }

  getRootFolder(): FileNode {
    return this.rootFolder;
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  private getDefaultAppContent(): string {
    return `import React, { useState } from 'react';
import './style.css';

function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="app">
      <h1>React Playground</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </div>
  );
}

export default App;`;
  }

  private getDefaultIndexContent(): string {
    return `import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(React.createElement(App));
} else {
  console.error('Root element not found');
}`;
  }

  private getDefaultStyleContent(): string {
    return `.app {
  max-width: 1280px;
  margin: 0 auto;
  padding: 2rem;
  text-align: center;
}

.card {
  padding: 2em;
  margin: 2em 0;
  border-radius: 8px;
  background: #1a1a1a;
}

button {
  border-radius: 8px;
  border: 1px solid transparent;
  padding: 0.6em 1.2em;
  font-size: 1em;
  font-weight: 500;
  font-family: inherit;
  background-color: #1a1a1a;
  color: white;
  cursor: pointer;
  transition: border-color 0.25s;
}

button:hover {
  border-color: #646cff;
}

.read-the-docs {
  color: #888;
}`;
  }
}
