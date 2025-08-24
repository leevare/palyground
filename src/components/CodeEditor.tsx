import Editor from '@monaco-editor/react';
import type React from 'react';
import { useRef } from 'react';

interface CodeEditorProps {
  value: string;
  language: string;
  onChange: (value: string) => void;
  onMount?: (editor: any) => void;
  fileName?: string;
}

const CodeEditor: React.FC<CodeEditorProps> = ({ value, language, onChange, onMount, fileName }) => {
  const editorRef = useRef<any>(null);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;

    // 配置TypeScript编译选项
    monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.Latest,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      noEmit: true,
      esModuleInterop: true,
      jsx: monaco.languages.typescript.JsxEmit.ReactJSX,
      allowJs: true,
      typeRoots: ['node_modules/@types'],
    });

    // 配置JavaScript编译选项以支持JSX
    monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
      target: monaco.languages.typescript.ScriptTarget.Latest,
      allowNonTsExtensions: true,
      moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
      module: monaco.languages.typescript.ModuleKind.ESNext,
      noEmit: true,
      esModuleInterop: true,
      jsx: monaco.languages.typescript.JsxEmit.ReactJSX,
      allowJs: true,
      checkJs: false,
    });

    // 启用TypeScript的JSX语法验证
    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: false,
      noSyntaxValidation: false,
      onlyVisible: false,
    });

    // 启用JavaScript的JSX语法验证
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: true,
      noSyntaxValidation: false,
      onlyVisible: false,
    });

    // 添加React类型定义
    monaco.languages.typescript.typescriptDefaults.addExtraLib(
      `
      declare module 'react' {
        export = React;
        export as namespace React;
        namespace React {
          interface Component<P = {}, S = {}, SS = any> {}
          class Component<P, S> {
            constructor(props: P);
            setState<K extends keyof S>(
              state: ((prevState: Readonly<S>, props: Readonly<P>) => (Pick<S, K> | S | null)) | (Pick<S, K> | S | null),
              callback?: () => void
            ): void;
            render(): ReactNode;
            props: Readonly<P> & Readonly<{ children?: ReactNode }>;
            state: Readonly<S>;
          }
          
          function useState<S>(initialState: S | (() => S)): [S, (value: S | ((prev: S) => S)) => void];
          function useEffect(effect: () => void | (() => void), deps?: any[]): void;
          function useCallback<T extends (...args: any[]) => any>(callback: T, deps: any[]): T;
          function useMemo<T>(factory: () => T, deps: any[]): T;
          
          type ReactNode = string | number | boolean | null | undefined | ReactElement | ReactFragment | ReactPortal;
          interface ReactElement<P = any, T extends string | JSXElementConstructor<any> = string | JSXElementConstructor<any>> {
            type: T;
            props: P;
            key: Key | null;
          }
          interface ReactFragment {}
          interface ReactPortal {}
          type Key = string | number;
          type JSXElementConstructor<P> = ((props: P) => ReactElement<any, any> | null) | (new (props: P) => Component<P, any>);
        }
      }
      
      declare module 'react/jsx-runtime' {
        export function jsx(type: any, props: any, key?: any): any;
        export function jsxs(type: any, props: any, key?: any): any;
        export function Fragment(props: { children?: any }): any;
      }
      
      declare module 'react-dom/client' {
        interface Root {
          render(children: React.ReactNode): void;
        }
        function createRoot(container: Element | DocumentFragment): Root;
      }
    `,
      'node_modules/@types/react/index.d.ts',
    );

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

  return (
    <div className="h-full w-full">
      <Editor
        height="100%"
        language={getLanguage(language)}
        value={value}
        path={fileName || `file.${language}`}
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
          mouseWheelZoom: true,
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
