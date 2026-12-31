import React, { useEffect, useState } from 'react';
import { Check, Download } from 'lucide-react';

interface InstallGuideViewProps {
  onDownloadScript: () => void;
}

const MIGRATION_KEY = 'redditrefined_migration_checks_v1';

const MIGRATION_ITEMS = [
  {
    id: 'ret',
    title: 'Disable Redgifs Embed Tweaks (RET)',
    detail: 'Replaced by the Media & Redgifs + Lazy Stub engine with shared single-player locking.',
  },
  {
    id: 'gallery',
    title: 'Disable Reddit Image Gallery Arrow Navigation',
    detail: 'Replaced by hover-scoped gallery arrows with native fullscreen lightbox conflict guarding.',
  },
  {
    id: 'infinite',
    title: 'Disable Reddit Remove Infinite Scroll',
    detail: 'Replaced by Pagination & DOM pruning so only one MutationObserver runs on sh.reddit.com.',
  },
  {
    id: 'reload',
    title: 'Hard-refresh any open Reddit tabs (Ctrl/Cmd + Shift + R)',
    detail: 'Allows document-start CSS and telemetry silencing to attach before Reddit hydrates.',
  },
];

const MANAGERS = [
  {
    name: 'Violentmonkey (recommended)',
    browsers: 'Chrome, Firefox, Edge, Brave',
    steps: [
      'Install Violentmonkey from your browser extension store.',
      'Click Download .user.js in the top-right header.',
      'Drag the downloaded reddit-refined.user.js file onto any browser tab, or open Violentmonkey Dashboard → + → Install from file.',
      'Click Confirm Installation, then open any sh.reddit.com tab.',
    ],
  },
  {
    name: 'Tampermonkey',
    browsers: 'Chrome, Firefox, Edge, Opera, Safari',
    steps: [
      'Install Tampermonkey and ensure Developer Mode is enabled on Chromium browsers if required.',
      'Open the Script Output tab and click Copy Script (or Download .user.js).',
      'Open Tampermonkey Dashboard → Create a new script, paste the contents, and press Ctrl/Cmd + S.',
      'Disable your three older scripts to avoid duplicate observers.',
    ],
  },
  {
    name: 'Userscripts (Safari)',
    browsers: 'macOS Safari',
    steps: [
      'Install the open-source Userscripts extension from the App Store.',
      'Place reddit-refined.user.js inside your chosen Userscripts folder.',
      'Enable the extension for reddit.com and redgifs.com in Safari Settings.',
    ],
  },
];

export function InstallGuideView({ onDownloadScript }: InstallGuideViewProps) {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(MIGRATION_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MIGRATION_KEY, JSON.stringify(checked));
    } catch {
      // Ignore storage quota errors
    }
  }, [checked]);

  const completedCount = MIGRATION_ITEMS.filter((i) => checked[i.id]).length;

  return (
    <div className="max-w-[960px] mx-auto p-6 lg:p-8 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-ink tracking-tight">
            Install & migration guide
          </h1>
          <p className="text-sm text-ink-secondary mt-1.5 leading-relaxed max-w-2xl">
            Replace your three older userscripts cleanly in under two minutes so nothing competes for keyboard arrows, iframes, or DOM observers.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadScript}
          className="h-9 px-4 rounded-md bg-accent text-white text-xs font-medium hover:bg-accent-hover flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" />
          Download .user.js
        </button>
      </div>

      {/* Migration Checklist */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold text-ink">Migration checklist</h2>
          <span className="font-mono text-xs tabular-nums text-ink-muted">
            {completedCount}/{MIGRATION_ITEMS.length} completed
          </span>
        </div>
        <div className="border border-hairline rounded-lg bg-surface divide-y divide-hairline">
          {MIGRATION_ITEMS.map((item) => {
            const done = !!checked[item.id];
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                className="w-full flex items-start gap-3.5 px-5 py-4 text-left hover:bg-raised/40 transition-colors"
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded border shrink-0 flex items-center justify-center transition-colors ${
                    done ? 'bg-accent border-accent text-white' : 'bg-canvas border-hairline-strong'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5" />}
                </span>
                <div>
                  <div className={`text-sm font-medium ${done ? 'text-ink-muted line-through' : 'text-ink'}`}>
                    {item.title}
                  </div>
                  <div className="text-xs text-ink-secondary mt-0.5 leading-relaxed">
                    {item.detail}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Browser Manager Setup */}
      <section>
        <h2 className="text-base font-semibold text-ink mb-3">Browser extension setup</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MANAGERS.map((mgr) => (
            <div
              key={mgr.name}
              className="rounded-lg border border-hairline bg-surface p-5 flex flex-col gap-3"
            >
              <div>
                <h3 className="text-sm font-semibold text-ink">{mgr.name}</h3>
                <div className="text-xs text-ink-muted mt-0.5">{mgr.browsers}</div>
              </div>
              <ol className="space-y-2 text-xs text-ink-secondary leading-relaxed list-decimal list-inside">
                {mgr.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </section>

      {/* Permissions Breakdown */}
      <section>
        <h2 className="text-base font-semibold text-ink mb-3">Script permissions explained</h2>
        <div className="border border-hairline rounded-lg bg-surface divide-y divide-hairline text-xs">
          {[
            {
              grant: 'GM_getValue / GM_setValue',
              why: 'Syncs mute state and volume across reddit.com and cross-origin redgifs.com embeds.',
            },
            {
              grant: 'GM_addStyle',
              why: 'Injects static CSS rules at document-start for instant ad hiding, content-visibility, and blur stripping.',
            },
            {
              grant: 'GM_registerMenuCommand',
              why: 'Adds quick toggle commands (Auto-Pause, Pagination, Jump Thread) to your userscript extension menu.',
            },
            {
              grant: '@run-at document-start',
              why: 'Blocks telemetry beacons, ?tl= redirects, and bloat CSS before Reddit renders its first frame.',
            },
          ].map((row) => (
            <div key={row.grant} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6">
              <code className="font-mono text-ink w-56 shrink-0">{row.grant}</code>
              <span className="text-ink-secondary leading-relaxed">{row.why}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
