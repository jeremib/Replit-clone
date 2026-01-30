import { useCallback, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { X, Circle } from 'lucide-react';

interface OpenFile {
  path: string;
  name: string;
  content: string;
  isDirty: boolean;
}

interface CodeEditorProps {
  openFiles: OpenFile[];
  activeFile: string | null;
  onFileSelect: (path: string) => void;
  onFileClose: (path: string) => void;
  onContentChange: (path: string, content: string) => void;
  onSave: (path: string) => void;
}

const languageMap: { [key: string]: string } = {
  js: 'javascript',
  mjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  py: 'python',
  rb: 'ruby',
  php: 'php',
  go: 'go',
  rs: 'rust',
  html: 'html',
  htm: 'html',
  css: 'css',
  scss: 'scss',
  sass: 'sass',
  less: 'less',
  json: 'json',
  md: 'markdown',
  markdown: 'markdown',
  xml: 'xml',
  yaml: 'yaml',
  yml: 'yaml',
  sh: 'shell',
  bash: 'shell',
  sql: 'sql',
  c: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  h: 'c',
  hpp: 'cpp',
  java: 'java',
  kt: 'kotlin',
  swift: 'swift',
};

function getLanguage(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return languageMap[ext] || 'plaintext';
}

export function CodeEditor({
  openFiles,
  activeFile,
  onFileSelect,
  onFileClose,
  onContentChange,
  onSave,
}: CodeEditorProps) {
  const currentFile = openFiles.find((f) => f.path === activeFile);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        if (activeFile) {
          onSave(activeFile);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeFile, onSave]);

  const handleEditorChange = useCallback(
    (value: string | undefined) => {
      if (activeFile && value !== undefined) {
        onContentChange(activeFile, value);
      }
    },
    [activeFile, onContentChange]
  );

  return (
    <div className="h-full flex flex-col bg-replit-dark">
      {/* Tabs */}
      <div className="h-9 bg-replit-sidebar border-b border-replit-border flex items-center overflow-x-auto">
        {openFiles.map((file) => (
          <div
            key={file.path}
            className={`flex items-center gap-2 px-3 h-full border-r border-replit-border cursor-pointer group ${
              activeFile === file.path
                ? 'bg-replit-dark text-white'
                : 'text-gray-400 hover:text-white hover:bg-replit-hover'
            }`}
            onClick={() => onFileSelect(file.path)}
          >
            <span className="text-sm whitespace-nowrap">{file.name}</span>
            {file.isDirty && (
              <Circle className="w-2 h-2 fill-current text-replit-accent" />
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFileClose(file.path);
              }}
              className="p-0.5 rounded hover:bg-replit-hover opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>

      {/* Editor */}
      <div className="flex-1">
        {currentFile ? (
          <Editor
            height="100%"
            language={getLanguage(currentFile.name)}
            value={currentFile.content}
            onChange={handleEditorChange}
            theme="vs-dark"
            options={{
              fontSize: 14,
              fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
              fontLigatures: true,
              minimap: { enabled: true },
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              automaticLayout: true,
              tabSize: 2,
              insertSpaces: true,
              renderWhitespace: 'selection',
              cursorBlinking: 'smooth',
              cursorSmoothCaretAnimation: 'on',
              smoothScrolling: true,
              padding: { top: 8, bottom: 8 },
              lineNumbers: 'on',
              glyphMargin: true,
              folding: true,
              lineDecorationsWidth: 10,
              lineNumbersMinChars: 4,
              renderLineHighlight: 'all',
              bracketPairColorization: { enabled: true },
              guides: {
                bracketPairs: true,
                indentation: true,
              },
            }}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-gray-500">
            <div className="text-center">
              <p className="text-lg mb-2">No file open</p>
              <p className="text-sm">Select a file from the explorer to start editing</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
