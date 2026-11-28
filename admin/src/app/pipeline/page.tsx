'use client';

import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout/DashboardLayout';
import { apiFetch, formatCategoryLabel, type NewsSource, type NewsSourceSection } from '@/lib/api';
import { useNewsActions } from '@/lib/NewsActionsContext';
import styles from './pipeline.module.css';

const DEFAULT_SELECTORS = JSON.stringify(
  {
    article_card: 'article',
    title_link: 'h2 a',
    image: 'img',
  },
  null,
  2
);

export default function PipelinePage() {
  const [sources, setSources] = useState<NewsSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [scrapingStates, setScrapingStates] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Add website modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newSite, setNewSite] = useState({
    name: '',
    base_url: '',
    language: 'ta',
    section_name: '',
    listing_url: '',
    category: 'world',
    selectors_json: DEFAULT_SELECTORS,
  });
  const [creating, setCreating] = useState(false);

  // Edit website & sections modal
  const [editingSource, setEditingSource] = useState<NewsSource | null>(null);
  const [editSourceForm, setEditSourceForm] = useState({
    name: '',
    base_url: '',
    language: 'ta',
  });
  const [newSection, setNewSection] = useState({
    name: '',
    listing_url: '',
    category: '',
    selectors_json: DEFAULT_SELECTORS,
  });
  const [savingSource, setSavingSource] = useState(false);

  const { registerActions, clearActions } = useNewsActions();

  const fetchSources = useCallback(async () => {
    setError(null);
    try {
      const data = await apiFetch<{ sources: NewsSource[] }>('/api/sources/');
      setSources(data.sources || []);
      setEditingSource((prev) =>
        prev ? data.sources.find((s) => s.id === prev.id) || null : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sources');
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchSources();
    setIsRefreshing(false);
  }, [fetchSources]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchSources();
      setLoading(false);
    })();
  }, [fetchSources]);

  useEffect(() => {
    registerActions({
      onRefresh: handleRefresh,
      isRefreshing,
      hasMore: false,
    });
    return () => clearActions();
  }, [registerActions, clearActions, handleRefresh, isRefreshing]);

  const handleRunNow = async (sourceId: string) => {
    setScrapingStates((prev) => ({ ...prev, [sourceId]: true }));
    try {
      const result = await apiFetch<{ articles_saved?: number; duplicates_skipped?: number }>(
        `/api/scraping/run/${sourceId}`,
        { method: 'POST' }
      );
      await fetchSources();
      alert(
        `Scraping completed! Saved ${result.articles_saved ?? 0} new articles (${result.duplicates_skipped ?? 0} duplicates skipped).`
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to trigger scraping');
    } finally {
      setScrapingStates((prev) => ({ ...prev, [sourceId]: false }));
    }
  };

  const toggleStatus = async (source: NewsSource) => {
    try {
      const updated = await apiFetch<NewsSource>(`/api/sources/${source.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !source.is_active }),
      });
      setSources((prev) =>
        prev.map((s) => (s.id === source.id ? { ...s, is_active: updated.is_active } : s))
      );
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update source status');
    }
  };

  const handleCreateSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await apiFetch<NewsSource>('/api/sources/', {
        method: 'POST',
        body: JSON.stringify({
          name: newSite.name.trim(),
          base_url: newSite.base_url.trim(),
          language: newSite.language,
          is_active: true,
        }),
      });

      if (newSite.listing_url.trim() && newSite.category.trim()) {
        let parsedSelectors: Record<string, unknown> = {};
        try {
          parsedSelectors = JSON.parse(newSite.selectors_json || '{}');
        } catch {
          alert('Invalid JSON in selectors; source created without initial section.');
          parsedSelectors = {};
        }
        if (Object.keys(parsedSelectors).length > 0) {
          await apiFetch<NewsSourceSection>(`/api/sources/${created.id}/sections`, {
            method: 'POST',
            body: JSON.stringify({
              name: newSite.section_name.trim() || formatCategoryLabel(newSite.category),
              listing_url: newSite.listing_url.trim(),
              category: newSite.category.trim().toLowerCase(),
              selectors: parsedSelectors,
              is_active: true,
            }),
          });
        }
      }

      setShowAddModal(false);
      setNewSite({
        name: '',
        base_url: '',
        language: 'ta',
        section_name: '',
        listing_url: '',
        category: 'world',
        selectors_json: DEFAULT_SELECTORS,
      });
      await fetchSources();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to create website source');
    } finally {
      setCreating(false);
    }
  };

  const openEditModal = (source: NewsSource) => {
    setEditingSource(source);
    setEditSourceForm({
      name: source.name,
      base_url: source.base_url,
      language: source.language || 'ta',
    });
  };

  const handleSaveSourceEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSource) return;
    setSavingSource(true);
    try {
      await apiFetch(`/api/sources/${editingSource.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: editSourceForm.name.trim(),
          base_url: editSourceForm.base_url.trim(),
          language: editSourceForm.language,
        }),
      });
      await fetchSources();
      setEditingSource(null);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update source');
    } finally {
      setSavingSource(false);
    }
  };

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSource) return;
    let parsedSelectors: Record<string, unknown> = {};
    try {
      parsedSelectors = JSON.parse(newSection.selectors_json || '{}');
    } catch {
      alert('Selectors must be valid JSON.');
      return;
    }

    try {
      await apiFetch(`/api/sources/${editingSource.id}/sections`, {
        method: 'POST',
        body: JSON.stringify({
          name: newSection.name.trim(),
          listing_url: newSection.listing_url.trim(),
          category: newSection.category.trim().toLowerCase(),
          selectors: parsedSelectors,
          is_active: true,
        }),
      });
      setNewSection({
        name: '',
        listing_url: '',
        category: '',
        selectors_json: DEFAULT_SELECTORS,
      });
      await fetchSources();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to add section');
    }
  };

  const handleToggleSection = async (section: NewsSourceSection) => {
    try {
      await apiFetch(`/api/sources/sections/${section.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !section.is_active }),
      });
      await fetchSources();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update section');
    }
  };

  const handleDeleteSection = async (section: NewsSourceSection) => {
    if (!confirm(`Delete section "${section.name}"?`)) return;
    try {
      await apiFetch(`/api/sources/sections/${section.id}`, { method: 'DELETE' });
      await fetchSources();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete section');
    }
  };

  return (
    <DashboardLayout>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Pipeline Setup</h1>
          <p className={styles.pageSubtitle}>
            Configure news scraping websites, section categories, and run pipelines
          </p>
        </div>
        <button type="button" className={styles.addBtn} onClick={() => setShowAddModal(true)}>
          <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Add Website
        </button>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>#</th>
              <th>Website Name</th>
              <th>Base URL</th>
              <th>Categories</th>
              <th>Status</th>
              <th>Last Run</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className={styles.emptyCell}>
                  Loading scraping sources…
                </td>
              </tr>
            ) : sources.length === 0 ? (
              <tr>
                <td colSpan={7} className={styles.emptyCell}>
                  No websites configured yet. Click &ldquo;+ Add Website&rdquo; to add one.
                </td>
              </tr>
            ) : (
              sources.map((source, index) => (
                <tr key={source.id}>
                  <td className={styles.rowId}>{index + 1}</td>
                  <td className={styles.websiteName}>
                    <div>{source.name}</div>
                    <span className={styles.langTag}>{source.language.toUpperCase()}</span>
                  </td>
                  <td>
                    <a
                      href={source.base_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.url}
                    >
                      {source.base_url}
                    </a>
                  </td>
                  <td>
                    <div className={styles.sectionTags}>
                      {(source.sections || []).length === 0 ? (
                        <span className={styles.mutedSmall}>No sections</span>
                      ) : (
                        (source.sections || []).map((sec) => (
                          <span key={sec.id} className={styles.sectionChip}>
                            {formatCategoryLabel(sec.category)}
                          </span>
                        ))
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${source.is_active ? 'badge-success' : 'badge-danger'}`}>
                      {source.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className={styles.lastRun}>
                    {source.last_scraped_at
                      ? new Date(source.last_scraped_at).toLocaleString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Never'}
                    {source.last_scrape_status && (
                      <div className={styles.scrapeStatusSub}>{source.last_scrape_status}</div>
                    )}
                  </td>
                  <td>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.runNowBtn}
                        onClick={() => handleRunNow(source.id)}
                        disabled={scrapingStates[source.id] || !source.is_active}
                        title={source.is_active ? 'Run Scraping Now' : 'Enable source first'}
                      >
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                          />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        {scrapingStates[source.id] ? 'Running…' : 'Run'}
                      </button>
                      <button
                        type="button"
                        className={styles.editBtn}
                        onClick={() => openEditModal(source)}
                      >
                        <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                        Edit
                      </button>
                      <button
                        type="button"
                        className={source.is_active ? styles.disableBtn : styles.enableBtn}
                        onClick={() => toggleStatus(source)}
                      >
                        {source.is_active ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Website Modal */}
      {showAddModal && (
        <div className={styles.modalOverlay} onClick={() => setShowAddModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Add Website Source</h2>
              <button type="button" className={styles.closeBtn} onClick={() => setShowAddModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleCreateSource}>
              <div className={styles.modalBody}>
                <label className={styles.fieldLabel}>Website Name</label>
                <input
                  className={styles.input}
                  placeholder="e.g. Virakesari"
                  value={newSite.name}
                  onChange={(e) => setNewSite((p) => ({ ...p, name: e.target.value }))}
                  required
                />
                <label className={styles.fieldLabel}>Base URL</label>
                <input
                  type="url"
                  className={styles.input}
                  placeholder="https://www.virakesari.lk"
                  value={newSite.base_url}
                  onChange={(e) => setNewSite((p) => ({ ...p, base_url: e.target.value }))}
                  required
                />
                <label className={styles.fieldLabel}>Language</label>
                <select
                  className={styles.input}
                  value={newSite.language}
                  onChange={(e) => setNewSite((p) => ({ ...p, language: e.target.value }))}
                >
                  <option value="ta">Tamil (ta)</option>
                  <option value="en">English (en)</option>
                </select>

                <div className={styles.sectionDivider}>Optional Initial Section</div>
                <label className={styles.fieldLabel}>Category Slug (e.g. world, malayagam, sports)</label>
                <input
                  className={styles.input}
                  placeholder="world"
                  value={newSite.category}
                  onChange={(e) => setNewSite((p) => ({ ...p, category: e.target.value }))}
                />
                <label className={styles.fieldLabel}>Section Listing URL</label>
                <input
                  type="url"
                  className={styles.input}
                  placeholder="https://www.example.com/world"
                  value={newSite.listing_url}
                  onChange={(e) => setNewSite((p) => ({ ...p, listing_url: e.target.value }))}
                />
                <label className={styles.fieldLabel}>CSS Selectors (JSON)</label>
                <textarea
                  className={`${styles.input} ${styles.codeTextarea}`}
                  value={newSite.selectors_json}
                  onChange={(e) => setNewSite((p) => ({ ...p, selectors_json: e.target.value }))}
                />
              </div>
              <div className={styles.modalFooter}>
                <button type="button" className={styles.cancelBtn} onClick={() => setShowAddModal(false)}>
                  Cancel
                </button>
                <button type="submit" className={styles.addBtn} disabled={creating}>
                  {creating ? 'Creating…' : 'Add Source'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Source & Sections Modal */}
      {editingSource && (
        <div className={styles.modalOverlay} onClick={() => setEditingSource(null)}>
          <div className={`${styles.modal} ${styles.modalWide}`} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <h2>Configure Source: {editingSource.name}</h2>
              <button type="button" className={styles.closeBtn} onClick={() => setEditingSource(null)}>
                ✕
              </button>
            </div>
            <div className={styles.modalBody}>
              <form onSubmit={handleSaveSourceEdit} className={styles.subForm}>
                <div className={styles.row2}>
                  <div>
                    <label className={styles.fieldLabel}>Website Name</label>
                    <input
                      className={styles.input}
                      value={editSourceForm.name}
                      onChange={(e) => setEditSourceForm((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className={styles.fieldLabel}>Language</label>
                    <select
                      className={styles.input}
                      value={editSourceForm.language}
                      onChange={(e) => setEditSourceForm((p) => ({ ...p, language: e.target.value }))}
                    >
                      <option value="ta">Tamil (ta)</option>
                      <option value="en">English (en)</option>
                    </select>
                  </div>
                </div>
                <label className={styles.fieldLabel}>Base URL</label>
                <input
                  type="url"
                  className={styles.input}
                  value={editSourceForm.base_url}
                  onChange={(e) => setEditSourceForm((p) => ({ ...p, base_url: e.target.value }))}
                  required
                />
                <div className={styles.inlineEnd}>
                  <button type="submit" className={styles.addBtn} disabled={savingSource}>
                    {savingSource ? 'Saving…' : 'Save Website Details'}
                  </button>
                </div>
              </form>

              <div className={styles.sectionDivider}>Configured Sections & Categories</div>
              <div className={styles.sectionList}>
                {(editingSource.sections || []).map((sec) => (
                  <div key={sec.id} className={styles.sectionRow}>
                    <div className={styles.sectionInfo}>
                      <div className={styles.sectionTitle}>
                        <strong>{sec.name}</strong>
                        <span className={styles.sectionChip}>{sec.category}</span>
                      </div>
                      <div className={styles.sectionUrl}>{sec.listing_url}</div>
                    </div>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={sec.is_active ? styles.disableBtn : styles.enableBtn}
                        onClick={() => handleToggleSection(sec)}
                      >
                        {sec.is_active ? 'Disable' : 'Enable'}
                      </button>
                      <button
                        type="button"
                        className={styles.disableBtn}
                        onClick={() => handleDeleteSection(sec)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddSection} className={styles.subForm}>
                <div className={styles.sectionDivider}>Add New Category Section</div>
                <div className={styles.row2}>
                  <div>
                    <label className={styles.fieldLabel}>Section Name</label>
                    <input
                      className={styles.input}
                      placeholder="e.g. Sports"
                      value={newSection.name}
                      onChange={(e) => setNewSection((p) => ({ ...p, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div>
                    <label className={styles.fieldLabel}>Category Slug</label>
                    <input
                      className={styles.input}
                      placeholder="e.g. sports"
                      value={newSection.category}
                      onChange={(e) => setNewSection((p) => ({ ...p, category: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <label className={styles.fieldLabel}>Listing URL</label>
                <input
                  type="url"
                  className={styles.input}
                  placeholder="https://..."
                  value={newSection.listing_url}
                  onChange={(e) => setNewSection((p) => ({ ...p, listing_url: e.target.value }))}
                  required
                />
                <label className={styles.fieldLabel}>CSS Selectors (JSON)</label>
                <textarea
                  className={`${styles.input} ${styles.codeTextarea}`}
                  value={newSection.selectors_json}
                  onChange={(e) => setNewSection((p) => ({ ...p, selectors_json: e.target.value }))}
                />
                <div className={styles.inlineEnd}>
                  <button type="submit" className={styles.addBtn}>
                    + Add Section
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
