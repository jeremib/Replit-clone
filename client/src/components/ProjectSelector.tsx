import { useState, useEffect } from 'react';
import { Plus, Trash2, Code2, FileCode, Braces, Globe, FileText } from 'lucide-react';
import { api, Project, Template } from '../services/api';

interface ProjectSelectorProps {
  onSelectProject: (project: Project) => void;
}

const templateIcons: { [key: string]: React.ReactNode } = {
  javascript: <Braces className="w-6 h-6 text-yellow-400" />,
  typescript: <FileCode className="w-6 h-6 text-blue-400" />,
  python: <Code2 className="w-6 h-6 text-green-400" />,
  html: <Globe className="w-6 h-6 text-orange-400" />,
  blank: <FileText className="w-6 h-6 text-gray-400" />,
};

export function ProjectSelector({ onSelectProject }: ProjectSelectorProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showNewProject, setShowNewProject] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState('javascript');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [projectsData, templatesData] = await Promise.all([
        api.getProjects(),
        api.getTemplates(),
      ]);
      setProjects(projectsData);
      setTemplates(templatesData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;

    setCreating(true);
    try {
      const project = await api.createProject(newProjectName.trim(), selectedTemplate);
      setProjects([project, ...projects]);
      setShowNewProject(false);
      setNewProjectName('');
      onSelectProject(project);
    } catch (error) {
      console.error('Failed to create project:', error);
      alert('Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProject = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    if (!confirm('Are you sure you want to delete this project?')) return;

    try {
      await api.deleteProject(projectId);
      setProjects(projects.filter((p) => p.id !== projectId));
    } catch (error) {
      console.error('Failed to delete project:', error);
      alert('Failed to delete project');
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-replit-dark">
        <div className="w-12 h-12 border-4 border-replit-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-replit-dark overflow-auto">
      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Code2 className="w-10 h-10 text-replit-accent" />
              Replit Clone
            </h1>
            <p className="text-gray-400 mt-2">Build and run code in your browser</p>
          </div>
          <button
            onClick={() => setShowNewProject(true)}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            New Project
          </button>
        </div>

        {/* New Project Modal */}
        {showNewProject && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-replit-sidebar rounded-lg p-6 w-full max-w-md border border-replit-border">
              <h2 className="text-xl font-semibold text-white mb-4">Create New Project</h2>

              <div className="mb-4">
                <label className="block text-sm text-gray-400 mb-2">Project Name</label>
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="my-awesome-project"
                  className="input w-full"
                  autoFocus
                />
              </div>

              <div className="mb-6">
                <label className="block text-sm text-gray-400 mb-2">Template</label>
                <div className="grid grid-cols-2 gap-3">
                  {templates.map((template) => (
                    <button
                      key={template.id}
                      onClick={() => setSelectedTemplate(template.id)}
                      className={`p-4 rounded-lg border ${
                        selectedTemplate === template.id
                          ? 'border-replit-accent bg-replit-accent/10'
                          : 'border-replit-border hover:border-replit-accent/50'
                      } flex items-center gap-3 transition-colors`}
                    >
                      {templateIcons[template.id] || templateIcons.blank}
                      <span className="text-white">{template.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowNewProject(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreateProject}
                  disabled={!newProjectName.trim() || creating}
                  className="btn-primary flex-1 disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div className="text-center py-16">
            <Code2 className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h2 className="text-xl text-gray-400 mb-2">No projects yet</h2>
            <p className="text-gray-500 mb-6">Create your first project to get started</p>
            <button
              onClick={() => setShowNewProject(true)}
              className="btn-primary inline-flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              New Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((project) => (
              <div
                key={project.id}
                onClick={() => onSelectProject(project)}
                className="bg-replit-sidebar rounded-lg p-4 border border-replit-border hover:border-replit-accent/50 cursor-pointer transition-colors group"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {templateIcons[project.template] || templateIcons.blank}
                    <div>
                      <h3 className="text-white font-medium">{project.name}</h3>
                      <p className="text-gray-500 text-sm capitalize">{project.template}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleDeleteProject(e, project.id)}
                    className="p-2 rounded hover:bg-replit-hover opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-400" />
                  </button>
                </div>
                <p className="text-gray-500 text-xs">
                  Created {new Date(project.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
