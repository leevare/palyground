import type React from 'react';
import { CompilerProvider } from './CompilerContext';
import { EditorProvider } from './EditorContext';
import { FileSystemProvider } from './FileSystemContext';
import { ThemeProvider } from './ThemeContext';

interface AppProvidersProps {
  children: React.ReactNode;
}

export const AppProviders: React.FC<AppProvidersProps> = ({ children }) => {
  return (
    <ThemeProvider>
      <FileSystemProvider>
        <EditorProvider>
          <CompilerProvider>{children}</CompilerProvider>
        </EditorProvider>
      </FileSystemProvider>
    </ThemeProvider>
  );
};
