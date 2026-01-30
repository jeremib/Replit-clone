import { useState, useEffect } from 'react';
import { IDE } from './components/IDE';
import { ProjectSelector } from './components/ProjectSelector';
import { api, Project } from './services/api';

function App() {
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing projects
    const checkProjects = async () => {
      try {
        const projects = await api.getProjects();
        if (projects.length > 0) {
          // Auto-select the most recent project
          setCurrentProject(projects[0]);
        }
      } catch (error) {
        console.error('Failed to load projects:', error);
      } finally {
        setLoading(false);
      }
    };

    checkProjects();
  }, []);

  const handleProjectSelect = (project: Project) => {
    setCurrentProject(project);
  };

  const handleBackToProjects = () => {
    setCurrentProject(null);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-replit-dark">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-replit-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentProject) {
    return <ProjectSelector onSelectProject={handleProjectSelect} />;
  }

  return (
    <IDE
      project={currentProject}
      onBackToProjects={handleBackToProjects}
    />
  );
}

export default App;
