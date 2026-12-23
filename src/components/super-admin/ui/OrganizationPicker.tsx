"use client";

import {
  Button,
  CloseButton,
  Combobox,
  Loader,
  ScrollArea,
  Text,
  TextInput,
  useCombobox,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconBuilding } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, api } from "@/lib/api/super-admin/client";
import type { PaginationMeta } from "@/components/super-admin/ui/TablePagination";

export type OrganizationOption = {
  uid: string;
  name: string;
};

type OrganizationOptionsResponse = {
  items: OrganizationOption[];
  meta: PaginationMeta;
};

type OrganizationPickerProps = {
  value: OrganizationOption | null;
  onChange: (organization: OrganizationOption | null) => void;
  className?: string;
  label?: string;
  placeholder?: string;
};

const OPTIONS_PAGE_SIZE = 20;

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError || error instanceof Error) {
    return error.message;
  }
  return fallback;
}

function mergeUniqueOptions(
  existing: OrganizationOption[],
  incoming: OrganizationOption[],
): OrganizationOption[] {
  const seen = new Set(existing.map((item) => item.uid));
  const merged = [...existing];
  for (const item of incoming) {
    if (!seen.has(item.uid)) {
      seen.add(item.uid);
      merged.push(item);
    }
  }
  return merged;
}

export default function OrganizationPicker({
  value,
  onChange,
  className,
  label = "Organization",
  placeholder = "Search organizations...",
}: OrganizationPickerProps) {
  const combobox = useCombobox({
    onDropdownClose: () => {
      combobox.resetSelectedOption();
      setSearch("");
      setIsSearching(false);
    },
  });

  const [search, setSearch] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, 300);

  const [options, setOptions] = useState<OrganizationOption[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  const activeRequestRef = useRef<AbortController | null>(null);
  const lastFetchedQueryRef = useRef<string | null>(null);

  const fetchOptionsPage = useCallback(
    async (targetPage: number, searchQuery: string, append: boolean) => {
      activeRequestRef.current?.abort();
      const controller = new AbortController();
      activeRequestRef.current = controller;

      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const params = new URLSearchParams({
          page: String(targetPage),
          limit: String(OPTIONS_PAGE_SIZE),
        });
        const trimmedSearch = searchQuery.trim();
        if (trimmedSearch) {
          params.set("search", trimmedSearch);
        }

        const response = await api.get<OrganizationOptionsResponse>(
          `/admin/organizations/options?${params.toString()}`,
          { signal: controller.signal },
        );

        if (
          !response.success ||
          !response.data ||
          !Array.isArray(response.data.items)
        ) {
          throw new Error(
            "The organizations API returned an invalid response.",
          );
        }

        const { items, meta } = response.data;
        setOptions((prev) =>
          append ? mergeUniqueOptions(prev, items) : items,
        );
        setPage(meta.page);
        setTotal(meta.total);
        setTotalPages(meta.totalPages);
        setHasLoadedOnce(true);
        lastFetchedQueryRef.current = trimmedSearch;
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          getErrorMessage(requestError, "Unable to load organizations."),
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    return () => {
      activeRequestRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!combobox.dropdownOpened) return;

    const trimmedSearch = debouncedSearch.trim();
    if (hasLoadedOnce && lastFetchedQueryRef.current === trimmedSearch) {
      return;
    }

    void fetchOptionsPage(1, trimmedSearch, false);
  }, [
    combobox.dropdownOpened,
    debouncedSearch,
    hasLoadedOnce,
    fetchOptionsPage,
  ]);

  const hasMore = page < totalPages;

  const handleLoadMore = () => {
    if (loading || loadingMore || !hasMore) return;
    void fetchOptionsPage(page + 1, debouncedSearch, true);
  };

  const handleScrollPositionChange = ({ y }: { x: number; y: number }) => {
    if (!hasMore || loading || loadingMore) return;
    if (y > 0 && options.length > 0) {
      // Viewport-agnostic fallback: ScrollArea + Load more button handles exact paging,
      // while near-bottom scroll is handled via onBottomReached when available.
    }
  };

  const displayValue = isSearching ? search : (value?.name ?? "");

  return (
    <Combobox
      store={combobox}
      withinPortal={false}
      onOptionSubmit={(selectedUid) => {
        const selected =
          options.find((item) => item.uid === selectedUid) ?? null;
        if (selected) {
          onChange(selected);
        }
        setSearch("");
        setIsSearching(false);
        combobox.closeDropdown();
      }}
    >
      <Combobox.Target>
        <TextInput
          className={className}
          label={label}
          placeholder={placeholder}
          leftSection={<IconBuilding size={16} />}
          value={displayValue}
          onFocus={() => {
            combobox.openDropdown();
          }}
          onClick={() => {
            combobox.openDropdown();
          }}
          onChange={(event) => {
            const nextValue = event.currentTarget.value;
            setSearch(nextValue);
            setIsSearching(true);
            combobox.openDropdown();
            combobox.updateSelectedOptionIndex();
          }}
          rightSection={
            loading ? (
              <Loader size={16} />
            ) : value ? (
              <CloseButton
                size="sm"
                aria-label="Clear selected organization"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(null);
                  setSearch("");
                  setIsSearching(false);
                }}
              />
            ) : (
              <Combobox.Chevron />
            )
          }
          rightSectionPointerEvents={value && !loading ? "auto" : "none"}
        />
      </Combobox.Target>

      <Combobox.Dropdown>
        <Combobox.Options>
          <ScrollArea.Autosize
            mah={260}
            type="scroll"
            onScrollPositionChange={handleScrollPositionChange}
            onBottomReached={handleLoadMore}
          >
            {loading && options.length === 0 ? (
              <Combobox.Empty>Loading organizations...</Combobox.Empty>
            ) : error && options.length === 0 ? (
              <Combobox.Empty>
                <div className="flex flex-col items-center gap-2 py-2">
                  <Text size="xs" c="red">
                    {error}
                  </Text>
                  <Button
                    size="xs"
                    variant="light"
                    color="red"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() =>
                      void fetchOptionsPage(1, debouncedSearch, false)
                    }
                  >
                    Retry
                  </Button>
                </div>
              </Combobox.Empty>
            ) : options.length === 0 ? (
              <Combobox.Empty>
                {debouncedSearch.trim()
                  ? "No matching organizations"
                  : "No organizations found"}
              </Combobox.Empty>
            ) : (
              <>
                {options.map((organization) => (
                  <Combobox.Option
                    key={organization.uid}
                    value={organization.uid}
                    active={value?.uid === organization.uid}
                  >
                    <Text size="sm" truncate>
                      {organization.name}
                    </Text>
                  </Combobox.Option>
                ))}
                {hasMore && (
                  <div className="border-t border-gray-200 p-1">
                    <Button
                      size="xs"
                      variant="subtle"
                      fullWidth
                      loading={loadingMore}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={handleLoadMore}
                    >
                      Load more ({options.length} of {total.toLocaleString()})
                    </Button>
                  </div>
                )}
                {error && options.length > 0 && (
                  <div className="flex items-center justify-between gap-2 border-t border-gray-200 px-2 py-1">
                    <Text size="xs" c="red" truncate>
                      {error}
                    </Text>
                    <Button
                      size="xs"
                      variant="subtle"
                      color="red"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={handleLoadMore}
                    >
                      Retry
                    </Button>
                  </div>
                )}
              </>
            )}
          </ScrollArea.Autosize>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
