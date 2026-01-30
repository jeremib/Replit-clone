import fs from 'fs';
import path from 'path';

const PROJECTS_DIR = path.join(process.cwd(), 'projects');

export function ensureProjectsDir(): void {
  if (!fs.existsSync(PROJECTS_DIR)) {
    fs.mkdirSync(PROJECTS_DIR, { recursive: true });
  }
}

export function getProjectPath(projectId: string): string {
  return path.join(PROJECTS_DIR, projectId);
}

export function getFilePath(projectId: string, filePath: string): string {
  // Prevent directory traversal attacks
  const normalizedPath = path.normalize(filePath).replace(/^(\.\.[\/\\])+/, '');
  return path.join(PROJECTS_DIR, projectId, normalizedPath);
}

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
}

export function getFileTree(dirPath: string, basePath: string = ''): FileNode[] {
  const items = fs.readdirSync(dirPath, { withFileTypes: true });
  const nodes: FileNode[] = [];

  for (const item of items) {
    // Skip hidden files and node_modules
    if (item.name.startsWith('.') || item.name === 'node_modules') {
      continue;
    }

    const relativePath = path.join(basePath, item.name);
    const fullPath = path.join(dirPath, item.name);

    if (item.isDirectory()) {
      nodes.push({
        name: item.name,
        path: relativePath,
        type: 'directory',
        children: getFileTree(fullPath, relativePath),
      });
    } else {
      nodes.push({
        name: item.name,
        path: relativePath,
        type: 'file',
      });
    }
  }

  // Sort: directories first, then files, alphabetically
  return nodes.sort((a, b) => {
    if (a.type !== b.type) {
      return a.type === 'directory' ? -1 : 1;
    }
    return a.name.localeCompare(b.name);
  });
}

export function readFile(fullPath: string): string {
  return fs.readFileSync(fullPath, 'utf-8');
}

export function writeFile(fullPath: string, content: string): void {
  const dir = path.dirname(fullPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(fullPath, content, 'utf-8');
}

export function deleteFile(fullPath: string): void {
  if (fs.existsSync(fullPath)) {
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      fs.rmSync(fullPath, { recursive: true });
    } else {
      fs.unlinkSync(fullPath);
    }
  }
}

export function createDirectory(fullPath: string): void {
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
}

export function renameFile(oldPath: string, newPath: string): void {
  const dir = path.dirname(newPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.renameSync(oldPath, newPath);
}

export function fileExists(fullPath: string): boolean {
  return fs.existsSync(fullPath);
}

export function isDirectory(fullPath: string): boolean {
  return fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory();
}
