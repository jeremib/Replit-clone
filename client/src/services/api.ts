const API_BASE = '/api';

export interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'directory';
  children?: FileNode[];
}

export interface Project {
  id: string;
  name: string;
  template: string;
  createdAt: string;
}

export interface Template {
  id: string;
  name: string;
}

class ApiService {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }

  // Projects
  async getProjects(): Promise<Project[]> {
    return this.request<Project[]>('/projects');
  }

  async getProject(projectId: string): Promise<Project> {
    return this.request<Project>(`/projects/${projectId}`);
  }

  async createProject(name: string, template: string): Promise<Project> {
    return this.request<Project>('/projects', {
      method: 'POST',
      body: JSON.stringify({ name, template }),
    });
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.request(`/projects/${projectId}`, {
      method: 'DELETE',
    });
  }

  async getTemplates(): Promise<Template[]> {
    return this.request<Template[]>('/projects/templates');
  }

  // Files
  async getFileTree(projectId: string): Promise<FileNode[]> {
    return this.request<FileNode[]>(`/files/${projectId}/tree`);
  }

  async getFileContent(projectId: string, filePath: string): Promise<string> {
    const result = await this.request<{ content: string }>(
      `/files/${projectId}/content?path=${encodeURIComponent(filePath)}`
    );
    return result.content;
  }

  async saveFile(projectId: string, filePath: string, content: string): Promise<void> {
    await this.request(`/files/${projectId}/content`, {
      method: 'POST',
      body: JSON.stringify({ path: filePath, content }),
    });
  }

  async createFile(projectId: string, filePath: string): Promise<void> {
    await this.request(`/files/${projectId}/content`, {
      method: 'POST',
      body: JSON.stringify({ path: filePath, content: '' }),
    });
  }

  async createDirectory(projectId: string, dirPath: string): Promise<void> {
    await this.request(`/files/${projectId}/directory`, {
      method: 'POST',
      body: JSON.stringify({ path: dirPath }),
    });
  }

  async renameFile(projectId: string, oldPath: string, newPath: string): Promise<void> {
    await this.request(`/files/${projectId}/rename`, {
      method: 'PUT',
      body: JSON.stringify({ oldPath, newPath }),
    });
  }

  async deleteFile(projectId: string, filePath: string): Promise<void> {
    await this.request(`/files/${projectId}?path=${encodeURIComponent(filePath)}`, {
      method: 'DELETE',
    });
  }
}

export const api = new ApiService();
