export interface Mindcache {
	id: string;
	brief: string;
	updatedAt: string;
	sourceUrls: string[];
}

export interface GetResponse {
	mindcache: Mindcache;
	mainContent: string;
}

export interface SearchResult {
	mindcache: Mindcache;
	matchedIn: string[];
	// Text window around the first content match; matches are wrapped in
	// \x01/\x02 marker characters for highlighting.
	snippet: string;
	score: number;
}

export interface SearchResponse {
	results: SearchResult[];
}

const STORAGE_KEY = 'mindcache_fyi_server_url';
const DEFAULT_URL = 'http://localhost:9000';

// Desktop mode: when built for the desktop app (VITE_DESKTOP_MODE=true), the
// dashboard is served by the server itself, so the page origin is the server
// URL. This also works behind a tunnel with a random hostname. In desktop
// mode, the server settings UI is hidden.
export const DESKTOP_MODE = import.meta.env.VITE_DESKTOP_MODE === 'true';

// Allow the server URL to be seeded via a query parameter (only in
// non-desktop mode), e.g. http://localhost:8000/?server=http://127.0.0.1:9000
(function initServerParam(): void {
	if (DESKTOP_MODE) return;
	const params = new URLSearchParams(window.location.search);
	const fromParam = params.get('server');
	if (!fromParam) return;
	localStorage.setItem(STORAGE_KEY, fromParam.replace(/\/+$/, ''));
	params.delete('server');
	const qs = params.toString();
	window.history.replaceState(null, '', window.location.pathname + (qs ? `?${qs}` : ''));
})();

export function getServerUrl(): string {
	if (DESKTOP_MODE) {
		// In desktop mode, the server serves this SPA, so origin is the server.
		const origin = window.location.origin.replace(/\/+$/, '');
		return origin || DEFAULT_URL;
	}
	return localStorage.getItem(STORAGE_KEY) || DEFAULT_URL;
}

export function setServerUrl(url: string): void {
	localStorage.setItem(STORAGE_KEY, url);
}

export async function fetchMindcaches(): Promise<Mindcache[]> {
	const res = await fetch(`${getServerUrl()}/v1/api/list`);
	if (!res.ok) throw new Error(`List failed: ${res.status}`);
	const data = await res.json();
	return data.mindcaches as Mindcache[];
}

export async function fetchMindcacheContent(id: string): Promise<GetResponse> {
	const res = await fetch(`${getServerUrl()}/v1/api/get/${id}`);
	if (!res.ok) throw new Error(`Get failed: ${res.status}`);
	return res.json();
}

export async function searchMindcaches(query: string, signal?: AbortSignal): Promise<SearchResult[]> {
	const res = await fetch(
		`${getServerUrl()}/v1/api/search?q=${encodeURIComponent(query)}&limit=50`,
		{ signal },
	);
	if (!res.ok) throw new Error(`Search failed: ${res.status}`);
	const data = (await res.json()) as SearchResponse;
	return data.results ?? [];
}

export async function deleteMindcache(id: string): Promise<void> {
	const res = await fetch(`${getServerUrl()}/v1/api/delete/${id}`, {
		method: 'DELETE',
	});
	if (!res.ok) throw new Error(`Delete failed: ${res.status}`);
}

export async function testConnection(url: string): Promise<boolean> {
	try {
		const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(5000) });
		return res.ok;
	} catch {
		return false;
	}
}
