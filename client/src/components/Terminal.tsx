import { useEffect, useRef, useState } from 'react';
import { Terminal as XTerm } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { socketService } from '../services/socket';
import '@xterm/xterm/css/xterm.css';

interface TerminalProps {
  projectId: string;
}

export function Terminal({ projectId }: TerminalProps) {
  const terminalRef = useRef<HTMLDivElement>(null);
  const xtermRef = useRef<XTerm | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!terminalRef.current) return;

    // Initialize xterm
    const term = new XTerm({
      cursorBlink: true,
      fontSize: 14,
      fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
      theme: {
        background: '#0a0f1a',
        foreground: '#e4e4e7',
        cursor: '#0079f2',
        cursorAccent: '#0a0f1a',
        selectionBackground: '#2b3245',
        black: '#1c2333',
        red: '#ff5252',
        green: '#00c853',
        yellow: '#ff9100',
        blue: '#0079f2',
        magenta: '#9c27b0',
        cyan: '#00bcd4',
        white: '#e4e4e7',
        brightBlack: '#3d4654',
        brightRed: '#ff8a80',
        brightGreen: '#69f0ae',
        brightYellow: '#ffd740',
        brightBlue: '#82b1ff',
        brightMagenta: '#ea80fc',
        brightCyan: '#84ffff',
        brightWhite: '#ffffff',
      },
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);

    term.open(terminalRef.current);
    fitAddon.fit();

    xtermRef.current = term;
    fitAddonRef.current = fitAddon;

    // Welcome message
    term.writeln('\x1b[32m$ Terminal ready\x1b[0m');
    term.writeln('');

    // Create terminal on server
    socketService.createTerminal(projectId);

    // Handle terminal input
    term.onData((data) => {
      socketService.terminalInput(data);
    });

    // Handle output from server
    const handleOutput = (data: { data: string }) => {
      term.write(data.data);
    };

    const handleReady = () => {
      setIsConnected(true);
    };

    const handleExit = () => {
      term.writeln('\r\n\x1b[33mTerminal session ended\x1b[0m');
      setIsConnected(false);
    };

    socketService.onTerminalOutput(handleOutput);
    socketService.onTerminalReady(handleReady);
    socketService.onTerminalExit(handleExit);

    // Handle resize
    const handleResize = () => {
      if (fitAddonRef.current) {
        fitAddonRef.current.fit();
        const dims = fitAddonRef.current.proposeDimensions();
        if (dims) {
          socketService.resizeTerminal(dims.cols, dims.rows);
        }
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(terminalRef.current);

    return () => {
      socketService.killTerminal();
      socketService.removeListener('terminal-output', handleOutput);
      socketService.removeListener('terminal-ready', handleReady);
      socketService.removeListener('terminal-exit', handleExit);
      resizeObserver.disconnect();
      term.dispose();
    };
  }, [projectId]);

  return (
    <div className="h-full flex flex-col bg-replit-darker">
      {/* Header */}
      <div className="h-8 flex items-center px-3 border-b border-replit-border bg-replit-sidebar">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-green-400' : 'bg-yellow-400'
            }`}
          />
          <span className="text-xs font-medium text-gray-400">Terminal</span>
        </div>
      </div>

      {/* Terminal */}
      <div ref={terminalRef} className="flex-1 p-2" />
    </div>
  );
}
