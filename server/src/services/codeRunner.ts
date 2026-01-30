import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import path from 'path';
import { getProjectPath, fileExists, readFile } from '../utils/fileSystem';

interface LanguageConfig {
  command: string;
  args: (filePath: string) => string[];
  fileExtension: string;
}

const languageConfigs: { [key: string]: LanguageConfig } = {
  javascript: {
    command: 'node',
    args: (filePath) => [filePath],
    fileExtension: '.js',
  },
  typescript: {
    command: 'npx',
    args: (filePath) => ['tsx', filePath],
    fileExtension: '.ts',
  },
  python: {
    command: 'python3',
    args: (filePath) => [filePath],
    fileExtension: '.py',
  },
  python2: {
    command: 'python',
    args: (filePath) => [filePath],
    fileExtension: '.py',
  },
  ruby: {
    command: 'ruby',
    args: (filePath) => [filePath],
    fileExtension: '.rb',
  },
  php: {
    command: 'php',
    args: (filePath) => [filePath],
    fileExtension: '.php',
  },
  go: {
    command: 'go',
    args: (filePath) => ['run', filePath],
    fileExtension: '.go',
  },
  rust: {
    command: 'rustc',
    args: (filePath) => [filePath, '-o', '/tmp/rust_out', '&&', '/tmp/rust_out'],
    fileExtension: '.rs',
  },
  bash: {
    command: 'bash',
    args: (filePath) => [filePath],
    fileExtension: '.sh',
  },
  c: {
    command: 'sh',
    args: (filePath) => ['-c', `gcc "${filePath}" -o /tmp/c_out && /tmp/c_out`],
    fileExtension: '.c',
  },
  cpp: {
    command: 'sh',
    args: (filePath) => ['-c', `g++ "${filePath}" -o /tmp/cpp_out && /tmp/cpp_out`],
    fileExtension: '.cpp',
  },
};

export class CodeRunner extends EventEmitter {
  private projectId: string;
  private filePath: string;
  private language: string;
  private process: ChildProcess | null = null;

  constructor(projectId: string, filePath: string, language: string) {
    super();
    this.projectId = projectId;
    this.filePath = filePath;
    this.language = language.toLowerCase();
  }

  detectLanguage(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const extensionMap: { [key: string]: string } = {
      '.js': 'javascript',
      '.mjs': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.rb': 'ruby',
      '.php': 'php',
      '.go': 'go',
      '.rs': 'rust',
      '.sh': 'bash',
      '.c': 'c',
      '.cpp': 'cpp',
      '.cc': 'cpp',
    };
    return extensionMap[ext] || 'javascript';
  }

  async run(): Promise<void> {
    const projectPath = getProjectPath(this.projectId);
    const fullFilePath = path.join(projectPath, this.filePath);

    if (!fileExists(fullFilePath)) {
      throw new Error(`File not found: ${this.filePath}`);
    }

    // Auto-detect language if not specified
    const language = this.language || this.detectLanguage(this.filePath);
    const config = languageConfigs[language];

    if (!config) {
      throw new Error(`Unsupported language: ${language}`);
    }

    this.emit('output', `Running ${this.filePath}...\n`);

    this.process = spawn(config.command, config.args(fullFilePath), {
      cwd: projectPath,
      env: {
        ...process.env,
        NODE_ENV: 'development',
      },
      shell: config.command === 'sh',
    });

    this.process.stdout?.on('data', (data: Buffer) => {
      this.emit('output', data.toString());
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      this.emit('error', data.toString());
    });

    this.process.on('close', (code: number) => {
      this.emit('exit', code || 0);
      this.process = null;
    });

    this.process.on('error', (error: Error) => {
      this.emit('error', `Failed to start process: ${error.message}\n`);
      this.emit('exit', 1);
      this.process = null;
    });
  }

  kill(): void {
    if (this.process) {
      this.process.kill('SIGTERM');
      setTimeout(() => {
        if (this.process) {
          this.process.kill('SIGKILL');
        }
      }, 1000);
    }
  }
}
