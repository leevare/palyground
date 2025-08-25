import type React from 'react';
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';

interface SplitPaneProps {
  split: 'horizontal' | 'vertical';
  minSize: number;
  maxSize?: number;
  defaultSize: number | string;
  className?: string;
  children: [ReactNode, ReactNode];
}

const SplitPane: React.FC<SplitPaneProps> = ({ split, minSize, maxSize, defaultSize, className = '', children }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [size, setSize] = useState<number | string>(defaultSize);
  const splitPaneRef = useRef<HTMLDivElement>(null);
  const resizerRef = useRef<HTMLDivElement>(null);

  const isVertical = split === 'vertical';
  // const isHorizontal = split === 'horizontal';

  const convertSizeToPixels = useCallback((size: number | string, total: number): number => {
    if (typeof size === 'string' && size.endsWith('%')) {
      return (parseFloat(size) / 100) * total;
    }
    return typeof size === 'number' ? size : parseFloat(size);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !splitPaneRef.current) return;

      const splitPane = splitPaneRef.current;
      const rect = splitPane.getBoundingClientRect();

      let newSize: number;

      if (isVertical) {
        newSize = e.clientX - rect.left;
        const maxWidth = rect.width - (maxSize || rect.width);
        newSize = Math.max(minSize, Math.min(newSize, maxWidth));
      } else {
        newSize = e.clientY - rect.top;
        const maxHeight = rect.height - (maxSize || rect.height);
        newSize = Math.max(minSize, Math.min(newSize, maxHeight));
      }

      setSize(newSize);
    },
    [isDragging, isVertical, minSize, maxSize],
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = isVertical ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, handleMouseMove, handleMouseUp, isVertical]);

  const getRealSize = (): number => {
    if (!splitPaneRef.current) return 300;
    const rect = splitPaneRef.current.getBoundingClientRect();
    const totalSize = isVertical ? rect.width : rect.height;
    return convertSizeToPixels(size, totalSize);
  };

  const realSize = getRealSize();

  return (
    <div ref={splitPaneRef} className={`flex ${isVertical ? 'flex-row' : 'flex-col'} h-full w-full ${className}`}>
      <div
        className="flex-shrink-0"
        style={{
          [isVertical ? 'width' : 'height']: `${realSize}px`,
        }}
      >
        {children[0]}
      </div>

      <div
        ref={resizerRef}
        className={`flex-shrink-0 bg-gray-700 hover:bg-gray-600 cursor-${
          isVertical ? 'col' : 'row'
        }-resize transition-colors duration-150 ${isDragging ? 'bg-blue-500' : ''}`}
        style={{
          [isVertical ? 'width' : 'height']: '4px',
        }}
        onMouseDown={handleMouseDown}
      />

      <div className="flex-1 min-w-0 min-h-0">{children[1]}</div>
    </div>
  );
};

export default SplitPane;
