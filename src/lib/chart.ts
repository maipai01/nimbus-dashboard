import {
	BarController,
	BarElement,
	CategoryScale,
	Chart,
	Filler,
	Legend,
	LinearScale,
	LineController,
	LineElement,
	PointElement,
	Tooltip
} from 'chart.js';

Chart.register(
	LineController,
	LineElement,
	PointElement,
	BarController,
	BarElement,
	LinearScale,
	CategoryScale,
	Filler,
	Tooltip,
	Legend
);

export { Chart };

export function css(name: string): string {
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#888';
}

export const SERIES_COLORS = ['#2f6fde', '#e07b39', '#1f9d55', '#9b51e0', '#d64545', '#c98a00'];

export function timeTick(rangeSec: number) {
	return (value: string | number) => {
		const d = new Date(Number(value) * 1000);
		return rangeSec > 2 * 86400
			? d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }) +
					' ' +
					d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
			: d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
	};
}

export const RANGE_SEC: Record<string, number> = {
	'15m': 900,
	'1h': 3600,
	'6h': 21600,
	'24h': 86400,
	'7d': 604800
};
