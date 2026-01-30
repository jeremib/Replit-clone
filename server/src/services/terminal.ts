import { EventEmitter } from 'events';
import { spawn, ChildProcess } from 'child_process';
import { getProjectPath } from '../utils/fileSystem';

// Note: For production, you would want to use node-pty for a proper PTY
// This is a simplified version using child_process

export class TerminalService extends EventEmitter {
  private projectId: string;
  private process: ChildProcess | null = null;
  private cols: number = 80;
  private rows: number = 24;

  constructor(projectId: string) {
    super();
    this.projectId = projectId;
    this.init();
  }

  private init(): void {
    const projectPath = getProjectPath(this.projectId);
    const shell = process.env.SHELL || '/bin/bash';

    try {
      this.process = spawn(shell, [], {
        cwd: projectPath,
        env: {
          ...process.env,
          TERM: 'xterm-256color',
          COLUMNS: String(this.cols),
          LINES: String(this.rows),
        },
        stdio: ['pipe', 'pipe', 'pipe'],
      });

      this.process.stdout?.on('data', (data: Buffer) => {
        this.emit('data', data.toString());
      });

      this.process.stderr?.on('data', (data: Buffer) => {
        this.emit('data', data.toString());
      });

      this.process.on('close', (code: number) => {
        this.emit('exit', code || 0);
        this.process = null;
      });

      this.process.on('error', (error: Error) => {
        this.emit('data', `\r\nTerminal error: ${error.message}\r\n`);
        this.emit('exit', 1);
        this.process = null;
      });

      // Send initial prompt
      this.emit('data', `\x1b[32m$\x1b[0m `);
    } catch (error: any) {
      this.emit('data', `\r\nFailed to start terminal: ${error.message}\r\n`);
      this.emit('exit', 1);
    }
  }

  write(data: string): void {
    if (this.process?.stdin) {
      this.process.stdin.write(data);
    }
  }

  resize(cols: number, rows: number): void {
    this.cols = cols;
    this.rows = rows;
    // In a real implementation with node-pty, you would call pty.resize(cols, rows)
  }

  kill(): void {
    if (this.process) {
      this.process.kill('SIGTERM');
      setTimeout(() => {
        if (this.process) {
          this.process.kill('SIGKILL');
        }
      }, 1000);
      this.process = null;
    }
  }
}
