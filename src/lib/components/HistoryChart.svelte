<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { api, type History } from '$lib/api';
	import { Chart, RANGE_SEC, SERIES_COLORS, css, timeTick } from '$lib/chart';
	import { METRICS, fmt } from '$lib/format';

	let { gw, range }: { gw: string; range: string } = $props();

	const CHOICES = ['temperature', 'humidity', 'pressure', 'lux', 'cover_angle_deg', 'gust_index', 'rain'];
	let selected = $state<string>('temperature');
	let data = $state<History | null>(null);
	let error = $state('');
	let canvas: HTMLCanvasElement;
	let chart: Chart | null = null;
	let timer: ReturnType<typeof setInterval>;

	async function load() {
		try {
			data = await api.history(gw, [selected], range);
			error = '';
			draw();
		} catch (e) {
			error = String(e);
		}
	}

	function draw() {
		if (!canvas || !data) return;
		const pts = data.series[selected] ?? [];
		const meta = METRICS[selected] ?? { label: selected, unit: '', digits: 1 };
		const color = SERIES_COLORS[CHOICES.indexOf(selected) % SERIES_COLORS.length];
		const grid = css('--line');
		const ink = css('--muted');
		const datasets: any[] = [
			{
				label: `${meta.label} (เฉลี่ย)`,
				data: pts.map((p) => ({ x: p.t, y: p.avg })),
				borderColor: color,
				backgroundColor: color,
				borderWidth: 2,
				pointRadius: 0,
				tension: 0.25
			}
		];
		if (selected !== 'rain') {
			datasets.push(
				{
					label: 'สูงสุด',
					data: pts.map((p) => ({ x: p.t, y: p.max })),
					borderColor: 'transparent',
					backgroundColor: color + '22',
					pointRadius: 0,
					fill: '+1'
				},
				{
					label: 'ต่ำสุด',
					data: pts.map((p) => ({ x: p.t, y: p.min })),
					borderColor: 'transparent',
					pointRadius: 0,
					fill: false
				}
			);
		}
		chart?.destroy();
		chart = new Chart(canvas, {
			type: 'line',
			data: { datasets },
			options: {
				animation: false,
				maintainAspectRatio: false,
				interaction: { mode: 'index', intersect: false },
				plugins: {
					legend: { display: false },
					tooltip: {
						filter: (item) => item.datasetIndex === 0,
						callbacks: {
							title: (items) => timeTick(0)(items[0].parsed.x ?? 0),
							label: (item) => `${meta.label}: ${fmt(item.parsed.y, meta.digits)} ${meta.unit}`
						}
					}
				},
				scales: {
					x: {
						type: 'linear',
						min: data.start,
						max: data.end,
						grid: { color: grid },
						ticks: { color: ink, maxTicksLimit: 6, callback: timeTick(RANGE_SEC[range] ?? 21600) }
					},
					y: {
						grid: { color: grid },
						ticks: { color: ink },
						title: { display: !!meta.unit, text: meta.unit, color: ink }
					}
				}
			}
		});
	}

	$effect(() => {
		void range;
		void selected;
		load();
	});

	onMount(() => {
		timer = setInterval(load, 15000);
	});
	onDestroy(() => {
		clearInterval(timer);
		chart?.destroy();
	});
	const pts = $derived(data?.series[selected]?.length ?? 0);
</script>

<div class="card">
	<div class="card-head">
		<h2>ข้อมูลย้อนหลัง (TimescaleDB)</h2>
		<span class="small muted">ช่วงละ {data?.bucket ?? '–'} · {pts} จุด</span>
	</div>
	<div class="chips" role="group" aria-label="เลือกค่าที่จะดู">
		{#each CHOICES as c}
			<button class:on={selected === c} onclick={() => (selected = c)}>{METRICS[c]?.label ?? c}</button>
		{/each}
	</div>
	<div class="box">
		<canvas bind:this={canvas}></canvas>
		{#if data && pts === 0}<div class="empty muted">ยังไม่มีข้อมูลในช่วงนี้</div>{/if}
	</div>
	{#if error}<p class="small" style="color:var(--bad)">{error}</p>{/if}
</div>

<style>
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 10px;
	}
	.chips button {
		padding: 3px 10px;
		border-radius: 999px;
		font-size: 0.82rem;
	}
	.chips button.on {
		background: var(--accent-soft);
		border-color: var(--accent);
		color: var(--accent);
		font-weight: 600;
	}
	.box {
		position: relative;
		height: 260px;
	}
	.empty {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
	}
</style>
