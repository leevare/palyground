import { transform } from '@babel/standalone';
import type { CompilerResult, FileNode } from '../types';

export class CompilerService {
  async compile(file: FileNode): Promise<CompilerResult> {
    if (!file.content || file.type !== 'file') {
      return {
        code: '',
        error: 'No content to compile',
        dependencies: [],
      };
    }

    try {
      // 提取依赖
      const dependencies = this.extractDependencies(file.content);

      // 根据文件类型选择编译方式
      if (file.name.endsWith('.tsx') || file.name.endsWith('.ts')) {
        return await this.compileTypeScript(file.content, file.name, dependencies);
      } else if (file.name.endsWith('.jsx') || file.name.endsWith('.js')) {
        return await this.compileJavaScript(file.content, file.name, dependencies);
      } else if (file.name.endsWith('.css')) {
        return this.compileCss(file.content, dependencies);
      } else {
        return {
          code: file.content,
          dependencies: [],
        };
      }
    } catch (error) {
      return {
        code: '',
        error: error instanceof Error ? error.message : 'Unknown compilation error',
        dependencies: [],
      };
    }
  }

  async compileAllFiles(files: Map<string, FileNode>): Promise<Map<string, CompilerResult>> {
    const results = new Map<string, CompilerResult>();

    for (const [fileId, file] of files) {
      if (file.type === 'file' && this.isCompilableFile(file.name)) {
        const result = await this.compile(file);
        results.set(fileId, result);
      }
    }

    return results;
  }

  private async compileTypeScript(code: string, filename: string, dependencies: string[]): Promise<CompilerResult> {
    try {
      // 暂时跳过类型移除，直接让Babel处理
      const jsCode = code;

      // 使用 Babel 进行 JSX 转换，让Babel自己处理TypeScript
      const result = transform(jsCode, {
        filename: filename.replace('.tsx', '.jsx'),
        presets: [['typescript', { allExtensions: true, isTSX: true }]],
        plugins: ['transform-react-jsx'],
        parserOpts: {
          plugins: ['typescript', 'jsx'],
          strictMode: false,
        },
      });

      const transformedCode = result.code || jsCode;

      return {
        code: transformedCode,
        dependencies,
        sourceMap: result.map ? JSON.stringify(result.map) : undefined,
      };
    } catch (error) {
      console.error('TypeScript compilation error:', error);

      // 最简单的备用方案：只移除明显的类型并保持JSX不变
      const fallbackCode = code
        .replace(/:\s*number/g, '')
        .replace(/:\s*string/g, '')
        .replace(/:\s*boolean/g, '')
        .replace(/useState<[^>]+>/g, 'useState')
        .replace(/interface\s+\w+\s*\{[^}]*\}/gs, '')
        .replace(/type\s+\w+\s*=[^;]+;/g, '')
        .replace(/import\s+type\s+[^;]+;/g, '');

      return {
        code: fallbackCode,
        dependencies,
        error: `Compilation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  private async compileJavaScript(code: string, filename: string, dependencies: string[]): Promise<CompilerResult> {
    try {
      const result = transform(code, {
        filename,
        plugins: ['transform-react-jsx'],
        parserOpts: {
          plugins: ['jsx'],
          strictMode: false,
        },
      });

      const transformedCode = result.code || '';

      return {
        code: transformedCode,
        dependencies,
        sourceMap: result.map ? JSON.stringify(result.map) : undefined,
      };
    } catch (error) {
      return {
        code: '',
        error: error instanceof Error ? error.message : 'JavaScript compilation error',
        dependencies,
      };
    }
  }

  private compileCss(code: string, dependencies: string[]): CompilerResult {
    // 简单的CSS处理，可以后续扩展支持预处理器
    return {
      code: code,
      dependencies,
    };
  }

  private extractDependencies(code: string): string[] {
    const dependencies: string[] = [];
    const importRegex = /import\s+.*?\s+from\s+['"]([^'"]+)['"]/g;

    let match = importRegex.exec(code);
    while (match !== null) {
      const specifier = match[1];
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) {
        dependencies.push(specifier);
      }
      match = importRegex.exec(code);
    }

    return [...new Set(dependencies)];
  }

  private isCompilableFile(filename: string): boolean {
    return /\.(tsx?|jsx?|css)$/.test(filename);
  }

  buildEntryCode(
    compiledFiles: Map<string, CompilerResult>,
    entryFile: string,
    files: Map<string, FileNode>,
  ): {
    entryCode: string;
    modules: Map<string, string>;
    cssStyles: string;
  } {
    // 创建文件名到文件ID的映射
    const fileNameToId = new Map<string, string>();
    for (const [fileId, fileNode] of files) {
      if (fileNode.type === 'file') {
        fileNameToId.set(fileNode.name, fileId);
      }
    }

    // 分离CSS和JS文件
    const cssStyles: string[] = [];
    const modules = new Map<string, string>();

    Array.from(compiledFiles.entries()).forEach(([fileId, result]) => {
      const fileNode = files.get(fileId);
      if (fileNode?.name.endsWith('.css')) {
        // CSS文件，收集样式
        cssStyles.push(result.code);
      } else {
        // JS/TS文件，重写代码中的相对导入为相对路径
        let code = result.code;

        // 将相对导入转换为正确的模块路径
        code = code.replace(/from\s+['"]([^'"]+)['"]/g, (match, specifier) => {
          if (specifier.startsWith('./') || specifier.startsWith('../')) {
            let fileName = specifier.replace(/^\.\//, '').replace(/^\.\.\//, '');
            if (!fileName.includes('.')) {
              // 尝试添加可能的扩展名
              const possibleNames = [`${fileName}.tsx`, `${fileName}.ts`, `${fileName}.jsx`, `${fileName}.js`];
              for (const possibleName of possibleNames) {
                if (fileNameToId.has(possibleName)) {
                  fileName = possibleName;
                  break;
                }
              }
            }

            // 对于相对导入，保持原始路径但移除扩展名
            if (fileNameToId.has(fileName)) {
              const cleanName = fileName.replace(/\.(tsx?|jsx?)$/, '');
              return `from './${cleanName}'`;
            }
            return match;
          }
          return match; // 外部依赖保持不变
        });

        // 移除CSS导入语句
        code = code.replace(/import\s+['"][^'"]*\.css['"];?\s*/g, '');

        if (fileNode?.name) {
          modules.set(fileNode.name, code);
        }
      }
    });

    // 获取入口文件代码
    const entryFileNode = files.get(entryFile);
    const entryCode = entryFileNode ? modules.get(entryFileNode.name) || '' : '';

    return {
      entryCode,
      modules,
      cssStyles: cssStyles.join('\n'),
    };
  }
}
