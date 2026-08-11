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

const STORAGE_KEY = 'mindcache_fyi_server_url';
const DEFAULT_URL = 'http://localhost:9000';

export function getServerUrl(): string {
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
