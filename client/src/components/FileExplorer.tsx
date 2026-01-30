import { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
  Plus,
  FolderPlus,
  Trash2,
  Pencil,
} from 'lucide-react';
import { FileNode } from '../services/api';

interface FileExplorerProps {
  files: FileNode[];
  activeFile: string | null;
  onFileSelect: (path: string, name: string) => void;
  onCreateFile: (path: string) => void;
  onCreateFolder: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
}

const fileIcons: { [key: string]: string } = {
  js: '🟨',
  jsx: '⚛️',
  ts: '🔷',
  tsx: '⚛️',
  py: '🐍',
  rb: '💎',
  go: '🐹',
  rs: '🦀',
  html: '🌐',
  css: '🎨',
  json: '📋',
  md: '📝',
  txt: '📄',
  sh: '🐚',
  yml: '⚙️',
  yaml: '⚙️',
};

function getFileIcon(filename: string): string {
  const ext = filename.split('.').pop()?.toLowerCase() || '';
  return fileIcons[ext] || '📄';
}

interface FileTreeItemProps {
  node: FileNode;
  depth: number;
  activeFile: string | null;
  expandedFolders: Set<string>;
  onToggleFolder: (path: string) => void;
  onFileSelect: (path: string, name: string) => void;
  onCreateFile: (path: string) => void;
  onCreateFolder: (path: string) => void;
  onDeleteFile: (path: string) => void;
  onRenameFile: (oldPath: string, newPath: string) => void;
}

function FileTreeItem({
  node,
  depth,
  activeFile,
  expandedFolders,
  onToggleFolder,
  onFileSelect,
  onCreateFile,
  onCreateFolder,
  onDeleteFile,
  onRenameFile,
}: FileTreeItemProps) {
  const [showActions, setShowActions] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [newName, setNewName] = useState(node.name);

  const isExpanded = expandedFolders.has(node.path);
  const isActive = activeFile === node.path;

  const handleClick = () => {
    if (node.type === 'directory') {
      onToggleFolder(node.path);
    } else {
      onFileSelect(node.path, node.name);
    }
  };

  const handleRename = () => {
    if (newName && newName !== node.name) {
      const parentPath = node.path.includes('/')
        ? node.path.substring(0, node.path.lastIndexOf('/'))
        : '';
      const newPath = parentPath ? `${parentPath}/${newName}` : newName;
      onRenameFile(node.path, newPath);
    }
    setIsRenaming(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleRename();
    } else if (e.key === 'Escape') {
      setNewName(node.name);
      setIsRenaming(false);
    }
  };

  const handleCreateFile = (e: React.MouseEvent) => {
    e.stopPropagation();
    const fileName = prompt('Enter file name:');
    if (fileName) {
      const path = node.type === 'directory' ? `${node.path}/${fileName}` : fileName;
      onCreateFile(path);
    }
  };

  const handleCreateFolder = (e: React.MouseEvent) => {
    e.stopPropagation();
    const folderName = prompt('Enter folder name:');
    if (folderName) {
      const path = node.type === 'directory' ? `${node.path}/${folderName}` : folderName;
      onCreateFolder(path);
    }
  };

  return (
    <div>
      <div
        className={`file-tree-item ${isActive ? 'active' : ''}`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={handleClick}
        onMouseEnter={() => setShowActions(true)}
        onMouseLeave={() => setShowActions(false)}
      >
        {node.type === 'directory' ? (
          <>
            {isExpanded ? (
              <ChevronDown className="w-4 h-4 text-gray-400 flex-shrink-0" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400 flex-shrink-0" />
            )}
            {isExpanded ? (
              <FolderOpen className="w-4 h-4 text-yellow-400 flex-shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-yellow-400 flex-shrink-0" />
            )}
          </>
        ) : (
          <>
            <span className="w-4 flex-shrink-0" />
            <span className="text-sm flex-shrink-0">{getFileIcon(node.name)}</span>
          </>
        )}

        {isRenaming ? (
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={handleKeyDown}
            className="bg-replit-darker border border-replit-accent rounded px-1 text-sm text-white flex-1 min-w-0"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="text-sm text-gray-300 truncate flex-1">{node.name}</span>
        )}

        {showActions && !isRenaming && (
          <div className="flex items-center gap-1 ml-auto">
            {node.type === 'directory' && (
              <>
                <button
                  onClick={handleCreateFile}
                  className="p-1 hover:bg-replit-hover rounded"
                  title="New File"
                >
                  <Plus className="w-3 h-3 text-gray-400" />
                </button>
                <button
                  onClick={handleCreateFolder}
                  className="p-1 hover:bg-replit-hover rounded"
                  title="New Folder"
                >
                  <FolderPlus className="w-3 h-3 text-gray-400" />
                </button>
              </>
            )}
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsRenaming(true);
              }}
              className="p-1 hover:bg-replit-hover rounded"
              title="Rename"
            >
              <Pencil className="w-3 h-3 text-gray-400" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDeleteFile(node.path);
              }}
              className="p-1 hover:bg-replit-hover rounded"
              title="Delete"
            >
              <Trash2 className="w-3 h-3 text-gray-400 hover:text-red-400" />
            </button>
          </div>
        )}
      </div>

      {node.type === 'directory' && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              depth={depth + 1}
              activeFile={activeFile}
              expandedFolders={expandedFolders}
              onToggleFolder={onToggleFolder}
              onFileSelect={onFileSelect}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
              onDeleteFile={onDeleteFile}
              onRenameFile={onRenameFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileExplorer({
  files,
  activeFile,
  onFileSelect,
  onCreateFile,
  onCreateFolder,
  onDeleteFile,
  onRenameFile,
}: FileExplorerProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  const toggleFolder = (path: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });
  };

  const handleCreateFileRoot = () => {
    const fileName = prompt('Enter file name:');
    if (fileName) {
      onCreateFile(fileName);
    }
  };

  const handleCreateFolderRoot = () => {
    const folderName = prompt('Enter folder name:');
    if (folderName) {
      onCreateFolder(folderName);
    }
  };

  return (
    <div className="h-full bg-replit-sidebar flex flex-col">
      {/* Header */}
      <div className="h-10 flex items-center justify-between px-3 border-b border-replit-border">
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
          Files
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={handleCreateFileRoot}
            className="p-1 hover:bg-replit-hover rounded"
            title="New File"
          >
            <Plus className="w-4 h-4 text-gray-400" />
          </button>
          <button
            onClick={handleCreateFolderRoot}
            className="p-1 hover:bg-replit-hover rounded"
            title="New Folder"
          >
            <FolderPlus className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </div>

      {/* File Tree */}
      <div className="flex-1 overflow-auto py-2">
        {files.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-500 text-sm">
            <File className="w-8 h-8 mx-auto mb-2 opacity-50" />
            No files yet
          </div>
        ) : (
          files.map((node) => (
            <FileTreeItem
              key={node.path}
              node={node}
              depth={0}
              activeFile={activeFile}
              expandedFolders={expandedFolders}
              onToggleFolder={toggleFolder}
              onFileSelect={onFileSelect}
              onCreateFile={onCreateFile}
              onCreateFolder={onCreateFolder}
              onDeleteFile={onDeleteFile}
              onRenameFile={onRenameFile}
            />
          ))
        )}
      </div>
    </div>
  );
}
