# Replit Clone

A web-based IDE similar to Replit, built with React, TypeScript, and Node.js.

## Features

- **Monaco Editor**: The same powerful code editor used in VS Code
- **Multi-language Support**: Run JavaScript, TypeScript, Python, and more
- **File Explorer**: Create, rename, delete files and folders
- **Integrated Terminal**: Full terminal access within the browser
- **Real-time Output**: See your code output as it runs
- **Project Templates**: Quick start with JavaScript, Python, TypeScript, or HTML templates
- **Dark Theme**: Beautiful dark UI inspired by Replit

## Tech Stack

### Frontend
- React 18 with TypeScript
- Vite for fast development
- Monaco Editor for code editing
- xterm.js for terminal emulation
- Tailwind CSS for styling
- Socket.io client for real-time communication

### Backend
- Node.js with Express
- TypeScript
- Socket.io for WebSocket support
- Child process spawning for code execution

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd Replit-clone
```

2. Install all dependencies:
```bash
npm run install:all
```

3. Start the development server:
```bash
npm run dev
```

4. Open your browser and navigate to `http://localhost:5173`

### Available Scripts

- `npm run dev` - Start both frontend and backend in development mode
- `npm run dev:server` - Start only the backend server
- `npm run dev:client` - Start only the frontend
- `npm run build` - Build both frontend and backend for production
- `npm start` - Start the production server

## Project Structure

```
Replit-clone/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   │   ├── IDE.tsx           # Main IDE layout
│   │   │   ├── FileExplorer.tsx  # File tree sidebar
│   │   │   ├── CodeEditor.tsx    # Monaco editor wrapper
│   │   │   ├── OutputPanel.tsx   # Code output display
│   │   │   ├── Terminal.tsx      # Terminal emulator
│   │   │   └── ProjectSelector.tsx # Project list/create
│   │   ├── services/       # API and socket services
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
├── server/                 # Node.js backend
│   ├── src/
│   │   ├── routes/         # Express routes
│   │   │   ├── files.ts    # File operations API
│   │   │   └── projects.ts # Project management API
│   │   ├── services/       # Business logic
│   │   │   ├── codeRunner.ts  # Code execution
│   │   │   └── terminal.ts    # Terminal service
│   │   ├── socket/         # Socket.io handlers
│   │   ├── utils/          # Utility functions
│   │   └── index.ts        # Server entry point
│   └── package.json
├── projects/               # User projects storage (created at runtime)
└── package.json            # Root package.json
```

## Supported Languages

| Language   | File Extensions | Runtime         |
|------------|-----------------|-----------------|
| JavaScript | .js, .mjs       | Node.js         |
| TypeScript | .ts, .tsx       | tsx             |
| Python     | .py             | python3         |
| Ruby       | .rb             | ruby            |
| PHP        | .php            | php             |
| Go         | .go             | go run          |
| Rust       | .rs             | rustc           |
| C          | .c              | gcc             |
| C++        | .cpp, .cc       | g++             |
| Bash       | .sh             | bash            |

## Keyboard Shortcuts

- `Ctrl/Cmd + S` - Save current file
- `Ctrl/Cmd + P` - Quick file search (Monaco)
- `Ctrl/Cmd + Shift + P` - Command palette (Monaco)

## API Endpoints

### Projects
- `GET /api/projects` - List all projects
- `POST /api/projects` - Create a new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project
- `GET /api/projects/templates` - List available templates

### Files
- `GET /api/files/:projectId/tree` - Get file tree
- `GET /api/files/:projectId/content?path=...` - Get file content
- `POST /api/files/:projectId/content` - Create/update file
- `POST /api/files/:projectId/directory` - Create directory
- `PUT /api/files/:projectId/rename` - Rename file/directory
- `DELETE /api/files/:projectId?path=...` - Delete file/directory

## WebSocket Events

### Client to Server
- `join-project` - Join a project room
- `leave-project` - Leave a project room
- `run-code` - Execute code
- `stop-code` - Stop running code
- `terminal-create` - Create terminal session
- `terminal-input` - Send terminal input
- `terminal-resize` - Resize terminal
- `terminal-kill` - Kill terminal session

### Server to Client
- `code-output` - Code execution output
- `code-exit` - Code execution completed
- `terminal-output` - Terminal output
- `terminal-ready` - Terminal ready
- `terminal-exit` - Terminal session ended

## License

MIT
