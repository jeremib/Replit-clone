import { useState, useEffect, useCallback } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import { ArrowLeft, Play, Square, Terminal as TerminalIcon } from 'lucide-react';
import { FileExplorer } from './FileExplorer';
import { CodeEditor } from './CodeEditor';
import { OutputPanel } from './OutputPanel';
import { Terminal } from './Terminal';
import { api, Project, FileNode } from '../services/api';
import { socketService } from '../services/socket';

interface IDEProps {
  project: Project;
  onBackToProjects: () => void;
}

interface OpenFile {
  path: string;
  name: string;
  content: string;
  isDirty: boolean;
}

export function IDE({ project, onBackToProjects }: IDEProps) {
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [openFiles, setOpenFiles] = useState<OpenFile[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(null);
  const [output, setOutput] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [showTerminal, setShowTerminal] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Connect to socket and join project
    socketService.connect();
    socketService.joinProject(project.id);

    // Load file tree
    loadFileTree();

    // Setup socket listeners
    socketService.onCodeOutput(handleCodeOutput);
    socketService.onCodeExit(handleCodeExit);

    return () => {
      socketService.leaveProject(project.id);
      socketService.removeAllListeners();
    };
  }, [project.id]);

  const loadFileTree = async () => {
    try {
      const tree = await api.getFileTree(project.id);
      setFileTree(tree);

      // Auto-open first file
      const firstFile = findFirstFile(tree);
      if (firstFile) {
        await openFile(firstFile.path, firstFile.name);
      }
    } catch (error) {
      console.error('Failed to load file tree:', error);
    } finally {
      setLoading(false);
    }
  };

  const findFirstFile = (nodes: FileNode[]): FileNode | null => {
    for (const node of nodes) {
      if (node.type === 'file') {
        return node;
      }
      if (node.children) {
        const found = findFirstFile(node.children);
        if (found) return found;
      }
    }
    return null;
  };

  const openFile = async (path: string, name: string) => {
    // Check if already open
    const existing = openFiles.find((f) => f.path === path);
    if (existing) {
      setActiveFile(path);
      return;
    }

    try {
      const content = await api.getFileContent(project.id, path);
      setOpenFiles((prev) => [...prev, { path, name, content, isDirty: false }]);
      setActiveFile(path);
    } catch (error) {
      console.error('Failed to open file:', error);
    }
  };

  const closeFile = (path: string) => {
    const file = openFiles.find((f) => f.path === path);
    if (file?.isDirty) {
      if (!confirm('You have unsaved changes. Close anyway?')) {
        return;
      }
    }

    setOpenFiles((prev) => prev.filter((f) => f.path !== path));
    if (activeFile === path) {
      const remaining = openFiles.filter((f) => f.path !== path);
      setActiveFile(remaining.length > 0 ? remaining[remaining.length - 1].path : null);
    }
  };

  const updateFileContent = (path: string, content: string) => {
    setOpenFiles((prev) =>
      prev.map((f) =>
        f.path === path ? { ...f, content, isDirty: true } : f
      )
    );
  };

  const saveFile = async (path: string) => {
    const file = openFiles.find((f) => f.path === path);
    if (!file) return;

    try {
      await api.saveFile(project.id, path, file.content);
      setOpenFiles((prev) =>
        prev.map((f) =>
          f.path === path ? { ...f, isDirty: false } : f
        )
      );
    } catch (error) {
      console.error('Failed to save file:', error);
      alert('Failed to save file');
    }
  };

  const handleCodeOutput = useCallback((data: { type: string; data: string }) => {
    setOutput((prev) => [...prev, data.data]);
  }, []);

  const handleCodeExit = useCallback((data: { code: number }) => {
    setIsRunning(false);
    setOutput((prev) => [
      ...prev,
      `\n\nProcess exited with code ${data.code}`,
    ]);
  }, []);

  const runCode = async () => {
    if (!activeFile) return;

    // Save file first
    await saveFile(activeFile);

    // Clear output and run
    setOutput([]);
    setIsRunning(true);

    // Detect language from file extension
    const ext = activeFile.split('.').pop() || '';
    const languageMap: { [key: string]: string } = {
      js: 'javascript',
      mjs: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      py: 'python',
      rb: 'ruby',
      php: 'php',
      go: 'go',
      rs: 'rust',
      sh: 'bash',
      c: 'c',
      cpp: 'cpp',
      cc: 'cpp',
    };

    const language = languageMap[ext] || 'javascript';
    socketService.runCode(project.id, activeFile, language);
  };

  const stopCode = () => {
    socketService.stopCode();
    setIsRunning(false);
  };

  const handleCreateFile = async (path: string) => {
    try {
      await api.createFile(project.id, path);
      await loadFileTree();
      await openFile(path, path.split('/').pop() || path);
    } catch (error) {
      console.error('Failed to create file:', error);
      alert('Failed to create file');
    }
  };

  const handleCreateFolder = async (path: string) => {
    try {
      await api.createDirectory(project.id, path);
      await loadFileTree();
    } catch (error) {
      console.error('Failed to create folder:', error);
      alert('Failed to create folder');
    }
  };

  const handleDeleteFile = async (path: string) => {
    if (!confirm(`Are you sure you want to delete ${path}?`)) return;

    try {
      await api.deleteFile(project.id, path);
      await loadFileTree();
      closeFile(path);
    } catch (error) {
      console.error('Failed to delete file:', error);
      alert('Failed to delete file');
    }
  };

  const handleRenameFile = async (oldPath: string, newPath: string) => {
    try {
      await api.renameFile(project.id, oldPath, newPath);
      await loadFileTree();

      // Update open file if renamed
      setOpenFiles((prev) =>
        prev.map((f) =>
          f.path === oldPath
            ? { ...f, path: newPath, name: newPath.split('/').pop() || newPath }
            : f
        )
      );
      if (activeFile === oldPath) {
        setActiveFile(newPath);
      }
    } catch (error) {
      console.error('Failed to rename file:', error);
      alert('Failed to rename file');
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-replit-dark">
        <div className="w-12 h-12 border-4 border-replit-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const currentFile = openFiles.find((f) => f.path === activeFile);

  return (
    <div className="h-screen w-screen flex flex-col bg-replit-dark">
      {/* Header */}
      <header className="h-12 bg-replit-sidebar border-b border-replit-border flex items-center justify-between px-4">
        <div className="flex items-center gap-4">
          <button
            onClick={onBackToProjects}
            className="p-2 rounded hover:bg-replit-hover transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-400" />
          </button>
          <div>
            <h1 className="text-white font-medium">{project.name}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTerminal(!showTerminal)}
            className={`p-2 rounded transition-colors ${
              showTerminal ? 'bg-replit-accent text-white' : 'hover:bg-replit-hover text-gray-400'
            }`}
            title="Toggle Terminal"
          >
            <TerminalIcon className="w-5 h-5" />
          </button>
          {isRunning ? (
            <button
              onClick={stopCode}
              className="flex items-center gap-2 px-4 py-2 bg-replit-red text-white rounded-md hover:bg-red-600 transition-colors"
            >
              <Square className="w-4 h-4" />
              Stop
            </button>
          ) : (
            <button
              onClick={runCode}
              disabled={!activeFile}
              className="flex items-center gap-2 px-4 py-2 bg-replit-green text-white rounded-md hover:bg-green-600 transition-colors disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              Run
            </button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-hidden">
        <PanelGroup direction="horizontal">
          {/* File Explorer */}
          <Panel defaultSize={20} minSize={15} maxSize={40}>
            <FileExplorer
              files={fileTree}
              activeFile={activeFile}
              onFileSelect={openFile}
              onCreateFile={handleCreateFile}
              onCreateFolder={handleCreateFolder}
              onDeleteFile={handleDeleteFile}
              onRenameFile={handleRenameFile}
            />
          </Panel>

          <PanelResizeHandle className="w-1 bg-replit-border hover:bg-replit-accent transition-colors" />

          {/* Editor & Output */}
          <Panel defaultSize={80}>
            <PanelGroup direction="vertical">
              {/* Editor */}
              <Panel defaultSize={showTerminal ? 60 : 70} minSize={30}>
                <CodeEditor
                  openFiles={openFiles}
                  activeFile={activeFile}
                  onFileSelect={setActiveFile}
                  onFileClose={closeFile}
                  onContentChange={updateFileContent}
                  onSave={saveFile}
                />
              </Panel>

              <PanelResizeHandle className="h-1 bg-replit-border hover:bg-replit-accent transition-colors" />

              {/* Output */}
              <Panel defaultSize={showTerminal ? 20 : 30} minSize={10}>
                <OutputPanel output={output} isRunning={isRunning} />
              </Panel>

              {/* Terminal */}
              {showTerminal && (
                <>
                  <PanelResizeHandle className="h-1 bg-replit-border hover:bg-replit-accent transition-colors" />
                  <Panel defaultSize={20} minSize={10}>
                    <Terminal projectId={project.id} />
                  </Panel>
                </>
              )}
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>
    </div>
  );
}
