"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconMenu2 } from "@tabler/icons-react";

type TopBarProps = {
  breadcrumbParent?: string;
  title: string;
  searchPlaceholder?: string;
  notificationCount?: number;
  onSearchChange?: (value: string) => void;
  onMenuOpen?: () => void;
  rightSlot?: ReactNode;
};

export default function TopBar({
  breadcrumbParent = "Wellness Spot",
  title,
  searchPlaceholder = "Search patients, orders, products...",
  notificationCount = 4,
  onSearchChange,
  onMenuOpen,
  rightSlot,
}: TopBarProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-soft bg-surface px-4 sm:h-[72px] sm:gap-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        {onMenuOpen && (
          <button
            type="button"
            onClick={onMenuOpen}
            aria-label="Open navigation menu"
            className="grid size-9 shrink-0 place-items-center rounded-md border border-border-soft bg-surface text-copy hover:bg-panel lg:hidden"
          >
            <IconMenu2 className="size-5" stroke={1.75} />
          </button>
        )}
        <div className="min-w-0">
          <p className="truncate text-xs text-muted">
            {breadcrumbParent} <span className="mx-1 text-subtle">&gt;</span>{" "}
            <span className="text-copy">{title}</span>
          </p>
          <h1 className="truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
            {title}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <label className="relative hidden w-[290px] sm:block">
          <span className="sr-only">{searchPlaceholder}</span>
          <input
            ref={searchInputRef}
            type="search"
            placeholder={searchPlaceholder}
            onChange={(e) => onSearchChange?.(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-surface pl-3 pr-11 text-xs text-ink placeholder:text-subtle focus:border-portal-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
          />
          <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-border-soft bg-panel px-1.5 py-0.5 text-[10px] font-medium text-muted">
            ⌘K
          </kbd>
        </label>

        {rightSlot}

        <button
          type="button"
          aria-label="Notifications"
          className="relative grid size-9 place-items-center rounded-md border border-border-soft bg-surface text-copy hover:bg-panel"
        >
          <span aria-hidden="true">🔔</span>
          {notificationCount > 0 && (
            <span className="absolute -right-1 -top-1 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white">
              {notificationCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
