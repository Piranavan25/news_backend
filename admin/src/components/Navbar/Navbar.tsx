'use client';

import { useState, useEffect } from 'react';
import styles from './Navbar.module.css';
import { useNewsActions } from '@/lib/NewsActionsContext';

interface NavbarProps {
  onToggleTheme: () => void;
  isDark: boolean;
  onToggleSidebar: () => void;
}

export default function Navbar({ onToggleTheme, isDark, onToggleSidebar }: NavbarProps) {
  const [time, setTime] = useState<Date | null>(null);
  const { onRefresh, onLoadMore, isRefreshing, isLoadingMore, hasMore } = useNewsActions();

  useEffect(() => {
    setTime(new Date());
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (date: Date) =>
    date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

  const formatDate = (date: Date) =>
    date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });

  return (
    <header className={styles.navbar}>
      <div className={styles.logoArea}>
        <div className={styles.logoIcon}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L2 7l10 5 10-5-10-5z" fill="currentColor" opacity="0.9" />
            <path d="M2 17l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M2 12l10 5 10-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <div className={styles.logoText}>
          <span className={styles.logoTitle}>NewsFlow</span>
          <span className={styles.logoSubtitle}>Automation Platform</span>
        </div>
      </div>

      <button className={styles.hamburger} onClick={onToggleSidebar} aria-label="Toggle menu">
        <span className={styles.hamburgerLine} />
        <span className={styles.hamburgerLine} />
        <span className={styles.hamburgerLine} />
      </button>

      <div className={styles.clockWidget}>
        <div className={styles.clockTime}>
          {time ? (
            <>
              <span className={styles.clockDigits}>{formatTime(time)}</span>
              <span className={styles.clockTick} aria-hidden="true" />
            </>
          ) : (
            <span className={styles.clockDigits}>--:--:-- --</span>
          )}
        </div>
        <div className={styles.clockDate}>{time ? formatDate(time) : ''}</div>
      </div>

      <div className={styles.rightActions}>
        {onRefresh && (
          <button
            className={styles.navActionBtn}
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh"
            aria-label="Refresh"
          >
            <svg
              width="15"
              height="15"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
              className={isRefreshing ? styles.spinning : ''}
            >
              <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className={styles.navActionLabel}>
              {isRefreshing ? 'Refreshing…' : 'Refresh'}
            </span>
          </button>
        )}

        {onLoadMore && hasMore && (
          <button
            className={`${styles.navActionBtn} ${styles.navActionBtnAccent}`}
            onClick={onLoadMore}
            disabled={isLoadingMore}
            title="Load more articles"
            aria-label="Load more articles"
          >
            <svg
              width="15"
              height="15"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.5"
              className={isLoadingMore ? styles.spinning : ''}
            >
              {isLoadingMore ? (
                <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              ) : (
                <path d="M19 9l-7 7-7-7" />
              )}
            </svg>
            <span className={styles.navActionLabel}>
              {isLoadingMore ? 'Loading…' : 'Load More'}
            </span>
          </button>
        )}

        <button
          className={styles.themeToggle}
          onClick={onToggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle theme"
        >
          {isDark ? (
            <svg width="18" height="18" fill="none" viewBox="0 0 24 24">
              <path
                d="M12 7a5 5 0 1 0 0 10A5 5 0 0 0 12 7zm0-5v2M12 20v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M2 12h2M20 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg width="18" height="18" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z" />
            </svg>
          )}
          <span>{isDark ? 'Light' : 'Dark'}</span>
        </button>
      </div>
    </header>
  );
}
