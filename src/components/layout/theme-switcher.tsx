'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, Sun, Monitor, Palette, Check } from 'lucide-react';
import { useTheme } from 'next-themes';
import { flushSync } from 'react-dom';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { useThemeStore, COLOR_THEMES, type ColorThemeId } from '@/stores/theme.store';

const MODE_OPTIONS = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'System', icon: Monitor },
] as const;

export function ThemeSwitcher({ className }: { className?: string }) {
  const { theme: mode, setTheme: setMode, resolvedTheme } = useTheme();
  const { colorTheme, setColorTheme } = useThemeStore();
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = document.documentElement;
    if (colorTheme === 'zinc') {
      el.removeAttribute('data-color-theme');
    } else {
      el.setAttribute('data-color-theme', colorTheme);
    }
  }, [colorTheme]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target as Node) &&
        buttonRef.current && !buttonRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const handleModeChange = useCallback((newMode: string) => {
    const button = buttonRef.current;
    if (!button) { setMode(newMode); return; }

    const willToggleDark =
      (newMode === 'dark' && resolvedTheme !== 'dark') ||
      (newMode === 'light' && resolvedTheme !== 'light') ||
      (newMode === 'system' && resolvedTheme !== (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));

    if (!willToggleDark) { setMode(newMode); return; }

    const { top, left, width, height } = button.getBoundingClientRect();
    const x = left + width / 2;
    const y = top + height / 2;
    const vw = window.visualViewport?.width ?? window.innerWidth;
    const vh = window.visualViewport?.height ?? window.innerHeight;
    const maxRadius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

    const apply = () => { flushSync(() => setMode(newMode)); };

    if (typeof document.startViewTransition !== 'function') { apply(); return; }

    const transition = document.startViewTransition(apply);
    transition?.ready?.then?.(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`] },
        { duration: 400, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
      );
    });
  }, [setMode, resolvedTheme]);

  const handleColorChange = (id: ColorThemeId) => {
    setColorTheme(id);
  };

  return (
    <div className="relative">
      <Button
        ref={buttonRef}
        variant="outline"
        size="icon"
        onClick={() => setOpen(!open)}
        className={cn('relative h-9 w-9', className)}
      >
        <Palette className="h-4 w-4" />
        <span className="sr-only">Theme settings</span>
      </Button>

      {open && (
        <div
          ref={panelRef}
          className="absolute right-0 top-full mt-2 w-64 rounded-lg border border-border/50 bg-popover p-3 shadow-lg z-50 space-y-4"
        >
          {/* Color Theme */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Color</span>
            <div className="grid grid-cols-7 gap-1.5">
              {COLOR_THEMES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleColorChange(t.id)}
                  className={cn(
                    'group relative flex h-8 w-8 items-center justify-center rounded-md border transition-colors',
                    colorTheme === t.id
                      ? 'border-foreground'
                      : 'border-border/60 hover:border-foreground/30'
                  )}
                  title={t.label}
                >
                  <span
                    className="h-4 w-4 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                  {colorTheme === t.id && (
                    <Check className="absolute h-3 w-3 text-foreground" style={{ filter: 'drop-shadow(0 0 2px rgba(0,0,0,0.3))' }} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Mode */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mode</span>
            <div className="flex gap-1 rounded-lg bg-muted p-1">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => handleModeChange(opt.id)}
                  className={cn(
                    'flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-medium transition-colors',
                    mode === opt.id
                      ? 'bg-background shadow-sm text-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <opt.icon className="h-3.5 w-3.5" />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
