import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

interface PreviewProps {
  code: string;
  dependencies: Record<string, string>;
  onError?: (error: string) => void;
  onConsoleLog?: (logs: any[]) => void;
}

interface CompilerData {
  entryCode: string;
  modules: Record<string, string>;
  cssStyles: string;
}

const Preview: React.FC<PreviewProps> = ({ code, dependencies, onError, onConsoleLog }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generateErrorHTML = useCallback((errorMessage: string): string => {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error</title>
    <style>
        body {
            margin: 0;
            padding: 16px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
        }
        .error {
            color: #ff6b6b;
            background: #ffe0e0;
            padding: 16px;
            border-radius: 4px;
            border-left: 4px solid #ff6b6b;
        }
    </style>
</head>
<body>
    <div class="error">
        <h3>编译错误</h3>
        <pre>${errorMessage}</pre>
    </div>
</body>
</html>`;
  }, []);

  const generateHTML = useCallback(
    (compiledData: string, _deps: Record<string, string>): string => {
      let data: CompilerData;
      try {
        data = JSON.parse(compiledData);
      } catch {
        return generateErrorHTML('无效的编译数据');
      }

      const { entryCode, modules, cssStyles } = data;

      return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>React Playground Preview</title>
    <style>
        body {
            margin: 0;
            padding: 16px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
                'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
        }
        
        #root {
            width: 100%;
            min-height: 100%;
        }
        
        .error {
            color: #ff6b6b;
            background: #ffe0e0;
            padding: 16px;
            border-radius: 4px;
            margin: 16px 0;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            white-space: pre-wrap;
            border-left: 4px solid #ff6b6b;
        }

        .error h3 {
            margin: 0 0 8px 0;
            color: #d63031;
        }

        code {
            background: #f8f9fa;
            padding: 2px 4px;
            border-radius: 3px;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
        }
        
        ${cssStyles}
    </style>
</head>
<body>
    <div id="root"></div>
    
    <script>
        // 错误处理
        window.onerror = function(msg, url, line, col, error) {
            const errorMsg = {
                type: 'error',
                data: { 
                    message: msg, 
                    line: line, 
                    column: col, 
                    error: error?.stack || error 
                }
            };
            parent.postMessage(errorMsg, '*');
            
            document.getElementById('root').innerHTML = 
                '<div class="error"><h3>Runtime Error</h3>' + 
                '<pre>' + msg + '\\\\n\\\\nLine: ' + line + ', Column: ' + col + '</pre></div>';
            
            return true;
        };

        // Promise错误处理
        window.addEventListener('unhandledrejection', function(event) {
            const errorMsg = {
                type: 'error',
                data: { 
                    message: 'Unhandled Promise Rejection: ' + event.reason,
                    error: event.reason
                }
            };
            parent.postMessage(errorMsg, '*');
            
            document.getElementById('root').innerHTML = 
                '<div class="error"><h3>Unhandled Promise Rejection</h3>' + 
                '<pre>' + event.reason + '</pre></div>';
        });

        // Console拦截
        const originalConsole = {
            log: console.log,
            error: console.error,
            warn: console.warn,
            info: console.info
        };

        ['log', 'error', 'warn', 'info'].forEach(method => {
            console[method] = function(...args) {
                originalConsole[method].apply(console, args);
                parent.postMessage({
                    type: 'console',
                    method: method,
                    data: args.map(arg => 
                        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
                    )
                }, '*');
            };
        });
    </script>
    
    <script type="module">
        // 创建模块代码映射
        const moduleCode = {
            ${Object.entries(modules)
              .map(([fileName, code]) => {
                const cleanName = fileName.replace(/\.(tsx?|jsx?)$/, '');
                const safeCode = code.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, '\\n');
                return `'${cleanName}': '${safeCode}'`;
              })
              .join(',\n            ')}
        };
        
        // 创建模块 blob URLs
        const moduleUrls = {};
        Object.keys(moduleCode).forEach(moduleName => {
            let processedCode = moduleCode[moduleName];
            
            // 替换相对导入为已知的模块导入
            Object.keys(moduleCode).forEach(otherModule => {
                if (otherModule !== moduleName) {
                    const regex = new RegExp("from\\\\s+['\\"]\\\\.\\\\/?" + otherModule + "['\\"]", 'g');
                    processedCode = processedCode.replace(regex, "from '" + otherModule + "'");
                }
            });
            
            // 保持外部依赖不变
            processedCode = processedCode.replace(/from\\s+['\\"]react['\\"]/, "from 'https://esm.sh/react@18'");
            processedCode = processedCode.replace(/from\\s+['\\"]react-dom\\/client['\\"]/, "from 'https://esm.sh/react-dom@18/client'");
            
            const blob = new Blob([processedCode], { type: 'application/javascript' });
            moduleUrls[moduleName] = URL.createObjectURL(blob);
        });
        
        // 现在处理入口代码
        let entryCodeProcessed = \`${entryCode.replace(/`/g, '\\`').replace(/\${/g, '\\${')}\`;
        
        // 替换入口代码中的相对导入
        Object.keys(moduleUrls).forEach(moduleName => {
            const regex = new RegExp("from\\\\s+['\\"]\\\\.\\\\/?" + moduleName + "['\\"]", 'g');
            entryCodeProcessed = entryCodeProcessed.replace(regex, "from '" + moduleUrls[moduleName] + "'");
        });
        
        // 替换外部依赖
        entryCodeProcessed = entryCodeProcessed.replace(/from\\s+['\\"]react['\\"]/, "from 'https://esm.sh/react@18'");
        entryCodeProcessed = entryCodeProcessed.replace(/from\\s+['\\"]react-dom\\/client['\\"]/, "from 'https://esm.sh/react-dom@18/client'");
        
        // 创建并执行入口模块
        try {
            const entryBlob = new Blob([entryCodeProcessed], { type: 'application/javascript' });
            const entryUrl = URL.createObjectURL(entryBlob);
            
            import(entryUrl)
                .then(() => {
                    console.log('✅ React app loaded successfully!');
                    parent.postMessage({ type: 'ready' }, '*');
                })
                .catch(error => {
                    console.error('❌ Entry module error:', error);
                    const errorDiv = document.createElement('div');
                    errorDiv.className = 'error';
                    errorDiv.innerHTML = '<h3>Module Error</h3><pre>' + error.message + '</pre>';
                    document.getElementById('root').appendChild(errorDiv);
                    
                    parent.postMessage({
                        type: 'error',
                        data: { 
                            message: error.message, 
                            stack: error.stack 
                        }
                    }, '*');
                })
                .finally(() => {
                    URL.revokeObjectURL(entryUrl);
                    Object.values(moduleUrls).forEach(url => URL.revokeObjectURL(url));
                });
        } catch (error) {
            console.error('❌ Failed to create entry module:', error);
            parent.postMessage({
                type: 'error',
                data: { 
                    message: error.message, 
                    stack: error.stack 
                }
            }, '*');
        }
    </script>
</body>
</html>`;
    },
    [generateErrorHTML],
  );

  const renderPreview = useCallback(() => {
    if (!iframeRef.current) {
      return;
    }

    setIsLoading(true);

    const html = generateHTML(code, dependencies);
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    iframeRef.current.src = url;

    // 清理URL
    setTimeout(() => {
      URL.revokeObjectURL(url);
      setIsLoading(false);
    }, 1000);
  }, [code, dependencies, generateHTML]);

  useEffect(() => {
    if (code && iframeRef.current) {
      renderPreview();
    }
  }, [code, renderPreview]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const { type, data, method } = event.data;

      switch (type) {
        case 'error':
          onError?.(data.message || 'Unknown error');
          break;
        case 'console':
          onConsoleLog?.([`[${method.toUpperCase()}]`, ...data]);
          break;
        case 'ready':
          console.log('Preview loaded successfully');
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onError, onConsoleLog]);

  return (
    <div className="preview-container h-full w-full relative">
      {isLoading && (
        <div className="absolute inset-0 bg-gray-900/50 flex items-center justify-center z-10">
          <div className="text-white">Loading...</div>
        </div>
      )}
      <iframe
        ref={iframeRef}
        className="w-full h-full border-0"
        sandbox="allow-scripts allow-same-origin allow-forms"
        title="Preview"
      />
    </div>
  );
};

export default Preview;
