import { useState, useEffect, useCallback, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { Components } from 'react-markdown';
import {
	fetchMindcaches,
	fetchMindcacheContent,
	deleteMindcache,
	searchMindcaches,
	getServerUrl,
	setServerUrl,
	testConnection,
	DESKTOP_MODE,
} from './client';
import type { Mindcache, GetResponse, SearchResult } from './client';

// Highlighted renders a search snippet, turning the \x01/\x02 marker pair
// emitted by the server into highlighted spans.
function Highlighted({ text }: { text: string }) {
	const parts = text.split(/[\x01\x02]/);
	return (
		<>
			{parts.map((part, i) =>
				i % 2 === 1 ? (
					<mark key={i} className="rounded-sm bg-yellow-100 px-0.5 text-zinc-900">
						{part}
					</mark>
				) : (
					<span key={i}>{part}</span>
				),
			)}
		</>
	);
}


const MARKDOWN_COMPONENTS: Components = {
	h1: ({ children }) => (
		<h1 className="text-2xl font-bold text-zinc-900 mt-8 mb-4 pb-2 border-b border-zinc-200">{children}</h1>
	),
	h2: ({ children }) => (
		<h2 className="text-xl font-semibold text-zinc-900 mt-7 mb-3 pb-1 border-b border-zinc-100">{children}</h2>
	),
	h3: ({ children }) => (
		<h3 className="text-lg font-semibold text-zinc-800 mt-6 mb-2">{children}</h3>
	),
	h4: ({ children }) => (
		<h4 className="text-base font-medium text-zinc-800 mt-5 mb-2">{children}</h4>
	),
	p: ({ children }) => (
		<p className="my-3 leading-relaxed text-zinc-700">{children}</p>
	),
	ul: ({ children }) => (
		<ul className="my-3 ml-6 list-disc space-y-1 text-zinc-700">{children}</ul>
	),
	ol: ({ children }) => (
		<ol className="my-3 ml-6 list-decimal space-y-1 text-zinc-700">{children}</ol>
	),
	li: ({ children }) => (
		<li className="leading-relaxed">{children}</li>
	),
	strong: ({ children }) => (
		<strong className="font-semibold text-zinc-900">{children}</strong>
	),
	em: ({ children }) => (
		<em className="italic text-zinc-800">{children}</em>
	),
	blockquote: ({ children }) => (
		<blockquote className="my-4 border-l-4 border-zinc-300 bg-zinc-50 py-2 pl-4 pr-2 text-zinc-600 italic">{children}</blockquote>
	),
	code: ({ children, className }) => {
		const isInline = !className;
		if (isInline) {
			return <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-sm font-mono text-pink-600">{children}</code>;
		}
		return <code className="block rounded-lg bg-zinc-950 p-4 text-sm font-mono text-zinc-100 overflow-x-auto">{children}</code>;
	},
	pre: ({ children }) => (
		<pre className="my-4 rounded-lg bg-zinc-950 p-4 overflow-x-auto">{children}</pre>
	),
	a: ({ children, href }) => (
		<a className="text-blue-600 underline hover:text-blue-800" href={href} target="_blank" rel="noreferrer">{children}</a>
	),
	hr: () => <hr className="my-6 border-zinc-200" />,
	table: ({ children }) => (
		<div className="my-4 overflow-x-auto">
			<table className="min-w-full border-collapse text-sm text-zinc-700">{children}</table>
		</div>
	),
	thead: ({ children }) => (
		<thead className="bg-zinc-50">{children}</thead>
	),
	tbody: ({ children }) => (
		<tbody className="divide-y divide-zinc-200">{children}</tbody>
	),
	th: ({ children }) => (
		<th className="border border-zinc-200 px-3 py-2 text-left font-semibold text-zinc-800">{children}</th>
	),
	td: ({ children }) => (
		<td className="border border-zinc-200 px-3 py-2">{children}</td>
	),
	img: ({ src, alt }) => (
		<img className="my-4 max-w-full rounded border border-zinc-200" src={src} alt={alt || ''} />
	),
};
export function App() {
	const [mindcaches, setMindcaches] = useState<Mindcache[]>([]);
	const [selected, setSelected] = useState<string | null>(null);
	const [content, setContent] = useState<GetResponse | null>(null);
	const [loadingList, setLoadingList] = useState(true);
	const [loadingContent, setLoadingContent] = useState(false);
	const [error, setError] = useState('');
	const [serverUrl, setUrl] = useState(getServerUrl);
	const [showSettings, setShowSettings] = useState(false);
	const [newUrl, setNewUrl] = useState(serverUrl);
	const [testing, setTesting] = useState(false);
	const [showMeta, setShowMeta] = useState(false);
	const [sidebarWidth, setSidebarWidth] = useState(288);
	const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
	const sidebarRef = useRef<HTMLDivElement>(null);
	const draggingRef = useRef(false);
	const [searchQuery, setSearchQuery] = useState('');
	const [contentMatches, setContentMatches] = useState<SearchResult[]>([]);
	const [searching, setSearching] = useState(false);
	const filteredMindcaches = mindcaches.filter((m) =>
		m.brief.toLowerCase().includes(searchQuery.toLowerCase()),
	);

	// Debounced server-side full-text search. Brief matches are already shown
	// instantly via client-side filtering; this adds content-only hits.
	// Previous matches stay visible until the new response arrives.
	useEffect(() => {
		const q = searchQuery.trim();
		if (!q) {
			setContentMatches([]);
			setSearching(false);
			return;
		}
		const controller = new AbortController();
		const timer = setTimeout(() => {
			setSearching(true);
			searchMindcaches(q, controller.signal)
				.then((results) => {
					if (!controller.signal.aborted) setContentMatches(results);
				})
				.catch(() => {
					if (!controller.signal.aborted) setContentMatches([]);
				})
				.finally(() => {
					setSearching(false);
				});
		}, 250);
		return () => {
			controller.abort();
			clearTimeout(timer);
		};
	}, [searchQuery]);

	const loadList = useCallback(async () => {
		setLoadingList(true);
		setError('');
		try {
			const list = await fetchMindcaches();
			setMindcaches(list);
		} catch (e) {
			setError(`Cannot connect to server at ${serverUrl}. Check Settings.`);
		} finally {
			setLoadingList(false);
		}
	}, [serverUrl]);

	const loadContent = useCallback(async (id: string) => {
		setLoadingContent(true);
		setSelected(id);
		try {
			const data = await fetchMindcacheContent(id);
			setContent(data);
		} catch (e) {
			setError('Failed to load content.');
		} finally {
			setLoadingContent(false);
		}
	}, []);

	// Handle sidebar resize dragging
	useEffect(() => {
		const handleMouseMove = (e: MouseEvent) => {
			if (!draggingRef.current) return;
			setSidebarWidth(Math.max(200, Math.min(500, e.clientX)));
		};
		const handleMouseUp = () => {
			draggingRef.current = false;
			document.body.style.cursor = '';
			document.body.style.userSelect = '';
		};
		document.addEventListener('mousemove', handleMouseMove);
		document.addEventListener('mouseup', handleMouseUp);
		return () => {
			document.removeEventListener('mousemove', handleMouseMove);
			document.removeEventListener('mouseup', handleMouseUp);
		};
	}, []);

	// Close mobile sidebar on select
	useEffect(() => {
		if (selected) setMobileSidebarOpen(false);
	}, [selected]);

	useEffect(() => {
		void loadList();
	}, [loadList]);

	async function handleDelete(id: string) {
		try {
			await deleteMindcache(id);
			setMindcaches((prev) => prev.filter((m) => m.id !== id));
			setContentMatches((prev) => prev.filter((r) => r.mindcache.id !== id));
			if (selected === id) {
				setSelected(null);
				setContent(null);
			}
		} catch {
			setError('Delete failed.');
		}
	}

	async function handleSaveUrl() {
		setTesting(true);
		const url = newUrl.trim().replace(/\/+$/, '');
		const ok = await testConnection(url);
		setTesting(false);
		if (!ok) {
			setError('Cannot connect to server at ' + url);
			return;
		}
		setServerUrl(url);
		const changed = url !== serverUrl;
		setUrl(url);
		setShowSettings(false);
		setError('');
		if (changed) {
			// URL changed — clear stale data (useEffect on loadList will refetch)
			setMindcaches([]);
			setSelected(null);
			setContent(null);
		} else {
			// Same URL — just refresh without clearing
			void loadList();
		}
	}

	// ─── Settings popover ───
	if (showSettings) {
		return (
			<main className="flex min-h-screen items-center justify-center bg-zinc-100 p-6">
				<div className="w-full max-w-sm rounded border border-zinc-200 bg-white p-6">
					<h2 className="text-lg font-semibold">Server Settings</h2>
					<label className="mt-4 block text-sm text-zinc-600">
						Agent Server URL
						<input
							className="mt-1 w-full rounded border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
							placeholder="http://localhost:9000"
							value={newUrl}
							onChange={(e) => setNewUrl(e.target.value)}
						/>
					</label>
					{error && <p className="mt-2 text-xs text-red-600">{error}</p>}
					<div className="mt-4 flex gap-2">
						<button
							className="flex-1 rounded border border-zinc-300 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
							onClick={() => { setShowSettings(false); setError(''); }}
						>
							Cancel
						</button>
						<button
							className="flex-1 rounded bg-zinc-950 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
							disabled={!newUrl || testing}
							onClick={handleSaveUrl}
						>
							{testing ? 'Testing...' : 'Save'}
						</button>
					</div>
				</div>
			</main>
		);
	}

	return (
		<main className="flex h-screen bg-zinc-100 text-zinc-950 relative overflow-hidden">
			{/* Sidebar */}
			<aside
				ref={sidebarRef}
				className={`fixed inset-y-0 left-0 z-20 flex flex-col border-r border-zinc-200 bg-white transition-transform duration-200 md:static md:translate-x-0 md:transition-none ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
				style={{ width: sidebarWidth + 'px' }}
			>
				<div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
					<h1 className="text-sm font-semibold">Mindcache FYI</h1>
					{!DESKTOP_MODE && (
						<button
							className="rounded p-1 text-xs text-zinc-400 hover:text-zinc-700"
							onClick={() => { setNewUrl(serverUrl); setError(''); setShowSettings(true); }}
							title="Settings"
						>
							⚙
						</button>
					)}
				</div>

					{/* Search */}
					<div className="border-b border-zinc-200 flex items-center gap-0 pl-3 pr-2 py-1.5">
						<input
							className="flex-1 rounded px-1 py-1 text-xs outline-none placeholder:text-zinc-400"
							placeholder="Search mindcaches..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
						/>
						{searching && (
							<div className="mr-1 h-3 w-3 shrink-0 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950" />
						)}
						{searchQuery && (
							<button
								className="shrink-0 rounded px-2 text-xs text-zinc-400 hover:text-zinc-700"
								onClick={() => setSearchQuery('')}
								title="Clear"
							>
								✕
							</button>
						)}
					</div>

				{/* List */}
				<div className="flex-1 overflow-y-auto">
					{loadingList && (
						<div className="flex items-center justify-center py-10">
							<div className="h-5 w-5 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950" />
						</div>
					)}

					{error && !loadingList && (
						<div className="px-4 py-6 text-center">
							<p className="text-xs text-red-600">{error}</p>
							<button
								className="mt-2 text-xs text-zinc-500 underline"
								onClick={() => loadList()}
							>
								Retry
							</button>
						</div>
					)}

					{!loadingList && !error && mindcaches.length === 0 && (
						<p className="px-4 py-6 text-xs text-zinc-400 text-center">
							No mindcaches yet.
						</p>
					)}

					{!loadingList && !error && mindcaches.length > 0 && searchQuery &&
						filteredMindcaches.length === 0 && contentMatches.length === 0 && (
						<p className="px-4 py-6 text-xs text-zinc-400 text-center">
							{searching ? 'Searching…' : 'No results.'}
						</p>
					)}

					{!loadingList &&
						[
							...filteredMindcaches.map((mc) => ({ mc, snippet: '' })),
							...contentMatches
								.filter((r) => !filteredMindcaches.some((m) => m.id === r.mindcache.id))
								.map((r) => ({ mc: r.mindcache, snippet: r.snippet })),
						].map(({ mc, snippet }) => (
							<div
								key={mc.id}
								className={`group cursor-pointer border-b border-zinc-100 px-4 py-3 hover:bg-zinc-50 ${
									selected === mc.id ? 'bg-zinc-100' : ''
								}`}
								onClick={() => loadContent(mc.id)}
								title={mc.brief}
							>
								<div className="flex items-start justify-between">
									<p className="text-sm font-medium truncate">{mc.brief}</p>
									<button
										className="ml-2 shrink-0 text-xs text-zinc-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
										title="Delete"
										onClick={(e) => {
											e.stopPropagation();
											void handleDelete(mc.id);
										}}
									>
										✕
									</button>
								</div>
								<p className="mt-1 text-[10px] text-zinc-400">
									{new Date(mc.updatedAt).toLocaleDateString()} · {mc.sourceUrls.length} source(s)
								</p>
								{snippet && (
									<p className="mt-1.5 line-clamp-2 text-[11px] leading-4 text-zinc-500">
										<Highlighted text={snippet} />
									</p>
								)}
							</div>
						))}
				</div>
			</aside>
			{/* Resize handle */}
			<div
				className="hidden md:block w-1 cursor-col-resize shrink-0 bg-transparent hover:bg-blue-400 active:bg-blue-500 transition-colors"
				onMouseDown={() => { draggingRef.current = true; document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; }}
			/>
			{/* Mobile overlay */}
			{mobileSidebarOpen && (
				<div className="fixed inset-0 z-10 bg-black/30 md:hidden" onClick={() => setMobileSidebarOpen(false)} />
			)}

			{/* Content panel */}
			<section className="flex-1 overflow-y-auto p-4 md:p-10">
				{/* Mobile header */}
				<div className="flex items-center gap-2 mb-4 md:hidden">
					<button
						className="rounded p-1.5 text-zinc-500 hover:bg-zinc-200"
						onClick={() => setMobileSidebarOpen(true)}
					>
						<svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
					</button>
					<h1 className="text-sm font-semibold text-zinc-700">Mindcache FYI</h1>
				</div>
				{!selected && !loadingContent && (
					<div className="flex h-full items-center justify-center text-sm text-zinc-400">
						Select a mindcache from the sidebar.
					</div>
				)}

				{loadingContent && (
					<div className="flex h-full items-center justify-center">
						<div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-950" />
					</div>
				)}

				{!loadingContent && content && (
					<article className="mx-auto max-w-3xl">
						<button
							className="mb-4 flex w-full items-center gap-2 rounded border border-zinc-200 bg-white px-4 py-2 text-left text-xs text-zinc-500 hover:bg-zinc-50"
							onClick={() => setShowMeta((v) => !v)}
						>
							<span className="font-mono">{showMeta ? '▼' : '▶'}</span>
							Metadata
						</button>
						{showMeta && (
							<div className="mb-6 rounded border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-700">
								<p className="font-medium">{content.mindcache.brief}</p>
								<p className="mt-2 text-xs text-zinc-500">Updated {new Date(content.mindcache.updatedAt).toLocaleString()}</p>
								{content.mindcache.sourceUrls.length > 0 && (
									<div className="mt-2 space-y-0.5 border-t border-zinc-200 pt-2">
										<p className="text-xs font-medium text-zinc-500">Source Chats</p>
										{content.mindcache.sourceUrls.map((url) => (
											<a key={url} href={url} target="_blank" rel="noreferrer" className="block truncate text-xs text-blue-500 hover:underline">{url}</a>
										))}
									</div>
								)}
							</div>
						)}

						{/* Render markdown */}
						<div className="max-w-none text-sm">
							<ReactMarkdown
								remarkPlugins={[remarkGfm]}
								components={MARKDOWN_COMPONENTS}
							>
								{content.mainContent}
							</ReactMarkdown>
						</div>
					</article>
				)}
			</section>
		</main>
	);
}
