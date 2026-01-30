import { io, Socket } from 'socket.io-client';

class SocketService {
  private socket: Socket | null = null;
  private listeners: Map<string, Set<(...args: any[]) => void>> = new Map();

  connect(): Socket {
    if (this.socket?.connected) {
      return this.socket;
    }

    this.socket = io({
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    // Re-attach any existing listeners
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach((callback) => {
        this.socket?.on(event, callback);
      });
    });

    return this.socket;
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinProject(projectId: string): void {
    this.socket?.emit('join-project', projectId);
  }

  leaveProject(projectId: string): void {
    this.socket?.emit('leave-project', projectId);
  }

  // Code execution
  runCode(projectId: string, filePath: string, language: string): void {
    this.socket?.emit('run-code', { projectId, filePath, language });
  }

  stopCode(): void {
    this.socket?.emit('stop-code');
  }

  onCodeOutput(callback: (data: { type: string; data: string }) => void): void {
    this.addListener('code-output', callback);
  }

  onCodeExit(callback: (data: { code: number }) => void): void {
    this.addListener('code-exit', callback);
  }

  // Terminal
  createTerminal(projectId: string): void {
    this.socket?.emit('terminal-create', { projectId });
  }

  terminalInput(input: string): void {
    this.socket?.emit('terminal-input', { input });
  }

  resizeTerminal(cols: number, rows: number): void {
    this.socket?.emit('terminal-resize', { cols, rows });
  }

  killTerminal(): void {
    this.socket?.emit('terminal-kill');
  }

  onTerminalOutput(callback: (data: { data: string }) => void): void {
    this.addListener('terminal-output', callback);
  }

  onTerminalReady(callback: () => void): void {
    this.addListener('terminal-ready', callback);
  }

  onTerminalExit(callback: (data: { code: number }) => void): void {
    this.addListener('terminal-exit', callback);
  }

  // File collaboration
  notifyFileChanged(projectId: string, filePath: string, content: string): void {
    this.socket?.emit('file-changed', { projectId, filePath, content });
  }

  onFileUpdated(callback: (data: { filePath: string; content: string }) => void): void {
    this.addListener('file-updated', callback);
  }

  // Helper methods
  private addListener(event: string, callback: (...args: any[]) => void): void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    this.socket?.on(event, callback);
  }

  removeListener(event: string, callback: (...args: any[]) => void): void {
    this.listeners.get(event)?.delete(callback);
    this.socket?.off(event, callback);
  }

  removeAllListeners(event?: string): void {
    if (event) {
      this.listeners.delete(event);
      this.socket?.off(event);
    } else {
      this.listeners.clear();
      this.socket?.removeAllListeners();
    }
  }
}

export const socketService = new SocketService();
