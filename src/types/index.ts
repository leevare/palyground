// 文件节点接口
export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  content?: string;
  children?: FileNode[];
  parent?: string;
  createdAt: Date;
  updatedAt: Date;
}

// 项目状态接口
export interface ProjectState {
  id: string;
  name: string;
  files: Map<string, FileNode>;
  activeFile: string;
  rootFolder: FileNode;
  dependencies: Record<string, string>;
}

// 编译结果接口
export interface CompilerResult {
  code: string;
  error?: string;
  dependencies: string[];
  sourceMap?: string;
}

// NPM包信息接口
export interface PackageInfo {
  name: string;
  version: string;
  url: string;
  types?: string;
  dependencies?: string[];
  size?: number;
}

// 分享项目接口
export interface ShareableProject {
  files: Record<string, { content: string; type: 'file' | 'folder' }>;
  dependencies: Record<string, string>;
  metadata: {
    name: string;
    created: number;
    version: string;
  };
}

// 诊断信息接口
export interface DiagnosticInfo {
  fileId: string;
  message: string;
  severity: number;
  startLineNumber: number;
  startColumn: number;
  endLineNumber: number;
  endColumn: number;
}
