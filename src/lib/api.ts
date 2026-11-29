// Backend base URL.
//  - served by the backend (port 8000 / public tunnel): same origin
//  - `npm run dev` on port 5173: same host, port 8000
export const API_BASE: string = (
	import.meta.env.VITE_API_URL ||
	(location.port === '5173' ? `${location.protocol}//${location.hostname}:8000` : location.origin)
).replace(/\/+$/, '');

// Password for control buttons (backend DASHBOARD_KEY). Asked once, remembered in this browser.
const KEY_STORE = 'nimbus_dashboard_key';
function getKey(): string {
	try {
		return localStorage.getItem(KEY_STORE) ?? '';
	} catch {
		return '';
	}
}
function setKey(k: string) {
	try {
		localStorage.setItem(KEY_STORE, k);
	} catch {
		/* private mode */
	}
}

async function req<T>(path: string, init?: RequestInit, retry = true): Promise<T> {
	const write = init?.method && init.method !== 'GET';
	const r = await fetch(`${API_BASE}${path}`, {
		...init,
		headers: {
			'Content-Type': 'application/json',
			...(write ? { 'X-Dashboard-Key': getKey() } : {}),
			...(init?.headers ?? {})
		}
	});
	if (r.status === 401 && write && retry) {
		const k = prompt('ใส่รหัสผ่านสำหรับควบคุม Nimbus');
		if (k) {
			setKey(k.trim());
			return req<T>(path, init, false);
		}
	}
	if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
	return r.json() as Promise<T>;
}

export type Gateway = {
	gateway_id: string;
	name: string;
	mode: 'auto' | 'manual';
	cover_state: string;
	closed_by_system: boolean;
	online: boolean;
	ip?: string;
	last_seen?: number;
	laundry_started_at?: number | null;
	dry_score: number;
};

export type MetricValue = { value: number; time: number; source: string };

export type Decision = {
	time: number;
	risk_score: number;
	rule_risk: number;
	ai_risk: number | null;
	components: Record<string, number>;
	action: string;
	source: string;
	reason: string;
};

export type AiAdvice = {
	rain_risk: number;
	eta_minutes: number | null;
	action: string;
	laundry_visible: boolean;
	reason_th: string;
	line_message_th: string;
	model: string;
	latency_ms?: number;
};

export type Inference = {
	time: number;
	image_id: number;
	weather_label: string;
	rain_probability: number;
	cloud_cover_pct: number;
	dark_cloud_pct: number;
	sky_brightness: number;
	laundry_count: number | null;
	latency_ms: Record<string, number>;
	ai: AiAdvice | null;
};

export type Overview = {
	gateway: Gateway;
	metrics: Record<string, MetricValue>;
	decision: Decision | null;
	led_level: string | null;
	inference: Inference | null;
	image: { id: number; url: string; annotated_url: string | null; time: number } | null;
	laundry: {
		started_at: number;
		dry_score: number;
		k: number;
		progress: number;
		vpd_kpa: number | null;
		eta_minutes: number | null;
		dry: boolean;
	} | null;
	thresholds: { warn: number; close: number; reopen: number };
	ai_usage?: { calls: number; tokens: number; limit: number };
};

export type Point = { t: number; avg: number; min: number; max: number };
export type History = { bucket: string; start: number; end: number; series: Record<string, Point[]> };
export type RiskHistory = {
	bucket: string;
	risk: { t: number; risk: number; risk_max: number; rule_risk: number; ai_risk: number | null }[];
	rain: { t: number; rain: number }[];
	actions: { time: number; action: string; risk_score: number; reason: string }[];
};
export type TimelineItem = { time: number; kind: 'decision' | 'event'; type: string; detail: any };

export const api = {
	gateways: () => req<Gateway[]>('/api/gateways'),
	overview: (gw: string) => req<Overview>(`/api/gateways/${gw}/overview`),
	history: (gw: string, metrics: string[], range: string) =>
		req<History>(`/api/gateways/${gw}/history?metrics=${metrics.join(',')}&range=${range}`),
	riskHistory: (gw: string, range: string) =>
		req<RiskHistory>(`/api/gateways/${gw}/risk-history?range=${range}`),
	timeline: (gw: string, limit = 40) => req<TimelineItem[]>(`/api/gateways/${gw}/timeline?limit=${limit}`),
	setMode: (gw: string, mode: 'auto' | 'manual') =>
		req(`/api/gateways/${gw}/mode`, { method: 'POST', body: JSON.stringify({ mode }) }),
	cover: (gw: string, action: 'open' | 'close') =>
		req(`/api/gateways/${gw}/cover`, { method: 'POST', body: JSON.stringify({ action }) }),
	capture: (gw: string) => req(`/api/gateways/${gw}/capture`, { method: 'POST' }),
	laundry: (gw: string, op: 'start' | 'stop') => req(`/api/gateways/${gw}/laundry/${op}`, { method: 'POST' })
};

export const imgUrl = (path: string) => `${API_BASE}${path}`;
