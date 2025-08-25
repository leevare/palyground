import Editor from '@monaco-editor/react';
import type React from 'react';
import { useEffect, useRef } from 'react';
import { useFileSystem } from '../contexts/FileSystemContext';
import MonacoService from '../services/MonacoService';

interface CodeEditorProps {
  value: string;
  language: string;
  onChange: (value: string) => void;
  onMount?: (editor: any) => void;
  fileName?: string;
}

const CodeEditor: React.FC<CodeEditorProps> = ({ value, language, onChange, onMount, fileName }) => {
  const editorRef = useRef<any>(null);
  const { getAllFiles, fileSystemManager } = useFileSystem();
  const monacoService = MonacoService.getInstance();

  // 同步文件系统到 Monaco
  useEffect(() => {
    const files = getAllFiles();
    monacoService.syncFiles(files, fileSystemManager);
  }, [getAllFiles, fileSystemManager, monacoService.syncFiles]);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;

    // 初始化 Monaco 服务
    monacoService.initialize(monaco);

    // 同步当前文件系统到 Monaco
    const files = getAllFiles();
    monacoService.syncFiles(files, fileSystemManager);

    onMount?.(editor);
  };

  const handleEditorChange = (value: string | undefined) => {
    onChange(value || '');
  };

  const getLanguage = (lang: string): string => {
    switch (lang) {
      case 'tsx':
        return 'typescript';
      case 'ts':
        return 'typescript';
      case 'jsx':
        return 'javascript';
      case 'js':
        return 'javascript';
      case 'css':
        return 'css';
      case 'json':
        return 'json';
      case 'md':
        return 'markdown';
      case 'html':
        return 'html';
      default:
        return 'typescript';
    }
  };

  // 生成文件的完整路径
  const getFileUri = (name: string): string => {
    if (!name) {
      return `file:///untitled.${language}`;
    }
    // 对于编辑器中的当前文件，我们也需要使用正确的路径
    // 但由于我们不知道当前文件的完整路径，暂时使用文件名
    return `file:///${name}`;
  };

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        language={getLanguage(language)}
        value={value}
        path={getFileUri(fileName || '')}
        onChange={handleEditorChange}
        onMount={handleEditorDidMount}
        theme="vs-dark"
        options={{
          fontSize: 14,
          fontFamily: 'Monaco, Menlo, Ubuntu Mono, Consolas, source-code-pro, monospace',
          wordWrap: 'on',
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: 2,
          insertSpaces: true,
          formatOnPaste: true,
          formatOnType: true,
          suggestOnTriggerCharacters: true,
          acceptSuggestionOnEnter: 'on',
          quickSuggestions: {
            other: true,
            comments: false,
            strings: false,
          },
          parameterHints: {
            enabled: true,
          },
          hover: {
            enabled: true,
          },
          contextmenu: true,
          mouseWheelZoom: false,
          smoothScrolling: true,
          cursorBlinking: 'blink',
          renderLineHighlight: 'line',
          selectOnLineNumbers: true,
          roundedSelection: false,
          readOnly: false,
          cursorStyle: 'line',
        }}
      />
    </div>
  );
};

export default CodeEditor;
