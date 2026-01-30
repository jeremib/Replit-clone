import { useEffect, useRef } from 'react';
import { Terminal, Loader2, Trash2 } from 'lucide-react';

interface OutputPanelProps {
  output: string[];
  isRunning: boolean;
}

export function OutputPanel({ output, isRunning }: OutputPanelProps) {
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Auto-scroll to bottom
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [output]);

  // Parse ANSI codes for basic color support
  const parseOutput = (text: string) => {
    // Simple ANSI parsing for common colors
    const colorMap: { [key: string]: string } = {
      '30': 'text-gray-900',
      '31': 'text-red-400',
      '32': 'text-green-400',
      '33': 'text-yellow-400',
      '34': 'text-blue-400',
      '35': 'text-purple-400',
      '36': 'text-cyan-400',
      '37': 'text-white',
      '90': 'text-gray-500',
      '91': 'text-red-300',
      '92': 'text-green-300',
      '93': 'text-yellow-300',
      '94': 'text-blue-300',
      '95': 'text-purple-300',
      '96': 'text-cyan-300',
      '97': 'text-white',
    };

    // Remove ANSI codes for now (simple implementation)
    const cleanText = text.replace(/\x1b\[[0-9;]*m/g, '');
    return cleanText;
  };

  return (
    <div className="h-full flex flex-col bg-replit-darker">
      {/* Header */}
      <div className="h-8 flex items-center justify-between px-3 border-b border-replit-border bg-replit-sidebar">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-gray-400" />
          <span className="text-xs font-medium text-gray-400">Output</span>
          {isRunning && (
            <Loader2 className="w-3 h-3 text-replit-accent animate-spin" />
          )}
        </div>
      </div>

      {/* Output Content */}
      <div
        ref={outputRef}
        className="flex-1 overflow-auto p-3 font-mono text-sm"
      >
        {output.length === 0 ? (
          <div className="text-gray-500 italic">
            Click "Run" to execute your code...
          </div>
        ) : (
          <pre className="whitespace-pre-wrap break-words text-gray-300">
            {output.map((line, i) => (
              <span key={i}>{parseOutput(line)}</span>
            ))}
          </pre>
        )}
      </div>
    </div>
  );
}
