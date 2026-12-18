import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, LoaderCircle, Pencil, Plus, Save } from 'lucide-react';
import { apiUrl } from '../utils/api';

type PostStatus = 'draft' | 'published';
type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  cover_image_url: string;
  status: PostStatus;
  author_email: string;
  published_at: string | null;
  updated_at: string;
};
type PostDraft = Omit<BlogPost, 'id' | 'slug' | 'author_email' | 'published_at' | 'updated_at'>;

const emptyDraft: PostDraft = {
  title: '',
  excerpt: '',
  body: '',
  cover_image_url: '',
  status: 'draft',
};

export function AdminBlogPanel({ accessToken }: { accessToken: string }) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [draft, setDraft] = useState<PostDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadPosts() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/blog-posts/'), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `Could not load posts (HTTP ${response.status}).`);
      setPosts(result as BlogPost[]);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not load posts.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPosts();
  }, [accessToken]);

  function editPost(post: BlogPost) {
    setEditingId(post.id);
    setDraft({
      title: post.title,
      excerpt: post.excerpt,
      body: post.body,
      cover_image_url: post.cover_image_url,
      status: post.status,
    });
    setError('');
    setNotice('');
  }

  function clearDraft() {
    setDraft(emptyDraft);
    setEditingId(null);
  }

  async function savePost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch(
        apiUrl(editingId ? `/api/admin/blog-posts/${editingId}/` : '/api/admin/blog-posts/'),
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(draft),
        },
      );
      const result = await response.json();
      if (!response.ok) {
        const detail = Object.entries(result)
          .flatMap(([field, messages]) => Array.isArray(messages) ? messages.map((message) => `${field}: ${message}`) : [])
          .join(' ');
        throw new Error(result.detail || detail || `Could not save post (HTTP ${response.status}).`);
      }
      setNotice(draft.status === 'published' ? 'Article published.' : 'Draft saved.');
      clearDraft();
      await loadPosts();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not save post.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <div>
        <p className="text-sm font-semibold text-blue-700">Content studio</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Blog & insights</h1>
        <p className="mt-2 text-sm text-slate-500">Write an article, save it as a draft or publish it to the public website.</p>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

      <div className="mt-7 grid items-start gap-6 2xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,0.85fr)]">
        <form onSubmit={savePost} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-semibold text-slate-900">{editingId ? 'Edit article' : 'Write an article'}</h2>
            {editingId && <button type="button" onClick={clearDraft} className="text-sm font-semibold text-slate-500 hover:text-slate-800">Cancel edit</button>}
          </div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="post-title">
            Article title
            <input id="post-title" required maxLength={200} value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
          </label>
          <label className="block text-sm font-medium text-slate-700" htmlFor="post-excerpt">
            Short summary
            <textarea id="post-excerpt" required maxLength={320} rows={2} value={draft.excerpt} onChange={(event) => setDraft((current) => ({ ...current, excerpt: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
          </label>
          <label className="block text-sm font-medium text-slate-700" htmlFor="post-body">
            Article text <span className="font-normal text-slate-400">(separate paragraphs with a blank line)</span>
            <textarea id="post-body" required rows={10} value={draft.body} onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))} className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 leading-relaxed outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
          </label>
          <label className="block text-sm font-medium text-slate-700" htmlFor="post-image">
            Cover image URL <span className="font-normal text-slate-400">(optional, HTTPS)</span>
            <input id="post-image" type="url" value={draft.cover_image_url} onChange={(event) => setDraft((current) => ({ ...current, cover_image_url: event.target.value }))} placeholder="https://..." className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10" />
          </label>
          <label className="block text-sm font-medium text-slate-700" htmlFor="post-status">
            Publish status
            <select id="post-status" value={draft.status} onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as PostStatus }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10">
              <option value="draft">Save as draft</option>
              <option value="published">Publish now</option>
            </select>
          </label>
          <button type="submit" disabled={saving} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
            {saving ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : editingId ? <Save size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
            {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create article'}
          </button>
        </form>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 p-5">
            <BookOpen size={19} className="text-blue-700" aria-hidden="true" />
            <div>
              <h2 className="font-semibold text-slate-900">Articles</h2>
              <p className="text-sm text-slate-500">{posts.length} saved</p>
            </div>
          </div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Loading articles...</div>
          ) : posts.length ? (
            <ul className="divide-y divide-slate-100">
              {posts.map((post) => (
                <li key={post.id} className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${post.status === 'published' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>{post.status}</span>
                      <h3 className="mt-2 break-words font-semibold text-slate-900">{post.title}</h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">{post.excerpt}</p>
                    </div>
                    <button type="button" aria-label={`Edit ${post.title}`} onClick={() => editPost(post)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50">
                      <Pencil size={15} aria-hidden="true" />
                    </button>
                  </div>
                  {post.status === 'published' && <a className="mt-3 inline-block text-xs font-semibold text-blue-700 hover:text-blue-800" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">View public article ↗</a>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-8 text-center text-sm text-slate-500">No articles yet. Create a draft or publish your first post.</p>
          )}
        </div>
      </div>
    </section>
  );
}
