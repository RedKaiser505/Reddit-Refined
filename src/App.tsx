import { useCallback, useEffect, useMemo, useState } from 'react';
import { ConfigureView } from './components/ConfigureView';
import { InstallGuideView } from './components/InstallGuideView';
import { ScriptOutputView } from './components/ScriptOutputView';
import { SimulatorView } from './components/SimulatorView';
import {
  buildEnabledMap,
  BUILT_IN_PRESETS,
  DEFAULT_KEYBINDS,
  DEFAULT_PARAMS,
  getDefaultConfig,
} from './data/modules';
import { generateUserscript } from './lib/userscriptGenerator';
import type {
  KeybindMap,
  ModuleId,
  SavedPreset,
  ToastMessage,
  UserConfig,
  UserParams,
  WorkspaceTab,
} from './types';

const CONFIG_STORAGE_KEY = 'redditrefined_config_v1';
const PRESETS_STORAGE_KEY = 'redditrefined_presets_v1';

function loadInitialConfig(): UserConfig {
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!raw) return getDefaultConfig();
    const parsed = JSON.parse(raw) as Partial<UserConfig>;
    const defaults = getDefaultConfig();
    return {
      enabledModules: { ...defaults.enabledModules, ...(parsed.enabledModules || {}) },
      params: { ...DEFAULT_PARAMS, ...(parsed.params || {}) },
      keybinds: { ...DEFAULT_KEYBINDS, ...(parsed.keybinds || {}) },
      activePresetId: parsed.activePresetId || 'custom',
    };
  } catch {
    return getDefaultConfig();
  }
}

function loadSavedPresets(): SavedPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedPreset[]) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('configure');
  const [config, setConfig] = useState<UserConfig>(loadInitialConfig);
  const [savedPresets, setSavedPresets] = useState<SavedPreset[]>(loadSavedPresets);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage failures
    }
  }, [config]);

  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(savedPresets));
    } catch {
      // Ignore storage failures
    }
  }, [savedPresets]);

  const scriptCode = useMemo(() => generateUserscript(config), [config]);

  const handleToggleModule = useCallback((id: ModuleId) => {
    setConfig((prev) => ({
      ...prev,
      activePresetId: 'custom',
      enabledModules: {
        ...prev.enabledModules,
        [id]: !prev.enabledModules[id],
      },
    }));
  }, []);

  const handleUpdateParam = useCallback(
    <K extends keyof UserParams>(key: K, value: UserParams[K]) => {
      setConfig((prev) => ({
        ...prev,
        activePresetId: 'custom',
        params: {
          ...prev.params,
          [key]: value,
        },
      }));
    },
    []
  );

  const handleUpdateKeybind = useCallback((action: keyof KeybindMap, key: string) => {
    setConfig((prev) => ({
      ...prev,
      keybinds: {
        ...prev.keybinds,
        [action]: key,
      },
    }));
  }, []);

  const handleResetKeybinds = useCallback(() => {
    setConfig((prev) => ({ ...prev, keybinds: { ...DEFAULT_KEYBINDS } }));
    notify('Keyboard shortcuts reset to defaults', 'ok');
  }, [notify]);

  const handleApplyBuiltInPreset = useCallback(
    (presetId: string) => {
      const preset = BUILT_IN_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setConfig((prev) => ({
        ...prev,
        activePresetId: preset.id,
        enabledModules: buildEnabledMap(preset.enabledModules),
        params: { ...DEFAULT_PARAMS, ...(preset.params || {}) },
      }));
      notify(`Applied preset: ${preset.name}`, 'ok');
    },
    [notify]
  );

  const handleApplySavedPreset = useCallback(
    (preset: SavedPreset) => {
      setConfig({
        enabledModules: { ...preset.config.enabledModules },
        params: { ...preset.config.params },
        keybinds: { ...preset.config.keybinds },
        activePresetId: preset.id,
      });
      notify(`Loaded snapshot: ${preset.name}`, 'ok');
    },
    [notify]
  );

  const handleSavePreset = useCallback(
    (name: string) => {
      const entry: SavedPreset = {
        id: `saved-${Date.now()}`,
        name,
        description: 'Custom snapshot',
        createdAt: Date.now(),
        config: {
          enabledModules: { ...config.enabledModules },
          params: { ...config.params },
          keybinds: { ...config.keybinds },
        },
      };
      setSavedPresets((prev) => [entry, ...prev]);
      setConfig((prev) => ({ ...prev, activePresetId: entry.id }));
      notify(`Saved snapshot: ${name}`, 'ok');
    },
    [config, notify]
  );

  const handleDeleteSavedPreset = useCallback(
    (id: string) => {
      setSavedPresets((prev) => prev.filter((p) => p.id !== id));
      notify('Snapshot deleted', 'info');
    },
    [notify]
  );

  const handleResetAll = useCallback(() => {
    setConfig(getDefaultConfig());
    notify('Reset to My Setup+ defaults', 'ok');
  }, [notify]);

  const handleDownloadScript = useCallback(() => {
    const blob = new Blob([scriptCode], { type: 'text/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reddit-refined.user.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Downloaded reddit-refined.user.js', 'ok');
  }, [scriptCode, notify]);

  const handleCopyScript = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(scriptCode);
      notify('Copied userscript to clipboard', 'ok');
    } catch {
      notify('Copy blocked by browser — use Download .user.js', 'warn');
    }
  }, [scriptCode, notify]);

  const handleExportJson = useCallback(() => {
    const payload = JSON.stringify(config, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'reddit-refined-config.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    notify('Exported configuration JSON', 'ok');
  }, [config, notify]);

  const handleImportJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<UserConfig>;
        if (!parsed || typeof parsed !== 'object' || !parsed.enabledModules) {
          throw new Error('Invalid config shape');
        }
        const defaults = getDefaultConfig();
        setConfig({
          enabledModules: { ...defaults.enabledModules, ...parsed.enabledModules },
          params: { ...DEFAULT_PARAMS, ...(parsed.params || {}) },
          keybinds: { ...DEFAULT_KEYBINDS, ...(parsed.keybinds || {}) },
          activePresetId: 'custom',
        });
        notify('Imported configuration JSON', 'ok');
      } catch {
        notify('Could not parse JSON config file', 'warn');
      }
    },
    [notify]
  );

  const navTabs: { id: WorkspaceTab; label: string }[] = [
    { id: 'configure', label: 'Configure' },
    { id: 'simulator', label: 'Simulator' },
    { id: 'output', label: 'Script Output' },
    { id: 'install', label: 'Install Guide' },
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 h-[57px] bg-surface border-b border-hairline px-5 lg:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('configure')}
          className="font-display text-base font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          RedditRefined
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {navTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative h-[57px] text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center ${
                  active ? 'text-ink' : 'text-ink-secondary hover:text-ink'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-accent" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="shrink-0 hidden sm:flex items-center">
          <button
            type="button"
            onClick={handleDownloadScript}
            className="h-9 px-4 rounded-md bg-accent text-white text-xs font-semibold hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
          >
            Download .user.js
          </button>
        </div>
      </header>

      {/* Active Workspace View */}
      <div className="flex-1 min-h-0">
        {activeTab === 'configure' && (
          <ConfigureView
            config={config}
            savedPresets={savedPresets}
            onToggleModule={handleToggleModule}
            onUpdateParam={handleUpdateParam}
            onUpdateKeybind={handleUpdateKeybind}
            onResetKeybinds={handleResetKeybinds}
            onApplyBuiltInPreset={handleApplyBuiltInPreset}
            onApplySavedPreset={handleApplySavedPreset}
            onSavePreset={handleSavePreset}
            onDeleteSavedPreset={handleDeleteSavedPreset}
            onResetAll={handleResetAll}
            onOpenSimulator={() => setActiveTab('simulator')}
          />
        )}
        {activeTab === 'simulator' && (
          <SimulatorView
            config={config}
            onToggleModule={handleToggleModule}
            onNotify={notify}
          />
        )}
        {activeTab === 'output' && (
          <ScriptOutputView
            scriptCode={scriptCode}
            config={config}
            onDownloadScript={handleDownloadScript}
            onCopyScript={handleCopyScript}
            onExportJson={handleExportJson}
            onImportJson={handleImportJson}
          />
        )}
        {activeTab === 'install' && (
          <InstallGuideView onDownloadScript={handleDownloadScript} />
        )}
      </div>

      {/* Subtle Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 pointer-events-none">
          {toasts.map((t) => (
            <div
              key={t.id}
              className="px-3.5 py-2 rounded-md border border-hairline-strong bg-raised text-xs text-ink"
            >
              <span
                className={
                  t.tone === 'ok'
                    ? 'text-ok mr-2'
                    : t.tone === 'warn'
                    ? 'text-warn mr-2'
                    : 'text-ink-muted mr-2'
                }
              >
                {t.tone === 'ok' ? 'Done ·' : t.tone === 'warn' ? 'Note ·' : 'Info ·'}
              </span>
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
