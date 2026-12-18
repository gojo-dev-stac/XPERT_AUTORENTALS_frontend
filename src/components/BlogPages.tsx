import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen } from 'lucide-react';
import { apiUrl } from '../utils/api';

type PublishedPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  body?: string;
  cover_image_url: string;
  published_at: string;
};

function formatPublishedDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' }).format(new Date(value));
}

export function BlogIndexPage() {
  const [posts, setPosts] = useState<PublishedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/blog/'))
      .then(async (response) => {
        if (!response.ok) throw new Error(`Could not load articles (HTTP ${response.status}).`);
        return (await response.json()) as PublishedPost[];
      })
      .then((result) => {
        if (active) setPosts(result);
      })
      .catch((issue) => {
        if (active) setError(issue instanceof Error ? issue.message : 'Could not load articles.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="light-section section-pad min-h-[65vh]">
      <div className="wrap">
        <p className="eyebrow">Xpert Autorentals · Insights</p>
        <h1 className="section-title">Guidance for the road ahead.</h1>
        <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-600">
          Updates and practical information from the Xpert Autorentals team.
        </p>
        {loading && <p className="mt-10 text-slate-500">Loading articles...</p>}
        {error && <p role="alert" className="mt-10 text-red-700">{error}</p>}
        {!loading && !error && !posts.length && (
          <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <BookOpen className="mx-auto text-blue-600" size={30} aria-hidden="true" />
            <h2 className="mt-4 text-xl font-semibold text-slate-900">No articles yet</h2>
            <p className="mt-2 text-slate-600">New guidance and updates will appear here.</p>
          </div>
        )}
        {posts.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {posts.map((post) => (
              <article key={post.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                {post.cover_image_url && (
                  <img className="aspect-[16/9] w-full object-cover" src={post.cover_image_url} alt="" loading="lazy" />
                )}
                <div className="p-6">
                  <p className="text-sm font-medium text-blue-700">{formatPublishedDate(post.published_at)}</p>
                  <h2 className="mt-3 font-display text-xl font-semibold text-slate-900">{post.title}</h2>
                  <p className="mt-3 leading-relaxed text-slate-600">{post.excerpt}</p>
                  <Link className="mt-5 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-800" to={`/blog/${post.slug}`}>
                    Read article <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function BlogDetailPage() {
  const { slug = '' } = useParams();
  const [post, setPost] = useState<PublishedPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(apiUrl(`/api/blog/${encodeURIComponent(slug)}/`))
      .then(async (response) => {
        if (response.status === 404) throw new Error('Article not found.');
        if (!response.ok) throw new Error(`Could not load article (HTTP ${response.status}).`);
        return (await response.json()) as PublishedPost;
      })
      .then((result) => {
        if (active) setPost(result);
      })
      .catch((issue) => {
        if (active) setError(issue instanceof Error ? issue.message : 'Could not load article.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (post) document.title = `${post.title} | Xpert Autorentals`;
  }, [post]);

  if (loading) {
    return <main className="light-section section-pad min-h-[65vh]"><div className="wrap">Loading article...</div></main>;
  }
  if (error || !post) {
    return (
      <main className="light-section section-pad min-h-[65vh]">
        <div className="wrap">
          <h1 className="section-title">{error || 'Article not found.'}</h1>
          <Link className="mt-6 inline-flex items-center gap-2 font-semibold text-blue-700" to="/blog">
            <ArrowLeft size={17} aria-hidden="true" /> Back to insights
          </Link>
        </div>
      </main>
    );
  }

  return (
    <article className="light-section legal-page section-pad">
      <div className="wrap">
        <Link className="mb-8 inline-flex items-center gap-2 font-semibold text-blue-700" to="/blog">
          <ArrowLeft size={17} aria-hidden="true" /> All insights
        </Link>
        <p className="eyebrow">Xpert Autorentals · {formatPublishedDate(post.published_at)}</p>
        <h1 className="section-title">{post.title}</h1>
        <p className="mt-5 max-w-3xl text-xl leading-relaxed text-slate-600">{post.excerpt}</p>
        {post.cover_image_url && (
          <img className="mt-9 max-h-[34rem] w-full rounded-2xl object-cover" src={post.cover_image_url} alt="" />
        )}
        <div className="mt-10 max-w-3xl space-y-5 text-lg leading-relaxed text-slate-700">
          {(post.body ?? '').split(/\n\s*\n/).filter(Boolean).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </div>
    </article>
  );
}
