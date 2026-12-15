import { LiveAd, useAds } from './LiveAds';
import { useEffect, useState } from 'react';
import {
  BarChart3, BookOpen, ChevronRight, CircleDollarSign, ClipboardCheck,
  ExternalLink, FileText, Globe2, ImagePlus, LayoutDashboard, Menu,
  PenLine, Plus, Search, Settings2, ShieldCheck, Sparkles, TrendingUp,
  Upload, Users, WalletCards, X,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';

type View = 'overview' | 'articles' | 'ads' | 'revenue' | 'settings';

const navItems: { id: View; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'articles', label: 'Articles', icon: FileText },
  { id: 'ads', label: 'Ad setup', icon: WalletCards },
  { id: 'revenue', label: 'Revenue ledger', icon: BarChart3 },
  { id: 'settings', label: 'Site settings', icon: Settings2 },
];

type Article = { title: string; category: string; status: string; date: string; views: string; color: string; details?: string; banner?: string };
let articles: Article[] = [
  { title: 'The 7 new streaming releases everyone will be talking about this week', category: 'Streaming', status: 'Published', date: 'Dec 09, 2026', views: '12.4k', color: 'coral' },
  { title: 'Inside the season’s most anticipated Hollywood premieres', category: 'Hollywood', status: 'Draft', date: 'Dec 10, 2026', views: '—', color: 'violet' },
  { title: 'What we know so far about the next big awards-season contenders', category: 'Awards', status: 'Published', date: 'Dec 07, 2026', views: '8.7k', color: 'gold' },
];

const revenueRows = [
  { date: 'Dec 10, 2026', network: 'Monetag', placement: 'Article in-feed', gross: 48.2, expense: 0, status: 'Recorded' },
  { date: 'Dec 09, 2026', network: 'Adsterra', placement: 'Homepage banner', gross: 31.8, expense: 4.5, status: 'Recorded' },
  { date: 'Dec 08, 2026', network: 'SmartLink', placement: 'Read more CTA', gross: 26.4, expense: 0, status: 'Pending' },
];

function App() {
  const [view, setView] = useState<View>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showArticle, setShowArticle] = useState(false);
  const [showPublic, setShowPublic] = useState(false);
  const [isAdmin, setIsAdmin] = useState(window.location.pathname.startsWith('/admin'));
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [articleOpen, setArticleOpen] = useState(window.location.hash.startsWith('#article'));
  const [, refreshArticles] = useState(0);

  const publishArticle = (article: Article) => {
    articles = [article, ...articles];
    refreshArticles((value) => value + 1);
    setShowArticle(false);
  };

  useEffect(() => {
    const handlePublicAction = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest('.read-link') || target.closest('.public-cards article')) {
        event.preventDefault();
        window.history.pushState({}, '', '#article');
        setArticleOpen(true);
      }
      if (target.closest('.link-button')) setView('articles');
      if (target.closest('.text-button') && target.textContent?.includes('Continue setup')) setView('settings');
    };
    const handleHashChange = () => setArticleOpen(window.location.hash.startsWith('#article'));
    document.addEventListener('click', handlePublicAction);
    window.addEventListener('hashchange', handleHashChange);
    return () => { document.removeEventListener('click', handlePublicAction); window.removeEventListener('hashchange', handleHashChange); };
  }, []);

  if (showPublic || !isAdmin) {
    if (articleOpen) return <PublicArticlePage onBack={() => { setArticleOpen(false); window.history.pushState({}, '', '/'); }} />;
    return <PublicPreviewWithAds onBack={() => { setShowPublic(false); setIsAdmin(true); window.history.pushState({}, '', '/admin'); }} />;
  }
  if (!isAuthenticated) return <AdminLogin onLogin={() => setIsAuthenticated(true)} onViewSite={() => { setIsAdmin(false); window.history.pushState({}, '', '/'); }} />;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand"><span className="brand-mark">SP</span><span>scene<span>pulse</span></span></div>
        <div className="workspace-switcher"><div className="workspace-avatar">S</div><div><b>Scene Pulse</b><small>Media workspace</small></div><ChevronRight size={16} /></div>
        <nav className="nav-list">
          <small className="nav-label">WORKSPACE</small>
          {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={view === id ? 'active' : ''} onClick={() => { setView(id); setMobileOpen(false); }}><Icon size={18} />{label}{id === 'revenue' && <span className="nav-dot" />}</button>)}
          <small className="nav-label nav-label-bottom">PUBLISHING</small>
          <button onClick={() => setShowPublic(true)}><Globe2 size={18} />View live site <ExternalLink size={14} className="nav-external" /></button>
        </nav>
        <div className="sidebar-bottom"><div className="partner-card"><div className="partner-icon"><Users size={16} /></div><div><b>Partner view</b><small>Both owners can see this</small></div><ShieldCheck size={16} /></div><div className="profile"><div className="profile-avatar">FA</div><div><b>Frank Ahmed</b><small>Owner</small></div><ChevronRight size={15} /></div></div>
      </aside>

      <main className="main-content">
        <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={20} /></button><div className="breadcrumbs"><b>{navItems.find((item) => item.id === view)?.label}</b></div><div className="top-actions"><button className="preview-button" onClick={() => setShowPublic(true)}><Globe2 size={16} /> Preview site</button><button className="icon-button"><Search size={18} /></button><div className="top-avatar">FA</div></div></header>
        <div className="page-container">
          {view === 'overview' && <Overview onCreate={() => setShowArticle(true)} onViewRevenue={() => setView('revenue')} onViewArticles={() => setView('articles')} onSetup={() => setView('settings')} />}
          {view === 'articles' && <Articles onCreate={() => setShowArticle(true)} />}
          {view === 'ads' && <AdsSlotManagerControls />}
          {view === 'revenue' && <Revenue />}
          {view === 'settings' && <Settings />}
        </div>
      </main>
      {showArticle && <ArticleModalLive onClose={() => setShowArticle(false)} onPublish={publishArticle} />}
    </div>
  );
}

function AdminLogin({ onLogin, onViewSite }: { onLogin: () => void; onViewSite: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    if (isSupabaseConfigured && supabase) {
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) setError(authError.message);
      else onLogin();
    } else if (email && password) {
      onLogin();
    } else {
      setError('Enter an email and password to continue preview mode.');
    }
    setLoading(false);
  }

  return <div className="login-shell"><div className="login-orbit orbit-one" /><div className="login-orbit orbit-two" /><div className="login-card"><button className="login-brand" onClick={onViewSite}><span className="brand-mark">SP</span><span>scene<span>pulse</span></span></button><div className="login-eyebrow">Private workspace</div><h1>Welcome back.</h1><p className="login-subtitle">Sign in to manage stories, ads, and the business behind your publication.</p><form onSubmit={handleSubmit}><label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" autoComplete="email" /></label><label>Password<div className="password-field"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" /><span>Forgot?</span></div></label>{error && <div className="login-error">{error}</div>}<button className="primary-button login-submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in to admin'} <ChevronRight size={16} /></button></form><div className="login-note"><ShieldCheck size={15} /><span>{isSupabaseConfigured ? 'Protected by Supabase Auth' : 'Preview mode · connect Supabase for live authentication'}</span></div><button className="view-site-link" onClick={onViewSite}><Globe2 size={14} /> View public website</button></div></div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function Overview({ onCreate, onViewRevenue, onViewArticles, onSetup }: { onCreate: () => void; onViewRevenue: () => void; onViewArticles: () => void; onSetup: () => void }) {
  return <>
    <PageHeading eyebrow="Wednesday, December 10, 2026" title="Good morning, Frank" description="Here’s what’s happening across your publication today." action={<button className="primary-button" onClick={onCreate}><Plus size={17} /> New article</button>} />
    <div className="setup-banner"><div className="setup-icon"><Sparkles size={20} /></div><div className="setup-copy"><b>Make your first publish count</b><span>Complete your workspace setup to start building traffic and earning together.</span></div><button className="text-button">Continue setup <ChevronRight size={15} /></button><div className="setup-progress"><strong>3</strong><span>/ 5 steps</span><div className="progress-track"><i /></div></div></div>
    <div className="metric-grid"><Metric label="Monthly revenue" value="$1,284.60" trend="+18.4%" note="vs. last month" icon={<CircleDollarSign />} positive /><Metric label="Published articles" value="28" trend="+6" note="this month" icon={<BookOpen />} positive /><Metric label="Total visitors" value="84.2k" trend="+24.8%" note="vs. last month" icon={<TrendingUp />} positive /><Metric label="Partner split" value="50 / 50" trend="On track" note="next payout Dec 31" icon={<Users />} /> </div>
    <div className="content-grid"><section className="panel recent-panel"><div className="panel-header"><div><h2>Recent articles</h2><p>Your latest stories and their performance.</p></div><button className="link-button" onClick={() => {}}>View all <ChevronRight size={15} /></button></div><ArticleTable compact /></section><section className="panel earnings-panel"><div className="panel-header"><div><h2>Revenue this month</h2><p>Across all active ad networks.</p></div><button className="icon-button"><ExternalLink size={16} /></button></div><div className="earnings-number">$1,284.60 <span>USD</span></div><div className="chart"><div className="chart-y"><span>$500</span><span>$250</span><span>$0</span></div><div className="chart-area"><div className="chart-line" /><div className="chart-dots"><i /><i /><i /><i /><i /><i /><i /></div><div className="chart-x"><span>Nov 18</span><span>Nov 25</span><span>Dec 02</span><span>Dec 10</span></div></div></div><button className="secondary-button full" onClick={onViewRevenue}>Open revenue ledger <ChevronRight size={15} /></button></section></div>
  </>;
}

function Metric({ label, value, trend, note, icon, positive }: { label: string; value: string; trend: string; note: string; icon: React.ReactNode; positive?: boolean }) { return <div className="metric-card"><div className="metric-top"><span>{label}</span><div className="metric-icon">{icon}</div></div><strong>{value}</strong><div className="metric-bottom"><span className={positive ? 'trend positive' : 'trend'}>{trend}</span><small>{note}</small></div></div>; }

function ArticleTable({ compact = false }: { compact?: boolean }) { return <div className="article-table"><div className="table-row table-head"><span>ARTICLE</span><span>STATUS</span><span>{compact ? 'VIEWS' : 'PUBLISHED'}</span><span /></div>{articles.map((article) => <div className="table-row" key={article.title}><div className="article-title"><div className={`article-thumb ${article.color}`}><PenLine size={14} /></div><div><b>{article.title}</b><small>{article.category} · {article.date}</small></div></div><span className={`status ${article.status.toLowerCase()}`}>{article.status}</span><span className="table-muted">{compact ? article.views : article.date}</span><ChevronRight size={16} className="row-chevron" /></div>)}</div>; }

function Articles({ onCreate }: { onCreate: () => void }) { return <><PageHeading eyebrow="Publishing" title="Articles" description="Create useful, original stories that your audience and search engines can trust." action={<button className="primary-button" onClick={onCreate}><Plus size={17} /> New article</button>} /><div className="toolbar"><div className="search-field"><Search size={16} /><input placeholder="Search articles" /></div><button className="filter-button">All categories <ChevronRight size={15} /></button><button className="filter-button">All statuses <ChevronRight size={15} /></button></div><section className="panel"><ArticleTable /></section></>; }

function Ads() { return <><PageHeading eyebrow="Monetization" title="Ad setup" description="Connect your networks and control exactly where ads appear across the site." action={<button className="primary-button"><Plus size={17} /> Add ad network</button>} /><div className="ad-notice"><ShieldCheck size={19} /><div><b>Ads are currently in preview mode</b><span>Placements will appear on the live site once you enable them.</span></div><button className="toggle on"><i /></button></div><div className="ad-grid"><AdCard name="Monetag" type="SmartLink" status="Active" placement="Read more CTA" color="purple" /><AdCard name="Adsterra" type="Banner ads" status="Active" placement="Homepage + articles" color="orange" /><div className="add-card"><div className="add-circle"><Plus size={21} /></div><b>Connect another network</b><span>SmartLink, popunder, native or display ads</span></div></div><section className="panel placement-panel"><div className="panel-header"><div><h2>Placement guide</h2><p>Keep ad density balanced for a better reader experience.</p></div><ClipboardCheck size={20} className="panel-icon" /></div><div className="placement-list"><Placement name="Homepage banner" description="Above the latest stories" enabled /><Placement name="In-article native" description="After the second paragraph" enabled /><Placement name="SmartLink CTA" description="On the ‘Read full story’ button" enabled /></div></section></>; }
function AdCard({ name, type, status, placement, color }: { name: string; type: string; status: string; placement: string; color: string }) { return <div className="ad-card"><div className={`ad-logo ${color}`}>{name.slice(0, 1)}</div><div className="ad-card-title"><b>{name}</b><small>{type}</small></div><span className="status published">{status}</span><div className="ad-card-line"><span>Primary placement</span><b>{placement}</b></div><button className="secondary-button full">Configure <ChevronRight size={15} /></button></div>; }
function Placement({ name, description, enabled }: { name: string; description: string; enabled?: boolean }) { return <div className="placement-row"><div className="placement-check"><ClipboardCheck size={16} /></div><div><b>{name}</b><small>{description}</small></div><span className={`toggle ${enabled ? 'on' : ''}`}><i /></span></div>; }

function Revenue() { const gross = revenueRows.reduce((sum, row) => sum + row.gross, 0); const expenses = revenueRows.reduce((sum, row) => sum + row.expense, 0); const net = gross - expenses; return <><PageHeading eyebrow="Business ledger" title="Revenue ledger" description="A shared, transparent record of income, expenses, and partner payouts." action={<button className="primary-button"><Plus size={17} /> Record income</button>} /><div className="revenue-summary"><div><span>Gross income</span><b>${gross.toFixed(2)}</b><small>All networks · December</small></div><div><span>Expenses</span><b className="expense">-${expenses.toFixed(2)}</b><small>Hosting and tools</small></div><div><span>Net profit</span><b>${net.toFixed(2)}</b><small>Split 50 / 50</small></div><div><span>Your share</span><b>$50.95</b><small>Partner share: $50.95</small></div></div><section className="panel ledger-panel"><div className="panel-header"><div><h2>Income and expenses</h2><p>Every change is recorded for both partners.</p></div><button className="secondary-button"><Upload size={15} /> Export CSV</button></div><div className="ledger-table"><div className="ledger-row ledger-head"><span>DATE</span><span>NETWORK / PLACEMENT</span><span>GROSS</span><span>EXPENSE</span><span>STATUS</span></div>{revenueRows.map((row) => <div className="ledger-row" key={row.date + row.network}><span>{row.date}</span><div><b>{row.network}</b><small>{row.placement}</small></div><b>${row.gross.toFixed(2)}</b><span className="table-muted">{row.expense ? `-$${row.expense.toFixed(2)}` : '—'}</span><span className={`status ${row.status === 'Pending' ? 'draft' : 'published'}`}>{row.status}</span></div>)}</div></section></>; }

function Settings() { return <><PageHeading eyebrow="Workspace" title="Site settings" description="Manage your publication identity, SEO defaults, and partner preferences." action={<button className="primary-button">Save changes</button>} /><div className="settings-grid"><section className="panel settings-panel"><div className="panel-header"><div><h2>Publication identity</h2><p>These details appear across your public site.</p></div><Globe2 size={20} className="panel-icon" /></div><label>Publication name<input value="Scene Pulse" readOnly /></label><label>Tagline<input value="The stories behind the screen." readOnly /></label><label>Default author<input value="Scene Pulse editorial team" readOnly /></label><label>About publication<textarea value="Independent Hollywood and streaming coverage for curious viewers." readOnly /></label></section><section className="panel settings-panel"><div className="panel-header"><div><h2>SEO defaults</h2><p>Set a strong foundation for every new article.</p></div><Search size={20} className="panel-icon" /></div><label>Default meta title<input value="Scene Pulse — Hollywood, streaming and culture" readOnly /></label><label>Default meta description<textarea value="Original Hollywood news, streaming guides, reviews and the stories shaping entertainment." readOnly /></label><div className="seo-status"><ShieldCheck size={17} /><div><b>Technical SEO is ready</b><span>Sitemap, canonical URLs, Open Graph and Article schema included.</span></div></div></section></div></>; }

function ArticleModal({ onClose }: { onClose: () => void }) { return <div className="modal-backdrop"><div className="article-modal"><div className="modal-head"><div><div className="eyebrow">Publishing wizard · Step 1 of 3</div><h2>Create new article</h2></div><button className="icon-button" onClick={onClose}><X size={19} /></button></div><div className="steps"><span className="step active"><i>1</i> Story details</span><span className="step"><i>2</i> SEO check</span><span className="step"><i>3</i> Publish</span></div><div className="modal-body"><label>Article title<input placeholder="Write a clear, specific headline..." /></label><div className="two-fields"><label>Category<select><option>Hollywood</option><option>Streaming</option><option>Movies</option><option>Awards</option></select></label><label>Publish date<input type="date" defaultValue="2026-12-10" /></label></div><label>Featured banner<div className="upload-box"><ImagePlus size={23} /><b>Upload a banner image</b><span>Recommended 1600 × 900 · JPG, PNG or WebP</span><button className="secondary-button"><Upload size={15} /> Choose file</button></div></label><label>Article text<textarea className="article-editor" placeholder="Start with the key facts, then add your original reporting or perspective..." /></label></div><div className="modal-footer"><button className="text-button" onClick={onClose}>Save as draft</button><button className="primary-button">Continue to SEO <ChevronRight size={15} /></button></div></div></div>; }

function PublicPreview({ onBack }: { onBack: () => void }) { return <div className="public-site"><header className="public-header"><div className="brand"><span className="brand-mark">SP</span><span>scene<span>pulse</span></span></div><nav><a>Hollywood</a><a>Streaming</a><a>Movies</a><a>Culture</a></nav><button className="preview-button" onClick={onBack}>Back to admin</button></header><div className="public-wrap"><div className="public-kicker">THE DAILY EDIT · DECEMBER 10, 2026</div><h1>Stories behind the screen.</h1><p className="public-intro">Original Hollywood news, streaming guides and thoughtful culture coverage for curious viewers.</p><div className="featured-story"><div className="feature-image"><span>SCENE<br />PULSE</span></div><div className="feature-copy"><span className="category-label">STREAMING</span><h2>The 7 new releases everyone will be talking about this week</h2><p>A considered guide to what’s worth watching next, from breakout performances to the shows already shaping the conversation.</p><button className="read-link">Read the story <ChevronRight size={16} /></button></div></div><div className="public-section-head"><h2>Latest stories</h2><span>View all <ChevronRight size={14} /></span></div><div className="public-cards">{articles.map((article) => <article key={article.title}><div className={`public-thumb ${article.color}`}><Sparkles size={20} /></div><span>{article.category} · {article.date}</span><h3>{article.title}</h3><p>Original reporting and context from the Scene Pulse editorial desk.</p></article>)}</div></div></div>; }

function AdSlot({ label = 'Advertisement' }: { label?: string }) { return <div className="public-ad-slot"><span>{label}</span><div><b>Ad space</b><small>Managed from your admin panel</small></div></div>; }

function ArticleModalLive({ onClose, onPublish }: { onClose: () => void; onPublish: (article: Article) => void }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Hollywood');
  const [details, setDetails] = useState('');
  const [banner, setBanner] = useState('');
  const [error, setError] = useState('');
  const submit = (publish: boolean) => {
    if (!title.trim() || !details.trim()) { setError('Add a title and article details before continuing.'); return; }
    onPublish({ title: title.trim(), category, details: details.trim(), banner, status: publish ? 'Published' : 'Draft', date: 'Dec 10, 2026', views: '—', color: 'coral' });
  };
  return <div className="modal-backdrop"><div className="article-modal"><div className="modal-head"><div><div className="eyebrow">Publishing wizard · Step 1 of 1</div><h2>Create new article</h2></div><button className="icon-button" onClick={onClose}><X size={19} /></button></div><div className="steps"><span className="step active"><i>1</i> Story details</span><span className="step active"><i>2</i> Banner</span><span className="step active"><i>3</i> Publish</span></div><div className="modal-body"><label>Article title<input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Write a clear, specific headline..." /></label><label>Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option>Hollywood</option><option>Streaming</option><option>Movies</option><option>Awards</option></select></label><label>Banner image<div className="upload-box"><ImagePlus size={23} /><b>{banner || 'Upload a banner image'}</b><span>Recommended 1600 × 900 · JPG, PNG or WebP</span><input className="file-input" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setBanner(event.target.files?.[0]?.name ?? '')} /></div></label><label>Article details<textarea className="article-editor" value={details} onChange={(event) => setDetails(event.target.value)} placeholder="Write the full article details here. Add original reporting, context, and useful information for readers..." /></label>{error && <div className="login-error">{error}</div>}</div><div className="modal-footer"><button className="text-button" onClick={() => submit(false)}>Save as draft</button><button className="primary-button" onClick={() => submit(true)}>Publish live now <ChevronRight size={15} /></button></div></div></div>;
}

function PublicArticlePage({ onBack }: { onBack: () => void }) {
  const { active } = useAds();
  return <div className="public-site article-page"><header className="public-header"><button className="login-brand article-brand" onClick={onBack}><span className="brand-mark">SP</span><span>scene<span>pulse</span></span></button><nav><a href="/#latest-stories">Hollywood</a><a href="/#latest-stories">Streaming</a><a href="/#latest-stories">Movies</a><a href="/#latest-stories">Culture</a></nav><button className="article-back" onClick={onBack}><ChevronRight size={14} className="back-chevron" />All stories</button></header><main className="article-wrap"><button className="article-back mobile-article-back" onClick={onBack}><ChevronRight size={14} className="back-chevron" />Back to latest stories</button><div className="article-meta"><span className="category-label">STREAMING</span><span>·</span><span>December 9, 2026</span><span>·</span><span>6 min read</span></div><h1>The 7 new releases everyone will be talking about this week</h1><p className="article-dek">A considered guide to what’s worth watching next, from breakout performances to the shows already shaping the conversation.</p><div className="article-hero"><span>SCENE<br />PULSE</span></div><LiveAd ad={active.article_top} /><div className="article-layout"><article className="article-copy"><p className="article-lead">The streaming calendar is getting crowded again, but a handful of new releases are already standing apart. From a carefully built mystery to a warm, character-driven comedy, these are the titles we’re watching first.</p><h2>What’s worth adding to your watchlist</h2><p>Good entertainment coverage should help readers decide what to watch and why it matters. This week’s strongest premieres share a common thread: they know exactly what kind of experience they want to create.</p><p>Some arrive with familiar names attached, while others are breakout discoveries. Together, they offer a useful snapshot of where television and film are heading next—more personal, more ambitious, and increasingly shaped by the way audiences watch.</p><LiveAd ad={active.article_inline} /><h2>Our quick take</h2><p>If you only have time for one new title, start with the release that matches your mood. For a tense evening, choose the mystery. For something lighter, pick the character comedy. The important thing is that there’s more to the current streaming landscape than the loudest headline.</p><p className="article-source">Editorial note: This is an original Scene Pulse preview article. Production articles will include verified sources, author details, and update timestamps.</p></article><aside className="article-sidebar"><LiveAd ad={active.article_side} /><div className="related-box"><span className="category-label">KEEP READING</span><b>More stories from Scene Pulse</b><a href="/#latest-stories">Browse latest stories <ChevronRight size={14} /></a></div></aside></div><LiveAd ad={active.article_footer} /></main></div>;
}

 function PublicPreviewWithAds({ onBack }: { onBack: () => void }) {
  const { active } = useAds();
  return <div className="public-site"><header className="public-header"><div className="brand"><span className="brand-mark">SP</span><span>scene<span>pulse</span></span></div><nav><a href="#latest-stories">Hollywood</a><a href="#latest-stories">Streaming</a><a href="#latest-stories">Movies</a><a href="#latest-stories">Culture</a></nav><button className="preview-button" onClick={onBack}>Back to admin</button></header><div className="public-wrap"><div className="public-kicker">THE DAILY EDIT · DECEMBER 10, 2026</div><h1>Stories behind the screen.</h1><p className="public-intro">Original Hollywood news, streaming guides and thoughtful culture coverage for curious viewers.</p><LiveAd ad={active.home_top} /><div className="featured-story"><div className="feature-image"><span>SCENE<br />PULSE</span></div><div className="feature-copy"><span className="category-label">STREAMING</span><h2>The 7 new releases everyone will be talking about this week</h2><p>A considered guide to what’s worth watching next, from breakout performances to the shows already shaping the conversation.</p><button className="read-link">Read the story <ChevronRight size={16} /></button></div></div><LiveAd ad={active.home_inline} /><div className="public-section-head" id="latest-stories"><h2>Latest stories</h2><a href="#latest-stories">View all <ChevronRight size={14} /></a></div><div className="public-cards"><LiveAd ad={active.home_side} />{articles.map((article) => <article key={article.title}><div className={`public-thumb ${article.color}`}><Sparkles size={20} /></div><span>{article.category} · {article.date}</span><h3>{article.title}</h3><p>Original reporting and context from the Scene Pulse editorial desk.</p></article>)}</div><LiveAd ad={active.home_footer} /></div></div>;
}

function AdsSlotManager() {
  const pages = [{ id: 'home', label: 'Homepage', description: 'Main story feed', icon: Globe2 }, { id: 'article', label: 'Article page', description: 'Individual story pages', icon: FileText }, { id: 'category', label: 'Category page', description: 'Hollywood, streaming, movies', icon: LayoutDashboard }];
  const slotSets: Record<string, { id: string; label: string; description: string }[]> = {
    home: [{ id: 'top', label: 'Slot 1 · Hero banner', description: 'Below the navigation' }, { id: 'inline', label: 'Slot 2 · Story feed', description: 'Between homepage stories' }, { id: 'footer', label: 'Slot 3 · Footer banner', description: 'Above the homepage footer' }],
    article: [{ id: 'top', label: 'Slot 1 · Article header', description: 'Below the article title' }, { id: 'intro', label: 'Slot 2 · After introduction', description: 'Inside the article body' }, { id: 'inline', label: 'Slot 3 · Mid-article', description: 'Between article sections' }, { id: 'side', label: 'Slot 4 · Reading sidebar', description: 'Desktop right column' }, { id: 'footer', label: 'Slot 5 · Before footer', description: 'Above related stories' }],
    category: [{ id: 'top', label: 'Slot 1 · Category header', description: 'Below category navigation' }, { id: 'inline', label: 'Slot 2 · Story grid', description: 'Between category cards' }, { id: 'footer', label: 'Slot 3 · Category footer', description: 'Above the category footer' }],
  };
  const [page, setPage] = useState('home'); const [slot, setSlot] = useState('top'); const [network, setNetwork] = useState('Adsterra'); const [code, setCode] = useState(''); const [active, setActive] = useState<Record<string, string>>({ home_top: 'Adsterra' });
  useEffect(() => setSlot('top'), [page]);
  const slots = slotSets[page];
  const selectedPage = pages.find((item) => item.id === page)!; const selectedSlot = slots.find((item) => item.id === slot)!; const key = `${page}_${slot}`;
  return <><PageHeading eyebrow="Monetization" title="Ad slot manager" description="Choose a page, choose a numbered slot, then activate the network you want there." /><div className="ad-steps"><div className="ad-step-head"><span className="step-number">1</span><div><b>Choose a page</b><small>Where should this ad appear?</small></div></div><div className="ad-page-grid">{pages.map(({ id, label, description, icon: Icon }) => <button key={id} className={`ad-page-card ${page === id ? 'selected' : ''}`} onClick={() => setPage(id)}><Icon size={19} /><b>{label}</b><small>{description}</small><ChevronRight size={15} /></button>)}</div></div><div className="ad-steps"><div className="ad-step-head"><span className="step-number">2</span><div><b>Choose a slot on {selectedPage.label}</b><small>Use numbered placements so the location stays clear.</small></div></div><div className="slot-grid">{slots.map((item) => <button key={item.id} className={`slot-card ${slot === item.id ? 'selected' : ''}`} onClick={() => setSlot(item.id)}><span>{item.label}</span><small>{item.description}</small>{active[`${page}_${item.id}`] && <em>{active[`${page}_${item.id}`]} active</em>}</button>)}</div></div><div className="ad-steps"><div className="ad-step-head"><span className="step-number">3</span><div><b>Connect an ad network</b><small>{selectedPage.label} → {selectedSlot.label}</small></div></div><div className="network-form"><label>Network<select value={network} onChange={(event) => setNetwork(event.target.value)}><option>Adsterra</option><option>Monetag</option><option>SmartLink</option></select></label><label>{network === 'SmartLink' ? 'SmartLink URL' : 'Ad code'}<textarea value={code} onChange={(event) => setCode(event.target.value)} placeholder={network === 'SmartLink' ? 'https://your-smartlink-url...' : '<script>Paste official network code here</script>'} /></label><div className="slot-summary"><div><span>Selected placement</span><b>{selectedPage.label} → {selectedSlot.label}</b></div><button className="primary-button" onClick={() => setActive((current) => ({ ...current, [key]: network }))}>Activate this slot <ChevronRight size={15} /></button></div></div></div><div className="active-slots panel"><div className="panel-header"><div><h2>Active placements</h2><p>Both partners can see exactly where each network is running.</p></div><ClipboardCheck size={20} className="panel-icon" /></div>{Object.entries(active).map(([placement, provider]) => <div className="active-slot-row" key={placement}><span className="active-dot" /><div><b>{pages.find((item) => item.id === placement.split('_')[0])?.label}</b><small>{slots.find((item) => item.id === placement.split('_')[1])?.label}</small></div><strong>{provider}</strong><span className="status published">Active</span></div>)}</div></>;
}

function AdsSlotManagerControls() {
  const pages = [{ id: 'home', label: 'Homepage' }, { id: 'article', label: 'Article page' }];
  const slots = [{ id: 'top', label: 'Slot 1 · Header' }, { id: 'inline', label: 'Slot 2 · In content' }, { id: 'side', label: 'Slot 3 · Sidebar' }, { id: 'footer', label: 'Slot 4 · Footer' }];
  const [page, setPage] = useState('home'); const [slot, setSlot] = useState('top'); const [network, setNetwork] = useState('Adsterra'); const [code, setCode] = useState(''); const [editing, setEditing] = useState<string | null>(null); const { active, busy, error, update } = useAds();
  const key = `${page}_${slot}`; const selectedPage = pages.find((item) => item.id === page)!; const selectedSlot = slots.find((item) => item.id === slot)!;
  const save = async () => {
    if (await update(key, { network, code: code.trim() })) setEditing(key);
  };
  const selectSlot = (nextPage: string, nextSlot: string) => {
    const placement = nextPage + '_' + nextSlot;
    const item = active[placement];
    setPage(nextPage);
    setSlot(nextSlot);
    setNetwork(item?.network ?? 'Adsterra');
    setCode(item?.code ?? '');
    setEditing(item ? placement : null);
  };

  return <><PageHeading eyebrow="Monetization" title="Ad slot manager" description="Edit any ad link or code whenever you want. Changes are recorded and the active slot updates immediately." /><section className="ad-steps"><div className="ad-step-head"><span className="step-number">1</span><div><b>Select page and slot</b><small>Choose the exact public placement you want to manage.</small></div></div><div className="ad-page-grid">{pages.map((item) => <button key={item.id} className={`ad-page-card ${page === item.id ? 'selected' : ''}`} disabled={busy} onClick={() => selectSlot(item.id, slot)}><Globe2 size={19} /><b>{item.label}</b><small>Manage placements</small><ChevronRight size={15} /></button>)}</div><div className="slot-grid compact-slots">{slots.map((item) => <button key={item.id} className={`slot-card ${slot === item.id ? 'selected' : ''}`} disabled={busy} onClick={() => selectSlot(page, item.id)}><span>{item.label}</span><small>{active[`${page}_${item.id}`] ? `${active[`${page}_${item.id}`].network} active` : 'No ad configured'}</small></button>)}</div></section><section className="ad-steps"><div className="ad-step-head"><span className="step-number">2</span><div><b>{editing ? 'Edit active placement' : 'Add ad to selected slot'}</b><small>{selectedPage.label} → {selectedSlot.label}</small></div></div><div className="network-form"><label>Network<select value={network} onChange={(event) => setNetwork(event.target.value)}><option>Adsterra</option><option>Monetag</option><option>SmartLink</option></select></label><label>{network === 'SmartLink' ? 'SmartLink URL' : 'HTTPS URL or display embed'}<textarea value={code} onChange={(event) => setCode(event.target.value)} placeholder={network === 'SmartLink' ? 'Paste SmartLink URL' : 'Paste a direct HTTPS link or display embed'} /></label></div>{error && <p role="alert">{error}</p>}<div className="slot-summary"><div><span>Selected placement</span><b>{selectedPage.label} → {selectedSlot.label}</b></div><button className="primary-button" disabled={busy} onClick={save}>{editing ? 'Save changes' : 'Activate placement'} <ChevronRight size={15} /></button></div></section><section className="active-slots panel"><div className="panel-header"><div><div className="eyebrow">Live configuration</div><h2>Active placements</h2><p>Edit or disable any active ad without losing its history.</p></div><span className="active-badge"><i /> Live</span></div>{Object.entries(active).map(([placement, item]) => <div className="active-slot-row controls-row" key={placement}><span className="active-dot" /><div><b>{pages.find((pageItem) => pageItem.id === placement.split('_')[0])?.label}</b><small>{slots.find((slotItem) => slotItem.id === placement.split('_')[1])?.label}</small></div><strong>{item.network}</strong><span className="status published">Active</span><button className="edit-slot-button" disabled={busy} onClick={() => selectSlot(...placement.split("_") as [string,string])}>Edit</button><button className="disable-slot-button" disabled={busy} onClick={async () => { if (await update(placement) && key === placement) { setCode(""); setEditing(null); } }}>Disable</button></div>)}</section></>;
}

function AdsSlotManagerScheduled() {
  const [duration, setDuration] = useState('1 day');
  const [startDate, setStartDate] = useState('2026-12-10');
  const [endDate, setEndDate] = useState('2026-12-11');
  const [saved, setSaved] = useState(false);
  return <><AdsSlotManager /><section className="schedule-panel panel"><div className="panel-header"><div><div className="eyebrow">Rotation calendar</div><h2>Schedule a different ad for this slot</h2><p>Keep the slot location fixed while changing the network or campaign over time.</p></div><ClipboardCheck size={20} className="panel-icon" /></div><div className="schedule-form"><label>Rotation length<select value={duration} onChange={(event) => setDuration(event.target.value)}><option>1 day</option><option>3 days</option><option>7 days</option><option>Custom dates</option></select></label><label>Start date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label>End date<input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label><button className="primary-button" onClick={() => setSaved(true)}>Save schedule <ChevronRight size={15} /></button></div>{saved && <div className="schedule-confirm"><ShieldCheck size={16} /><span>Schedule saved: this slot will use its selected network from {startDate} to {endDate} ({duration}).</span></div>}<div className="schedule-example"><b>Example rotation</b><span>Dec 10 · Adsterra banner</span><span>Dec 11 · Monetag native</span><span>Dec 12 · SmartLink CTA</span></div></section></>;
}

export default App;
