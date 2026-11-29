<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { api, type RiskHistory } from '$lib/api';
	import { Chart, RANGE_SEC, css, timeTick } from '$lib/chart';
	import { EVENTS, fmt } from '$lib/format';

	let { gw, range, thresholds }: { gw: string; range: string; thresholds: { warn: number; close: number } } =
		$props();
	let data = $state<RiskHistory | null>(null);
	let canvas: HTMLCanvasElement;
	let chart: Chart | null = null;
	let timer: ReturnType<typeof setInterval>;

	async function load() {
		try {
			data = await api.riskHistory(gw, range);
			draw();
		} catch {
			/* keep last chart */
		}
	}

	function draw() {
		if (!canvas || !data) return;
		const grid = css('--line');
		const ink = css('--muted');
		const now = Date.now() / 1000;
		const span = RANGE_SEC[range] ?? 21600;
		chart?.destroy();
		chart = new Chart(canvas, {
			type: 'line',
			data: {
				datasets: [
					{
						label: 'Risk score',
						data: data.risk.map((r) => ({ x: r.t, y: r.risk })),
						borderColor: css('--bad'),
						backgroundColor: css('--bad'),
						borderWidth: 2,
						pointRadius: 0,
						tension: 0.2,
						yAxisID: 'y'
					},
					{
						label: 'AI risk',
						data: data.risk.filter((r) => r.ai_risk != null).map((r) => ({ x: r.t, y: r.ai_risk })),
						borderColor: css('--accent'),
						backgroundColor: css('--accent'),
						borderDash: [4, 4],
						borderWidth: 1.5,
						pointRadius: 0,
						yAxisID: 'y'
					},
					{
						label: 'ฝนตกจริง (MH-RD)',
						data: data.rain.map((r) => ({ x: r.t, y: r.rain ? 100 : 0 })),
						borderColor: 'transparent',
						backgroundColor: css('--rain') + '33',
						fill: 'origin',
						stepped: true,
						pointRadius: 0,
						yAxisID: 'y'
					},
					{
						label: `เกณฑ์ปิด (${thresholds.close})`,
						data: [
							{ x: now - span, y: thresholds.close },
							{ x: now, y: thresholds.close }
						],
						borderColor: ink,
						borderDash: [2, 3],
						borderWidth: 1,
						pointRadius: 0,
						yAxisID: 'y'
					}
				]
			},
			options: {
				animation: false,
				maintainAspectRatio: false,
				interaction: { mode: 'nearest', intersect: false, axis: 'x' },
				plugins: {
					legend: { labels: { color: ink, boxWidth: 12 } },
					tooltip: {
						callbacks: {
							title: (items) => timeTick(0)(items[0].parsed.x ?? 0),
							label: (item) => `${item.dataset.label}: ${fmt(item.parsed.y, 0)}`
						}
					}
				},
				scales: {
					x: {
						type: 'linear',
						min: now - span,
						max: now,
						grid: { color: grid },
						ticks: { color: ink, maxTicksLimit: 6, callback: timeTick(span) }
					},
					y: { min: 0, max: 100, grid: { color: grid }, ticks: { color: ink } }
				}
			}
		});
	}

	$effect(() => {
		void range;
		load();
	});
	onMount(() => (timer = setInterval(load, 15000)));
	onDestroy(() => {
		clearInterval(timer);
		chart?.destroy();
	});
</script>

<div class="card">
	<div class="card-head">
		<h2>Risk vs ฝนจริง</h2>
		<span class="small muted">พื้นฟ้า = ช่วงที่เซนเซอร์ฝนเปียก</span>
	</div>
	<div class="box"><canvas bind:this={canvas}></canvas></div>
	{#if data?.actions.length}
		<p class="small muted">
			การสั่งงานในช่วงนี้: {data.actions.map((a) => EVENTS[a.action] ?? a.action).join(', ')}
		</p>
	{/if}
</div>

<style>
	.box {
		position: relative;
		height: 240px;
	}
	p {
		margin: 8px 0 0;
	}
</style>
