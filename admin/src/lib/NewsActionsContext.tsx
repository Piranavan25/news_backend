'use client';

import { createContext, useContext, useState, useCallback } from 'react';

interface NewsActionsContextValue {
  onRefresh: (() => void) | null;
  onLoadMore: (() => void) | null;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  hasMore: boolean;
  registerActions: (actions: {
    onRefresh: () => void;
    onLoadMore?: (() => void) | null;
    isRefreshing: boolean;
    isLoadingMore?: boolean;
    hasMore?: boolean;
  }) => void;
  clearActions: () => void;
}

const NewsActionsContext = createContext<NewsActionsContextValue>({
  onRefresh: null,
  onLoadMore: null,
  isRefreshing: false,
  isLoadingMore: false,
  hasMore: false,
  registerActions: () => {},
  clearActions: () => {},
});

export function NewsActionsProvider({ children }: { children: React.ReactNode }) {
  const [actions, setActions] = useState<{
    onRefresh: (() => void) | null;
    onLoadMore: (() => void) | null;
    isRefreshing: boolean;
    isLoadingMore: boolean;
    hasMore: boolean;
  }>({
    onRefresh: null,
    onLoadMore: null,
    isRefreshing: false,
    isLoadingMore: false,
    hasMore: false,
  });

  const registerActions = useCallback(
    (newActions: {
      onRefresh: () => void;
      onLoadMore?: (() => void) | null;
      isRefreshing: boolean;
      isLoadingMore?: boolean;
      hasMore?: boolean;
    }) => {
      setActions({
        onRefresh: newActions.onRefresh,
        onLoadMore: newActions.onLoadMore ?? null,
        isRefreshing: newActions.isRefreshing,
        isLoadingMore: newActions.isLoadingMore ?? false,
        hasMore: newActions.hasMore ?? false,
      });
    },
    []
  );

  const clearActions = useCallback(() => {
    setActions({
      onRefresh: null,
      onLoadMore: null,
      isRefreshing: false,
      isLoadingMore: false,
      hasMore: false,
    });
  }, []);

  return (
    <NewsActionsContext.Provider value={{ ...actions, registerActions, clearActions }}>
      {children}
    </NewsActionsContext.Provider>
  );
}

export function useNewsActions() {
  return useContext(NewsActionsContext);
}
