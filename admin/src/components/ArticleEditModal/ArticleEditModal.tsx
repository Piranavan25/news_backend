'use client';

import { useState } from 'react';
import {
  apiFetch,
  formatCategoryLabel,
  uploadArticleImage,
  type ScrapedArticle,
  type ScrapedArticleStatus,
} from '@/lib/api';
import styles from './ArticleEditModal.module.css';

interface ArticleEditModalProps {
  article: ScrapedArticle;
  availableCategories: string[];
  onClose: () => void;
  onSaved: (updated: ScrapedArticle) => void;
}

export default function ArticleEditModal({
  article,
  availableCategories,
  onClose,
  onSaved,
}: ArticleEditModalProps) {
  const [title, setTitle] = useState(article.title);
  const [category, setCategory] = useState(article.category);
  const [status, setStatus] = useState<ScrapedArticleStatus>(article.status);
  const [excerpt, setExcerpt] = useState(article.excerpt || '');
  const [content, setContent] = useState(article.content || '');
  const [imageUrl, setImageUrl] = useState(article.image_url || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categoryOptions = Array.from(new Set([...availableCategories, article.category].filter(Boolean)));

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const uploaded = await uploadArticleImage(file);
      setImageUrl(uploaded.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated = await apiFetch<ScrapedArticle>(`/api/scraped-articles/${article.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: title.trim(),
          category: category.trim(),
          status,
          excerpt: excerpt.trim() || null,
          content: content.trim() || null,
          image_url: imageUrl.trim() || null,
        }),
      });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save article');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2>Edit Scraped Article</h2>
            <p className={styles.subtitle}>
              Edit content or replace watermarked images before publishing
            </p>
          </div>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className={styles.form}>
          {error && <div className={styles.errorBox}>{error}</div>}

          <div className={styles.field}>
            <label className={styles.label}>Title</label>
            <input
              type="text"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <label className={styles.label}>Category</label>
              <select
                className={styles.input}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {formatCategoryLabel(cat)} ({cat})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Status</label>
              <select
                className={styles.input}
                value={status}
                onChange={(e) => setStatus(e.target.value as ScrapedArticleStatus)}
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>

          {/* Image replacement section */}
          <div className={styles.field}>
            <label className={styles.label}>
              Article Image (replace if scraped image has a watermark)
            </label>
            <div className={styles.imageSection}>
              <div className={styles.imagePreviewBox}>
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={imageUrl} alt="Article preview" className={styles.imagePreview} />
                ) : (
                  <span className={styles.noImageText}>No image</span>
                )}
              </div>
              <div className={styles.imageControls}>
                <input
                  type="url"
                  className={styles.input}
                  placeholder="https://... clean image URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <div className={styles.imageButtons}>
                  <label className={styles.uploadBtn}>
                    {uploading ? 'Uploading…' : 'Upload New Image'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      hidden
                    />
                  </label>
                  {imageUrl && (
                    <button
                      type="button"
                      className={styles.clearImageBtn}
                      onClick={() => setImageUrl('')}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Excerpt / Summary</label>
            <textarea
              className={`${styles.input} ${styles.textareaSmall}`}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Optional short summary..."
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Content</label>
            <textarea
              className={`${styles.input} ${styles.textareaLarge}`}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Full article body..."
            />
          </div>

          <div className={styles.footer}>
            <button type="button" className={styles.cancelBtn} onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className={styles.saveBtn} disabled={saving || uploading}>
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
