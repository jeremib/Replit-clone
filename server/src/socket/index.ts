import { Server, Socket } from 'socket.io';
import { CodeRunner } from '../services/codeRunner';
import { TerminalService } from '../services/terminal';

const activeTerminals = new Map<string, TerminalService>();
const codeRunners = new Map<string, CodeRunner>();

export function setupSocketHandlers(io: Server): void {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Join project room
    socket.on('join-project', (projectId: string) => {
      socket.join(`project:${projectId}`);
      console.log(`Socket ${socket.id} joined project ${projectId}`);
    });

    // Leave project room
    socket.on('leave-project', (projectId: string) => {
      socket.leave(`project:${projectId}`);
      console.log(`Socket ${socket.id} left project ${projectId}`);
    });

    // Code execution
    socket.on('run-code', async (data: { projectId: string; filePath: string; language: string }) => {
      const { projectId, filePath, language } = data;
      const runnerId = `${socket.id}-${projectId}`;

      // Kill any existing runner for this socket
      if (codeRunners.has(runnerId)) {
        codeRunners.get(runnerId)?.kill();
      }

      const runner = new CodeRunner(projectId, filePath, language);
      codeRunners.set(runnerId, runner);

      runner.on('output', (output: string) => {
        socket.emit('code-output', { type: 'stdout', data: output });
      });

      runner.on('error', (error: string) => {
        socket.emit('code-output', { type: 'stderr', data: error });
      });

      runner.on('exit', (code: number) => {
        socket.emit('code-exit', { code });
        codeRunners.delete(runnerId);
      });

      try {
        await runner.run();
      } catch (error: any) {
        socket.emit('code-output', { type: 'stderr', data: error.message });
        socket.emit('code-exit', { code: 1 });
      }
    });

    // Stop code execution
    socket.on('stop-code', () => {
      const runnerPrefix = `${socket.id}-`;
      for (const [key, runner] of codeRunners.entries()) {
        if (key.startsWith(runnerPrefix)) {
          runner.kill();
          codeRunners.delete(key);
        }
      }
      socket.emit('code-stopped');
    });

    // Terminal handling
    socket.on('terminal-create', (data: { projectId: string }) => {
      const terminalId = `${socket.id}-${data.projectId}`;

      // Kill existing terminal if any
      if (activeTerminals.has(terminalId)) {
        activeTerminals.get(terminalId)?.kill();
      }

      const terminal = new TerminalService(data.projectId);
      activeTerminals.set(terminalId, terminal);

      terminal.on('data', (output: string) => {
        socket.emit('terminal-output', { data: output });
      });

      terminal.on('exit', (code: number) => {
        socket.emit('terminal-exit', { code });
        activeTerminals.delete(terminalId);
      });

      socket.emit('terminal-ready');
    });

    // Terminal input
    socket.on('terminal-input', (data: { input: string }) => {
      const terminalPrefix = `${socket.id}-`;
      for (const [key, terminal] of activeTerminals.entries()) {
        if (key.startsWith(terminalPrefix)) {
          terminal.write(data.input);
          break;
        }
      }
    });

    // Terminal resize
    socket.on('terminal-resize', (data: { cols: number; rows: number }) => {
      const terminalPrefix = `${socket.id}-`;
      for (const [key, terminal] of activeTerminals.entries()) {
        if (key.startsWith(terminalPrefix)) {
          terminal.resize(data.cols, data.rows);
          break;
        }
      }
    });

    // Kill terminal
    socket.on('terminal-kill', () => {
      const terminalPrefix = `${socket.id}-`;
      for (const [key, terminal] of activeTerminals.entries()) {
        if (key.startsWith(terminalPrefix)) {
          terminal.kill();
          activeTerminals.delete(key);
        }
      }
    });

    // File change notification (for collaboration)
    socket.on('file-changed', (data: { projectId: string; filePath: string; content: string }) => {
      // Broadcast to other clients in the same project
      socket.to(`project:${data.projectId}`).emit('file-updated', {
        filePath: data.filePath,
        content: data.content,
      });
    });

    // Cleanup on disconnect
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);

      // Clean up terminals
      for (const [key, terminal] of activeTerminals.entries()) {
        if (key.startsWith(`${socket.id}-`)) {
          terminal.kill();
          activeTerminals.delete(key);
        }
      }

      // Clean up code runners
      for (const [key, runner] of codeRunners.entries()) {
        if (key.startsWith(`${socket.id}-`)) {
          runner.kill();
          codeRunners.delete(key);
        }
      }
    });
  });
}
