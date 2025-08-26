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

  const convertSizeToPixels = useCallback((size: number | string, total: number): number => {
    if (typeof size === 'string' && size.endsWith('%')) {
      return (parseFloat(size) / 100) * total;
    }
    return typeof size === 'number' ? size : parseFloat(size);
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !splitPaneRef.current) return;

      e.preventDefault();
      e.stopPropagation();

      const splitPane = splitPaneRef.current;
      const rect = splitPane.getBoundingClientRect();

      let newSize: number;

      if (isVertical) {
        newSize = e.clientX - rect.left;
        const maxSizeValue = maxSize || rect.width - 100; // 留100px给另一个面板
        newSize = Math.max(minSize, Math.min(newSize, maxSizeValue));
      } else {
        newSize = e.clientY - rect.top;
        const maxSizeValue = maxSize || rect.height - 100; // 留100px给另一个面板
        newSize = Math.max(minSize, Math.min(newSize, maxSizeValue));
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
      const handleMouseMovePassive = (e: MouseEvent) => handleMouseMove(e);
      document.addEventListener('mousemove', handleMouseMovePassive, { passive: false });
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = isVertical ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';

      return () => {
        document.removeEventListener('mousemove', handleMouseMovePassive);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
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
        className="flex-shrink-0 overflow-hidden"
        style={{
          [isVertical ? 'width' : 'height']: `${realSize}px`,
        }}
      >
        {children[0]}
      </div>

      <div
        ref={resizerRef}
        className={`Resizer ${isVertical ? 'vertical' : 'horizontal'} flex-shrink-0 select-none ${isDragging ? 'opacity-100' : ''}`}
        style={{
          [isVertical ? 'width' : 'height']: '4px',
          zIndex: 10,
          position: 'relative',
        }}
        onMouseDown={handleMouseDown}
      />

      <div className="flex-1 min-w-0 min-h-0 overflow-hidden">{children[1]}</div>
    </div>
  );
};

export default SplitPane;
