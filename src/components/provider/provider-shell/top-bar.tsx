"use client";

import type { ReactNode } from "react";
import { ActionIcon, TextInput } from "@mantine/core";
import { IconBell, IconMenu2, IconSearch } from "@tabler/icons-react";

type ProviderTopBarProps = {
  breadcrumbParent?: string;
  title: string;
  searchPlaceholder?: string;
  onSearchChange?: (value: string) => void;
  onMenuOpen?: () => void;
  rightSlot?: ReactNode;
};

export default function ProviderTopBar({
  breadcrumbParent = "Provider Portal",
  title,
  searchPlaceholder = "Search reviews, patients...",
  onSearchChange,
  onMenuOpen,
  rightSlot,
}: ProviderTopBarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border-soft bg-surface px-4 sm:h-18 sm:gap-4 sm:px-6">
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
        {onSearchChange && (
          <div className="hidden w-72 sm:block">
            <TextInput
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              leftSection={<IconSearch size={15} stroke={1.75} />}
              size="sm"
              onChange={(event) => onSearchChange(event.currentTarget.value)}
            />
          </div>
        )}

        {rightSlot}

        <ActionIcon
          variant="default"
          size="lg"
          aria-label="Notifications"
          title="Notifications"
        >
          <IconBell size={18} stroke={1.75} />
        </ActionIcon>
      </div>
    </header>
  );
}
