import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';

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
  const { theme } = useTheme();

  const generateErrorHTML = useCallback((errorMessage: string, currentTheme: 'light' | 'dark'): string => {
    const isDark = currentTheme === 'dark';
    const bgColor = isDark ? '#1a1a1a' : '#ffffff';
    const textColor = isDark ? '#e5e7eb' : '#374151';
    const errorBg = isDark ? '#372626' : '#ffe0e0';
    const errorColor = isDark ? '#f87171' : '#dc2626';
    const errorBorder = isDark ? '#ef4444' : '#dc2626';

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
            background-color: ${bgColor};
            color: ${textColor};
        }
        .error {
            color: ${errorColor};
            background: ${errorBg};
            padding: 16px;
            border-radius: 4px;
            border-left: 4px solid ${errorBorder};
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
    (compiledData: string, _deps: Record<string, string>, initialTheme: 'light' | 'dark' = 'light'): string => {
      let data: CompilerData;
      try {
        data = JSON.parse(compiledData);
      } catch {
        return generateErrorHTML('无效的编译数据', initialTheme);
      }

      const { entryCode, modules, cssStyles } = data;

      return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>React Playground Preview</title>
    <style id="theme-styles">
        body {
            margin: 0;
            padding: 16px;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
                'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
            background-color: #ffffff;
            color: #1f2937;
            transition: background-color 0.3s ease, color 0.3s ease;
        }
        
        #root {
            width: 100%;
            min-height: 100%;
        }
        
        .error {
            color: #dc2626;
            background: #ffe0e0;
            padding: 16px;
            border-radius: 4px;
            margin: 16px 0;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            white-space: pre-wrap;
            border-left: 4px solid #dc2626;
            transition: all 0.3s ease;
        }

        .error h3 {
            margin: 0 0 8px 0;
            color: #dc2626;
            transition: color 0.3s ease;
        }

        code {
            background: #f8f9fa;
            color: #1f2937;
            padding: 2px 4px;
            border-radius: 3px;
            font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
            transition: all 0.3s ease;
        }
        
        /* 源代码的样式 */
        ${cssStyles}
    </style>
</head>
<body>
    <div id="root"></div>
    
    <script>
        // 主题切换功能
        function updateTheme(theme) {
            const isDark = theme === 'dark';
            const styles = {
                bgColor: isDark ? '#1a1a1a' : '#ffffff',
                textColor: isDark ? '#e5e7eb' : '#1f2937',
                errorBg: isDark ? '#372626' : '#ffe0e0',
                errorColor: isDark ? '#f87171' : '#dc2626',
                errorBorder: isDark ? '#ef4444' : '#dc2626',
                codeBg: isDark ? '#374151' : '#f8f9fa'
            };
            
            // 更新body样式
            document.body.style.backgroundColor = styles.bgColor;
            document.body.style.color = styles.textColor;
            
            // 更新错误样式
            const errorElements = document.querySelectorAll('.error');
            errorElements.forEach(el => {
                el.style.backgroundColor = styles.errorBg;
                el.style.color = styles.errorColor;
                el.style.borderLeftColor = styles.errorBorder;
            });
            
            const errorHeaders = document.querySelectorAll('.error h3');
            errorHeaders.forEach(el => {
                el.style.color = styles.errorColor;
            });
            
            // 更新code样式
            const codeElements = document.querySelectorAll('code');
            codeElements.forEach(el => {
                el.style.backgroundColor = styles.codeBg;
                el.style.color = styles.textColor;
            });
        }
        
        // 监听主题切换消息
        window.addEventListener('message', function(event) {
            if (event.data.type === 'theme-change') {
                updateTheme(event.data.theme);
            }
        });
        
        // 初始化为浅色主题（默认）
        updateTheme('${initialTheme}');
        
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
        // 依赖映射
        const _deps = ${JSON.stringify(_deps)};
        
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
            
            // 替换外部依赖为CDN链接，使用dependencies参数
            Object.keys(_deps).forEach(depName => {
                // 使用简单的字符串替换，避免正则表达式转义问题
                processedCode = processedCode.replaceAll("from '" + depName + "'", "from '" + _deps[depName] + "'");
                processedCode = processedCode.replaceAll('from "' + depName + '"', "from '" + _deps[depName] + "'");
            });
            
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
        
        // 替换入口代码中的外部依赖
        Object.keys(_deps).forEach(depName => {
            // 使用简单的字符串替换，避免正则表达式转义问题
            entryCodeProcessed = entryCodeProcessed.replaceAll("from '" + depName + "'", "from '" + _deps[depName] + "'");
            entryCodeProcessed = entryCodeProcessed.replaceAll('from "' + depName + '"', "from '" + _deps[depName] + "'");
        });
        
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

    // 始终使用浅色主题初始化，然后通过postMessage更新
    const html = generateHTML(code, dependencies, 'light');
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);

    iframeRef.current.src = url;

    // 清理URL
    setTimeout(() => {
      URL.revokeObjectURL(url);
      setIsLoading(false);
    }, 1000);
  }, [code, dependencies, generateHTML]); // 移除theme依赖

  useEffect(() => {
    if (code && iframeRef.current) {
      renderPreview();
    }
  }, [code, renderPreview]);

  // 监听主题变化，通过postMessage更新iframe样式
  useEffect(() => {
    if (iframeRef.current?.contentWindow) {
      // 延迟发送消息，确保 iframe 已经加载完成
      const timer = setTimeout(() => {
        try {
          iframeRef.current?.contentWindow?.postMessage(
            {
              type: 'theme-change',
              theme: theme,
            },
            '*',
          );
        } catch (error) {
          console.warn('Failed to send theme message:', error);
        }
      }, 100); // 等待 iframe 加载完成

      return () => clearTimeout(timer);
    }
  }, [theme]);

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
          // 当iframe加载完成时，发送当前主题状态
          setTimeout(() => {
            iframeRef.current?.contentWindow?.postMessage(
              {
                type: 'theme-change',
                theme: theme,
              },
              '*',
            );
          }, 50);
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onError, onConsoleLog, theme]);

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
