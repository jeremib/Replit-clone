import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs';
import path from 'path';
import {
  getProjectPath,
  ensureProjectsDir,
  fileExists,
  deleteFile,
  writeFile,
} from '../utils/fileSystem';

export const projectRouter = Router();

interface ProjectTemplate {
  name: string;
  files: { [key: string]: string };
}

const templates: { [key: string]: ProjectTemplate } = {
  javascript: {
    name: 'JavaScript',
    files: {
      'index.js': `// Welcome to your JavaScript project!
console.log("Hello, World!");

// Try editing this file and running it
const add = (a, b) => a + b;
console.log("2 + 3 =", add(2, 3));
`,
      'README.md': `# JavaScript Project

This is a simple JavaScript project. Edit \`index.js\` to get started!
`,
    },
  },
  python: {
    name: 'Python',
    files: {
      'main.py': `# Welcome to your Python project!
print("Hello, World!")

# Try editing this file and running it
def add(a, b):
    return a + b

print(f"2 + 3 = {add(2, 3)}")
`,
      'README.md': `# Python Project

This is a simple Python project. Edit \`main.py\` to get started!
`,
    },
  },
  typescript: {
    name: 'TypeScript',
    files: {
      'index.ts': `// Welcome to your TypeScript project!
console.log("Hello, World!");

// Try editing this file and running it
const add = (a: number, b: number): number => a + b;
console.log("2 + 3 =", add(2, 3));

interface User {
  name: string;
  age: number;
}

const user: User = { name: "Alice", age: 25 };
console.log("User:", user);
`,
      'tsconfig.json': `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "outDir": "./dist"
  }
}
`,
      'README.md': `# TypeScript Project

This is a simple TypeScript project. Edit \`index.ts\` to get started!
`,
    },
  },
  html: {
    name: 'HTML/CSS/JS',
    files: {
      'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My Web Project</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div class="container">
    <h1>Welcome to Your Web Project!</h1>
    <p>Edit the HTML, CSS, and JavaScript files to build something amazing.</p>
    <button id="clickMe">Click Me!</button>
    <p id="output"></p>
  </div>
  <script src="script.js"></script>
</body>
</html>
`,
      'style.css': `* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.container {
  background: white;
  padding: 2rem 3rem;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 500px;
}

h1 {
  color: #333;
  margin-bottom: 1rem;
}

p {
  color: #666;
  margin-bottom: 1.5rem;
}

button {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  padding: 12px 24px;
  border-radius: 6px;
  font-size: 1rem;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
}

button:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

#output {
  margin-top: 1rem;
  font-weight: bold;
  color: #667eea;
}
`,
      'script.js': `// JavaScript for your web project
let clickCount = 0;

document.getElementById('clickMe').addEventListener('click', () => {
  clickCount++;
  const output = document.getElementById('output');
  output.textContent = \`You clicked \${clickCount} time\${clickCount === 1 ? '' : 's'}!\`;
});

console.log('Web project loaded!');
`,
      'README.md': `# HTML/CSS/JS Project

This is a web project with HTML, CSS, and JavaScript.
Open \`index.html\` in a browser or use the preview feature!
`,
    },
  },
  blank: {
    name: 'Blank',
    files: {
      'README.md': `# My Project

Start building your project here!
`,
    },
  },
};

// List all projects
projectRouter.get('/', (req: Request, res: Response) => {
  try {
    ensureProjectsDir();
    const projectsDir = path.join(process.cwd(), 'projects');
    const projects = fs.readdirSync(projectsDir, { withFileTypes: true })
      .filter(dirent => dirent.isDirectory())
      .map(dirent => {
        const metaPath = path.join(projectsDir, dirent.name, '.replit-meta.json');
        let meta = { name: dirent.name, template: 'blank', createdAt: new Date().toISOString() };
        if (fs.existsSync(metaPath)) {
          try {
            meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
          } catch (e) {
            // Use default meta
          }
        }
        return {
          id: dirent.name,
          ...meta,
        };
      });

    res.json(projects);
  } catch (error) {
    console.error('Error listing projects:', error);
    res.status(500).json({ error: 'Failed to list projects' });
  }
});

// Get available templates
projectRouter.get('/templates', (req: Request, res: Response) => {
  const templateList = Object.entries(templates).map(([id, template]) => ({
    id,
    name: template.name,
  }));
  res.json(templateList);
});

// Create a new project
projectRouter.post('/', (req: Request, res: Response) => {
  try {
    const { name, template = 'blank' } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const projectId = uuidv4();
    const projectPath = getProjectPath(projectId);

    // Create project directory
    fs.mkdirSync(projectPath, { recursive: true });

    // Create template files
    const templateData = templates[template] || templates.blank;
    for (const [filePath, content] of Object.entries(templateData.files)) {
      writeFile(path.join(projectPath, filePath), content);
    }

    // Create project metadata
    const meta = {
      name,
      template,
      createdAt: new Date().toISOString(),
    };
    writeFile(path.join(projectPath, '.replit-meta.json'), JSON.stringify(meta, null, 2));

    res.json({
      id: projectId,
      ...meta,
    });
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Get project details
projectRouter.get('/:projectId', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const projectPath = getProjectPath(projectId);

    if (!fileExists(projectPath)) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const metaPath = path.join(projectPath, '.replit-meta.json');
    let meta = { name: projectId, template: 'blank', createdAt: new Date().toISOString() };

    if (fs.existsSync(metaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
      } catch (e) {
        // Use default meta
      }
    }

    res.json({
      id: projectId,
      ...meta,
    });
  } catch (error) {
    console.error('Error getting project:', error);
    res.status(500).json({ error: 'Failed to get project' });
  }
});

// Delete a project
projectRouter.delete('/:projectId', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const projectPath = getProjectPath(projectId);

    if (!fileExists(projectPath)) {
      return res.status(404).json({ error: 'Project not found' });
    }

    deleteFile(projectPath);

    res.json({ success: true, id: projectId });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

// Update project metadata
projectRouter.put('/:projectId', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { name } = req.body;
    const projectPath = getProjectPath(projectId);

    if (!fileExists(projectPath)) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const metaPath = path.join(projectPath, '.replit-meta.json');
    let meta = { name: projectId, template: 'blank', createdAt: new Date().toISOString() };

    if (fs.existsSync(metaPath)) {
      try {
        meta = JSON.parse(fs.readFileSync(metaPath, 'utf-8'));
      } catch (e) {
        // Use default meta
      }
    }

    if (name) {
      meta.name = name;
    }

    writeFile(metaPath, JSON.stringify(meta, null, 2));

    res.json({
      id: projectId,
      ...meta,
    });
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ error: 'Failed to update project' });
  }
});
