'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import DashboardLayout from '@/components/DashboardLayout/DashboardLayout';
import {
  apiFetch,
  formatCategoryLabel,
  uploadArticleImage,
  type ScrapedArticle,
  type ScrapedArticleStatus,
} from '@/lib/api';
import styles from './news.module.css';

export default function ArticleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params?.id || '');

  const [article, setArticle] = useState<ScrapedArticle | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState<ScrapedArticleStatus>('pending');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const [art, catsRes] = await Promise.all([
          apiFetch<ScrapedArticle>(`/api/scraped-articles/${id}`),
          apiFetch<{ categories: string[] }>('/api/scraped-articles/categories'),
        ]);
        setArticle(art);
        setCategories(Array.from(new Set([...catsRes.categories, art.category].filter(Boolean))));
        setTitle(art.title);
        setCategory(art.category);
        setStatus(art.status);
        setExcerpt(art.excerpt || '');
        setContent(art.content || '');
        setImageUrl(art.image_url || '');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load article');
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadArticleImage(file);
      setImageUrl(uploaded.url);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!article) return;
    setSaving(true);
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
      setArticle(updated);
      setIsEditing(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!article) return;
    if (!confirm(`Delete "${article.title}"?`)) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/scraped-articles/${article.id}`, { method: 'DELETE' });
      router.push('/');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete article');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className={styles.centerState}>
          <div className={styles.spinner} />
          <p>Loading article…</p>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !article) {
    return (
      <DashboardLayout>
        <div className={styles.centerState}>
          <h2>Article Not Found</h2>
          <p className={styles.muted}>{error || 'Could not load this article.'}</p>
          <Link href="/" className={styles.backButton}>
            Back to News Portal
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  const displayDate = new Date(article.published_at || article.scraped_at).toLocaleString();

  return (
    <DashboardLayout>
      <div className={styles.container}>
        <div className={styles.topBar}>
          <Link href="/" className={styles.backButton}>
            ← Back to Portal
          </Link>
          <div className={styles.topActions}>
            {!isEditing ? (
              <button type="button" className={styles.editBtn} onClick={() => setIsEditing(true)}>
                Edit Content & Image
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => {
                    setTitle(article.title);
                    setCategory(article.category);
                    setStatus(article.status);
                    setExcerpt(article.excerpt || '');
                    setContent(article.content || '');
                    setImageUrl(article.image_url || '');
                    setIsEditing(false);
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.saveBtn}
                  onClick={handleSave}
                  disabled={saving || uploading}
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </>
            )}
            <button
              type="button"
              className={styles.deleteBtn}
              onClick={handleDelete}
              disabled={deleting}
            >
              {deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>

        <article className={styles.articleCard}>
          <div className={styles.badges}>
            <span className={styles.categoryBadge}>{formatCategoryLabel(article.category)}</span>
            <span className="badge badge-info">{article.status}</span>
          </div>

          {isEditing ? (
            <div className={styles.editFields}>
              <label className={styles.label}>Title</label>
              <input
                className={styles.input}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <div className={styles.row2}>
                <div>
                  <label className={styles.label}>Category</label>
                  <select
                    className={styles.input}
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {formatCategoryLabel(cat)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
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
            </div>
          ) : (
            <h1 className={styles.title}>{article.title}</h1>
          )}

          <div className={styles.meta}>
            <span className={styles.sourceName}>{article.news_sources?.name || 'Source'}</span>
            <span>•</span>
            <time>{displayDate}</time>
            <span>•</span>
            <a
              href={article.original_url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.originalLink}
            >
              View Original Source ↗
            </a>
          </div>

          {/* Image display / replacement */}
          <div className={styles.imageSection}>
            {imageUrl ? (
              <div className={styles.imageWrapper}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl} alt={title} className={styles.image} />
              </div>
            ) : (
              <div className={styles.noImageBox}>No image attached</div>
            )}

            {isEditing && (
              <div className={styles.imageEditor}>
                <label className={styles.label}>
                  Replace Image URL (use clean image if scraped one has a watermark)
                </label>
                <input
                  type="url"
                  className={styles.input}
                  placeholder="https://..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
                <div className={styles.imageActions}>
                  <label className={styles.uploadBtn}>
                    {uploading ? 'Uploading…' : 'Upload Replacement Image'}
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
                      className={styles.clearBtn}
                      onClick={() => setImageUrl('')}
                    >
                      Remove Watermarked Image
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {isEditing ? (
            <div className={styles.editFields}>
              <label className={styles.label}>Excerpt</label>
              <textarea
                className={`${styles.input} ${styles.excerptInput}`}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
              />
              <label className={styles.label}>Article Content</label>
              <textarea
                className={`${styles.input} ${styles.contentInput}`}
                value={content}
                onChange={(e) => setContent(e.target.value)}
              />
            </div>
          ) : (
            <div className={styles.contentBody}>
              {article.excerpt && <p className={styles.excerptText}>{article.excerpt}</p>}
              {(article.content || 'No content extracted.')
                .split(/\n{2,}/)
                .map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
            </div>
          )}
        </article>
      </div>
    </DashboardLayout>
  );
}
