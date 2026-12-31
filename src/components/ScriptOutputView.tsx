import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, FileJson, Search, Upload } from 'lucide-react';
import { MODULES } from '../data/modules';
import type { UserConfig } from '../types';

interface ScriptOutputViewProps {
  scriptCode: string;
  config: UserConfig;
  onDownloadScript: () => void;
  onCopyScript: () => void;
  onExportJson: () => void;
  onImportJson: (jsonText: string) => void;
}

export function ScriptOutputView({
  scriptCode,
  config,
  onDownloadScript,
  onCopyScript,
  onExportJson,
  onImportJson,
}: ScriptOutputViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lines = useMemo(() => scriptCode.split('\n'), [scriptCode]);
  const byteSize = useMemo(() => new Blob([scriptCode]).size, [scriptCode]);
  const enabledCount = useMemo(
    () => MODULES.filter((m) => config.enabledModules[m.id]).length,
    [config.enabledModules]
  );

  const matchCount = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return 0;
    return lines.filter((line) => line.toLowerCase().includes(q)).length;
  }, [lines, searchTerm]);

  const handleCopy = () => {
    onCopyScript();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const lineToneClass = (line: string) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('// ==UserScript==') || trimmed.startsWith('// ==/UserScript==')) {
      return 'text-accent';
    }
    if (trimmed.startsWith('// @')) return 'text-warn';
    if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*')) {
      return 'text-ink-muted';
    }
    return 'text-ink';
  };

  return (
    <div className="max-w-[1280px] mx-auto p-6 lg:p-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-ink tracking-tight">
            Generated userscript
          </h1>
          <p className="text-sm text-ink-secondary mt-1.5">
            Single zero-dependency bundle targeting <code className="font-mono text-xs text-ink">*.reddit.com/*</code> and{' '}
            <code className="font-mono text-xs text-ink">*.redgifs.com/ifr/*</code> at{' '}
            <code className="font-mono text-xs text-ink">document-start</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportJson}
            className="h-9 px-3.5 rounded-md bg-surface border border-hairline text-xs font-medium text-ink-secondary hover:text-ink hover:border-hairline-strong flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 px-3.5 rounded-md bg-surface border border-hairline text-xs font-medium text-ink-secondary hover:text-ink hover:border-hairline-strong flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Import JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="h-9 px-3.5 rounded-md bg-raised border border-hairline-strong text-xs font-medium text-ink hover:border-accent flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-ok" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy script'}
          </button>
          <button
            type="button"
            onClick={onDownloadScript}
            className="h-9 px-4 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download .user.js
          </button>
        </div>
      </div>

      {/* Unboxed Meta Summary + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-t-lg border border-b-0 border-hairline bg-surface">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary font-mono tabular-nums">
          <span className="text-ink">reddit-refined.user.js</span>
          <span aria-hidden="true" className="text-ink-muted">·</span>
          <span>{enabledCount} modules enabled</span>
          <span aria-hidden="true" className="text-ink-muted">·</span>
          <span>{lines.length} lines</span>
          <span aria-hidden="true" className="text-ink-muted">·</span>
          <span>{(byteSize / 1024).toFixed(1)} KB</span>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Find in script…"
            className="w-full h-8 pl-8 pr-16 rounded-md bg-canvas border border-hairline text-xs text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
          />
          {searchTerm.trim() && (
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[11px] tabular-nums text-ink-muted">
              {matchCount} hits
            </span>
          )}
        </div>
      </div>

      {/* Code Viewport */}
      <div className="border border-hairline rounded-b-lg bg-[#090B0E] overflow-auto max-h-[68vh]">
        <pre className="py-4 text-[12px] leading-[1.6] font-mono">
          {lines.map((line, i) => {
            const isHit =
              searchTerm.trim().length > 0 &&
              line.toLowerCase().includes(searchTerm.trim().toLowerCase());
            return (
              <div
                key={i}
                className={`flex px-4 ${isHit ? 'bg-accent/15' : 'hover:bg-white/[0.02]'}`}
              >
                <span className="w-12 shrink-0 select-none text-right pr-4 text-ink-muted/60 tabular-nums">
                  {i + 1}
                </span>
                <code className={`whitespace-pre ${lineToneClass(line)}`}>
                  {line || ' '}
                </code>
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
