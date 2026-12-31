import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Keyboard,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import {
  BUILT_IN_PRESETS,
  CATEGORY_META,
  CATEGORY_ORDER,
  DEFAULT_KEYBINDS,
  formatKeyLabel,
  KEYBIND_LABELS,
  MODULES,
} from '../data/modules';
import type {
  KeybindMap,
  ModuleCategory,
  ModuleDefinition,
  ModuleId,
  SavedPreset,
  UserConfig,
  UserParams,
} from '../types';

interface ConfigureViewProps {
  config: UserConfig;
  savedPresets: SavedPreset[];
  onToggleModule: (id: ModuleId) => void;
  onUpdateParam: <K extends keyof UserParams>(key: K, value: UserParams[K]) => void;
  onUpdateKeybind: (action: keyof KeybindMap, key: string) => void;
  onResetKeybinds: () => void;
  onApplyBuiltInPreset: (presetId: string) => void;
  onApplySavedPreset: (preset: SavedPreset) => void;
  onSavePreset: (name: string) => void;
  onDeleteSavedPreset: (id: string) => void;
  onResetAll: () => void;
  onOpenSimulator: () => void;
}

type CategoryFilter = ModuleCategory | 'all' | 'keybinds';
type StatusFilter = 'all' | 'enabled' | 'disabled' | 'high';

export function ConfigureView({
  config,
  savedPresets,
  onToggleModule,
  onUpdateParam,
  onUpdateKeybind,
  onResetKeybinds,
  onApplyBuiltInPreset,
  onApplySavedPreset,
  onSavePreset,
  onDeleteSavedPreset,
  onResetAll,
  onOpenSimulator,
}: ConfigureViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<ModuleId | null>('lazyMediaPlaceholders');
  const [capturingKey, setCapturingKey] = useState<keyof KeybindMap | null>(null);
  const [newPresetName, setNewPresetName] = useState('');
  const [showSaveInput, setShowSaveInput] = useState(false);

  const enabledCount = useMemo(
    () => MODULES.filter((m) => config.enabledModules[m.id]).length,
    [config.enabledModules]
  );

  const categoryCounts = useMemo(() => {
    const counts = {} as Record<ModuleCategory, { enabled: number; total: number }>;
    for (const cat of CATEGORY_ORDER) {
      const items = MODULES.filter((m) => m.category === cat);
      counts[cat] = {
        enabled: items.filter((m) => config.enabledModules[m.id]).length,
        total: items.length,
      };
    }
    return counts;
  }, [config.enabledModules]);

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MODULES.filter((mod) => {
      if (selectedCategory !== 'all' && selectedCategory !== 'keybinds') {
        if (mod.category !== selectedCategory) return false;
      }
      if (statusFilter === 'enabled' && !config.enabledModules[mod.id]) return false;
      if (statusFilter === 'disabled' && config.enabledModules[mod.id]) return false;
      if (statusFilter === 'high' && mod.impact !== 'High') return false;
      if (!q) return true;
      return (
        mod.title.toLowerCase().includes(q) ||
        mod.summary.toLowerCase().includes(q) ||
        mod.problemSolved.toLowerCase().includes(q) ||
        (mod.replaces && mod.replaces.toLowerCase().includes(q)) ||
        mod.selectors.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, statusFilter, searchQuery, config.enabledModules]);

  const duplicateKeys = useMemo(() => {
    const seen = new Map<string, (keyof KeybindMap)[]>();
    (Object.entries(config.keybinds) as [keyof KeybindMap, string][]).forEach(([action, k]) => {
      const norm = k.toLowerCase();
      seen.set(norm, [...(seen.get(norm) || []), action]);
    });
    const dupes = new Set<string>();
    seen.forEach((actions, k) => {
      if (actions.length > 1) dupes.add(k);
    });
    return dupes;
  }, [config.keybinds]);

  const handleSavePresetSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPresetName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setNewPresetName('');
    setShowSaveInput(false);
  };

  const renderParamControl = (mod: ModuleDefinition) => {
    if (!mod.params || mod.params.length === 0) return null;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 mt-4 border-t border-hairline">
        {mod.params.map((param) => {
          const val = config.params[param.key];
          if (param.type === 'boolean') {
            return (
              <div key={param.key} className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-ink">{param.label}</div>
                  <div className="text-xs text-ink-muted mt-0.5">{param.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => onUpdateParam(param.key, !val as UserParams[typeof param.key])}
                  aria-pressed={Boolean(val)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    val
                      ? 'bg-accent border-accent'
                      : 'bg-raised border-hairline-strong'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                      val ? 'translate-x-5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          }

          if (param.type === 'select' && param.options) {
            return (
              <div key={param.key}>
                <label className="block text-sm font-medium text-ink mb-1">
                  {param.label}
                </label>
                <div className="text-xs text-ink-muted mb-2">{param.description}</div>
                <select
                  value={String(val)}
                  onChange={(ev) => {
                    const raw = ev.target.value;
                    const parsed =
                      typeof val === 'number' ? Number(raw) : raw;
                    onUpdateParam(param.key, parsed as UserParams[typeof param.key]);
                  }}
                  className="w-full h-9 px-3 rounded-md bg-raised border border-hairline text-sm text-ink focus:border-accent focus:outline-none"
                >
                  {param.options.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          }

          return (
            <div key={param.key}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="text-sm font-medium text-ink">{param.label}</label>
                <span className="font-mono text-xs tabular-nums text-accent">
                  {String(val)}
                  {param.unit || ''}
                </span>
              </div>
              <div className="text-xs text-ink-muted mb-2">{param.description}</div>
              <input
                type="range"
                min={param.min}
                max={param.max}
                step={param.step}
                value={Number(val)}
                onChange={(ev) =>
                  onUpdateParam(param.key, Number(ev.target.value) as UserParams[typeof param.key])
                }
                className="w-full accent-[#FF5E2B] cursor-pointer"
              />
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-[calc(100vh-57px)]">
      {/* Left Sidebar: Categories & Presets */}
      <aside className="w-full lg:w-[272px] shrink-0 border-b lg:border-b-0 lg:border-r border-hairline bg-surface p-5 flex flex-col gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-ink-secondary">Categories</h2>
            <span className="font-mono text-xs tabular-nums text-ink-muted">
              {enabledCount}/{MODULES.length} active
            </span>
          </div>
          <nav className="flex flex-col gap-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors text-left whitespace-nowrap ${
                selectedCategory === 'all'
                  ? 'bg-raised text-ink font-medium'
                  : 'text-ink-secondary hover:text-ink hover:bg-raised/50'
              }`}
            >
              <span>All modules</span>
              <span className="font-mono text-xs tabular-nums text-ink-muted">
                {enabledCount}/{MODULES.length}
              </span>
            </button>
            {CATEGORY_ORDER.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`flex items-center justify-between px-3 py-2 rounded-md text-sm transition-colors text-left whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-raised text-ink font-medium'
                    : 'text-ink-secondary hover:text-ink hover:bg-raised/50'
                }`}
              >
                <span className="truncate">{CATEGORY_META[cat].label}</span>
                <span className="font-mono text-xs tabular-nums text-ink-muted">
                  {categoryCounts[cat].enabled}/{categoryCounts[cat].total}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setSelectedCategory('keybinds')}
              className={`flex items-center justify-between px-3 py-2 mt-2 border-t border-hairline pt-3 rounded-md text-sm transition-colors text-left whitespace-nowrap ${
                selectedCategory === 'keybinds'
                  ? 'bg-raised text-ink font-medium'
                  : 'text-ink-secondary hover:text-ink hover:bg-raised/50'
              }`}
            >
              <span className="flex items-center gap-2">
                <Keyboard className="w-4 h-4" />
                <span>Keyboard map</span>
              </span>
              <span className="font-mono text-xs tabular-nums text-ink-muted">11</span>
            </button>
          </nav>
        </div>

        {/* Saved Presets */}
        <div className="pt-4 border-t border-hairline">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-semibold text-ink-secondary">Saved snapshots</h2>
            <button
              type="button"
              onClick={() => setShowSaveInput((s) => !s)}
              className="flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover transition-colors whitespace-nowrap"
            >
              <Save className="w-3.5 h-3.5" />
              Save current
            </button>
          </div>

          {showSaveInput && (
            <form onSubmit={handleSavePresetSubmit} className="mb-3 flex gap-1.5">
              <input
                type="text"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                placeholder="Snapshot name..."
                className="flex-1 min-w-0 h-8 px-2.5 rounded-md bg-canvas border border-hairline text-xs text-ink focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                className="px-2.5 h-8 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover whitespace-nowrap shrink-0"
              >
                Save
              </button>
            </form>
          )}

          {savedPresets.length === 0 ? (
            <p className="text-xs text-ink-muted leading-relaxed">
              Save your current toggles locally to switch profiles anytime.
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {savedPresets.map((preset) => (
                <div
                  key={preset.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md hover:bg-raised transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onApplySavedPreset(preset)}
                    className="text-left text-xs text-ink-secondary hover:text-ink truncate flex-1"
                  >
                    {preset.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSavedPreset(preset.id)}
                    aria-label={`Delete ${preset.name}`}
                    className="text-ink-muted hover:text-danger p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-hairline flex flex-col gap-2">
          <button
            type="button"
            onClick={onOpenSimulator}
            className="w-full py-2 px-3 rounded-md bg-raised border border-hairline-strong text-sm font-medium text-ink hover:border-accent transition-colors whitespace-nowrap"
          >
            Test in live simulator
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="w-full py-2 px-3 rounded-md text-xs text-ink-muted hover:text-ink flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to recommended
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-6 lg:p-8 max-w-[1160px]">
        {/* Hero Preset Strip */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-ink tracking-tight">
                {selectedCategory === 'all'
                  ? 'One fast script for sh.reddit.com'
                  : selectedCategory === 'keybinds'
                  ? 'Keyboard shortcuts'
                  : CATEGORY_META[selectedCategory].label}
              </h1>
              <p className="text-sm text-ink-secondary mt-1.5 max-w-2xl leading-relaxed">
                {selectedCategory === 'all'
                  ? 'Consolidates Redgifs Embed Tweaks, Gallery Arrow Navigation, and Remove Infinite Scroll — plus document-start de-bloat rules to make modern Reddit faster and quieter.'
                  : selectedCategory === 'keybinds'
                  ? 'Click any keycap to rebind. Shortcuts automatically pause inside inputs, textareas, and Reddit’s native fullscreen lightbox.'
                  : CATEGORY_META[selectedCategory].description}
              </p>
            </div>
            {selectedCategory !== 'keybinds' && (
              <div className="text-xs text-ink-muted whitespace-nowrap shrink-0 font-mono tabular-nums">
                Active profile:{' '}
                <span className="text-ink">
                  {BUILT_IN_PRESETS.find((p) => p.id === config.activePresetId)?.name || 'Custom'}
                </span>
              </div>
            )}
          </div>

          {/* Preset Selector Strip */}
          {selectedCategory !== 'keybinds' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {BUILT_IN_PRESETS.map((preset) => {
                const isActive = config.activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onApplyBuiltInPreset(preset.id)}
                    className={`p-4 rounded-lg border text-left transition-colors flex flex-col justify-between gap-2 ${
                      isActive
                        ? 'bg-raised border-accent'
                        : 'bg-surface border-hairline hover:border-hairline-strong'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">{preset.name}</span>
                      <span className="font-mono text-xs tabular-nums text-ink-muted">
                        {preset.enabledModules.length}
                      </span>
                    </div>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Keyboard Map Editor */}
        {selectedCategory === 'keybinds' ? (
          <div className="border border-hairline rounded-lg bg-surface divide-y divide-hairline">
            <div className="flex items-center justify-between px-5 py-3.5">
              <span className="text-xs font-medium text-ink-secondary">
                {capturingKey
                  ? `Press any key to bind "${KEYBIND_LABELS[capturingKey].label}" (Esc cancels)`
                  : 'Click a keycap to customize'}
              </span>
              <button
                type="button"
                onClick={onResetKeybinds}
                className="text-xs text-ink-muted hover:text-ink transition-colors whitespace-nowrap"
              >
                Reset keys
              </button>
            </div>
            {(Object.keys(DEFAULT_KEYBINDS) as (keyof KeybindMap)[]).map((action) => {
              const current = config.keybinds[action];
              const isListening = capturingKey === action;
              const hasConflict = duplicateKeys.has(current.toLowerCase());
              return (
                <div
                  key={action}
                  className="flex items-center justify-between gap-4 px-5 py-3.5"
                >
                  <div>
                    <div className="text-sm font-medium text-ink">
                      {KEYBIND_LABELS[action].label}
                    </div>
                    <div className="text-xs text-ink-muted mt-0.5">
                      {KEYBIND_LABELS[action].hint}
                      {hasConflict && (
                        <span className="text-danger ml-2">· Duplicate key binding</span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCapturingKey(isListening ? null : action)}
                    onKeyDown={(e) => {
                      if (!isListening) return;
                      e.preventDefault();
                      e.stopPropagation();
                      if (e.key === 'Escape') {
                        setCapturingKey(null);
                        return;
                      }
                      onUpdateKeybind(action, e.key);
                      setCapturingKey(null);
                    }}
                    onBlur={() => {
                      if (isListening) setCapturingKey(null);
                    }}
                    className={`min-w-[84px] h-9 px-3 rounded-md font-mono text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      isListening
                        ? 'bg-accent text-white border-accent'
                        : hasConflict
                        ? 'bg-raised text-danger border-danger'
                        : 'bg-raised text-ink border-hairline-strong hover:border-accent'
                    }`}
                  >
                    {isListening ? 'Listening…' : formatKeyLabel(current)}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <>
            {/* Search & Filter Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search modules, scripts, or selectors…"
                  className="w-full h-9 pl-9 pr-3 rounded-md bg-surface border border-hairline text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1 p-1 rounded-md bg-surface border border-hairline self-start">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'enabled', label: 'Enabled' },
                    { id: 'disabled', label: 'Disabled' },
                    { id: 'high', label: 'High impact' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === tab.id
                        ? 'bg-raised text-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Module List */}
            {filteredModules.length === 0 ? (
              <div className="border border-hairline rounded-lg bg-surface p-10 text-center">
                <p className="text-sm text-ink-secondary mb-3">
                  No modules match your current search or filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setStatusFilter('all');
                    setSelectedCategory('all');
                  }}
                  className="px-4 py-2 rounded-md bg-raised border border-hairline-strong text-xs font-medium text-ink hover:border-accent"
                >
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="border border-hairline rounded-lg bg-surface divide-y divide-hairline">
                {filteredModules.map((mod) => {
                  const enabled = config.enabledModules[mod.id];
                  const expanded = expandedId === mod.id;
                  return (
                    <div key={mod.id} className="transition-colors">
                      <div className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-raised/40 transition-colors">
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : mod.id)}
                          className="flex-1 min-w-0 text-left"
                        >
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-sm font-semibold text-ink">
                              {mod.title}
                            </span>
                            <span className="text-xs text-ink-muted">
                              <span aria-hidden="true">· </span>
                              {CATEGORY_META[mod.category].shortLabel}
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                mod.impact === 'High'
                                  ? 'text-ok'
                                  : mod.impact === 'Medium'
                                  ? 'text-warn'
                                  : 'text-ink-muted'
                              }`}
                            >
                              <span aria-hidden="true" className="text-ink-muted">· </span>
                              {mod.impact} impact
                            </span>
                            {mod.replaces && (
                              <span className="text-xs text-ink-secondary">
                                <span aria-hidden="true" className="text-ink-muted">· </span>
                                Replaces {mod.replaces}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                            {mod.summary}
                          </p>
                        </button>

                        <div className="flex items-center gap-3 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() => setExpandedId(expanded ? null : mod.id)}
                            aria-label={expanded ? 'Collapse details' : 'Expand details'}
                            className="p-1.5 text-ink-muted hover:text-ink transition-colors"
                          >
                            {expanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            aria-label={`Toggle ${mod.title}`}
                            onClick={() => onToggleModule(mod.id)}
                            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                              enabled
                                ? 'bg-accent border-accent'
                                : 'bg-canvas border-hairline-strong'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                                enabled ? 'translate-x-5' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="px-5 pb-5 pt-1 bg-canvas/50 border-t border-hairline/70">
                          <div className="pt-3 text-xs text-ink-secondary leading-relaxed">
                            <span className="text-ink font-medium">Why it matters: </span>
                            {mod.problemSolved}
                          </div>
                          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                            <span className="text-ink-muted">Targets:</span>
                            {mod.selectors.map((sel) => (
                              <code
                                key={sel}
                                className="font-mono text-[11px] text-ink-secondary"
                              >
                                {sel}
                              </code>
                            ))}
                          </div>
                          {renderParamControl(mod)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
