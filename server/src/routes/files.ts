import { Router, Request, Response } from 'express';
import {
  getFilePath,
  getProjectPath,
  getFileTree,
  readFile,
  writeFile,
  deleteFile,
  createDirectory,
  renameFile,
  fileExists,
  isDirectory,
} from '../utils/fileSystem';

export const fileRouter = Router();

// Get file tree for a project
fileRouter.get('/:projectId/tree', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const projectPath = getProjectPath(projectId);

    if (!fileExists(projectPath)) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const tree = getFileTree(projectPath);
    res.json(tree);
  } catch (error) {
    console.error('Error getting file tree:', error);
    res.status(500).json({ error: 'Failed to get file tree' });
  }
});

// Read file content
fileRouter.get('/:projectId/content', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const filePath = req.query.path as string;

    if (!filePath) {
      return res.status(400).json({ error: 'File path is required' });
    }

    const fullPath = getFilePath(projectId, filePath);

    if (!fileExists(fullPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (isDirectory(fullPath)) {
      return res.status(400).json({ error: 'Path is a directory' });
    }

    const content = readFile(fullPath);
    res.json({ content });
  } catch (error) {
    console.error('Error reading file:', error);
    res.status(500).json({ error: 'Failed to read file' });
  }
});

// Create or update file
fileRouter.post('/:projectId/content', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { path: filePath, content } = req.body;

    if (!filePath) {
      return res.status(400).json({ error: 'File path is required' });
    }

    const fullPath = getFilePath(projectId, filePath);
    writeFile(fullPath, content || '');

    res.json({ success: true, path: filePath });
  } catch (error) {
    console.error('Error writing file:', error);
    res.status(500).json({ error: 'Failed to write file' });
  }
});

// Create directory
fileRouter.post('/:projectId/directory', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { path: dirPath } = req.body;

    if (!dirPath) {
      return res.status(400).json({ error: 'Directory path is required' });
    }

    const fullPath = getFilePath(projectId, dirPath);
    createDirectory(fullPath);

    res.json({ success: true, path: dirPath });
  } catch (error) {
    console.error('Error creating directory:', error);
    res.status(500).json({ error: 'Failed to create directory' });
  }
});

// Rename/move file or directory
fileRouter.put('/:projectId/rename', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { oldPath, newPath } = req.body;

    if (!oldPath || !newPath) {
      return res.status(400).json({ error: 'Both oldPath and newPath are required' });
    }

    const fullOldPath = getFilePath(projectId, oldPath);
    const fullNewPath = getFilePath(projectId, newPath);

    if (!fileExists(fullOldPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    renameFile(fullOldPath, fullNewPath);

    res.json({ success: true, oldPath, newPath });
  } catch (error) {
    console.error('Error renaming file:', error);
    res.status(500).json({ error: 'Failed to rename file' });
  }
});

// Delete file or directory
fileRouter.delete('/:projectId', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const filePath = req.query.path as string;

    if (!filePath) {
      return res.status(400).json({ error: 'File path is required' });
    }

    const fullPath = getFilePath(projectId, filePath);

    if (!fileExists(fullPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    deleteFile(fullPath);

    res.json({ success: true, path: filePath });
  } catch (error) {
    console.error('Error deleting file:', error);
    res.status(500).json({ error: 'Failed to delete file' });
  }
});
