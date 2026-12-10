'use client';

import { Monitor, Moon, Sun } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';

type Choice = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'spillit-theme';
const NEXT: Record<Choice, Choice> = { system: 'dark', dark: 'light', light: 'system' };
const ICONS = { system: Monitor, light: Sun, dark: Moon } as const;

const listeners = new Set<() => void>();

function read(): Choice {
  const t = document.documentElement.dataset.theme;
  return t === 'light' || t === 'dark' ? t : 'system';
}

function apply(choice: Choice) {
  const root = document.documentElement;
  if (choice === 'system') delete root.dataset.theme;
  else root.dataset.theme = choice;
  try {
    if (choice === 'system') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Private mode / blocked storage: the choice still applies for this page view.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Theme: System (default, follows the OS) → Dark → Light. The saved choice is applied before paint by
 * `themeInitScript` in the root layout; this button only changes it.
 */
export function ThemeToggle() {
  const t = useTranslations('Theme');
  // Server render and hydration show "system"; the real choice appears right after hydration.
  const choice = useSyncExternalStore(subscribe, read, () => 'system' as Choice);
  const Icon = ICONS[choice];
  const label = `${t('label')}: ${t(choice)}`;

  return (
    <button
      type="button"
      onClick={() => apply(NEXT[choice])}
      aria-label={label}
      title={label}
      className="grid size-9 shrink-0 place-items-center rounded-pill border border-border text-text-muted transition-colors hover:border-text hover:text-text"
    >
      <Icon aria-hidden className="size-4" />
    </button>
  );
}
