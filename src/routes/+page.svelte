<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { API_BASE, api, type Gateway, type Overview, type TimelineItem } from '$lib/api';
	import { METRICS, ago, fmt } from '$lib/format';
	import CoverPanel from '$lib/components/CoverPanel.svelte';
	import HistoryChart from '$lib/components/HistoryChart.svelte';
	import LaundryPanel from '$lib/components/LaundryPanel.svelte';
	import RiskChart from '$lib/components/RiskChart.svelte';
	import RiskGauge from '$lib/components/RiskGauge.svelte';
	import SkyWatch from '$lib/components/SkyWatch.svelte';
	import Timeline from '$lib/components/Timeline.svelte';

	const LIVE = ['temperature', 'humidity', 'pressure', 'lux', 'dht22_temperature', 'dht22_humidity'];
	const RANGES = ['15m', '1h', '6h', '24h', '7d'];

	let gateways = $state<Gateway[]>([]);
	let gw = $state('');
	let ov = $state<Overview | null>(null);
	let timeline = $state<TimelineItem[]>([]);
	let range = $state('1h');
	let error = $state('');
	let updated = $state(0);
	let timer: ReturnType<typeof setInterval>;

	async function refresh() {
		try {
			if (!gw) {
				gateways = await api.gateways();
				gw = gateways.find((g) => g.online)?.gateway_id ?? gateways[0]?.gateway_id ?? '';
				if (!gw) {
					error = 'ยังไม่มี Gateway ส่งข้อมูลเข้ามา';
					return;
				}
			}
			const [o, t] = await Promise.all([api.overview(gw), api.timeline(gw)]);
			ov = o;
			timeline = t;
			updated = Date.now() / 1000;
			error = '';
		} catch (e) {
			error = `เชื่อมต่อ backend (${API_BASE}) ไม่ได้: ${e}`;
		}
	}

	onMount(() => {
		refresh();
		timer = setInterval(refresh, 3000);
	});
	onDestroy(() => clearInterval(timer));

	const nodeSeen = $derived(
		ov ? Math.max(0, ...LIVE.map((k) => ov!.metrics[k]?.time ?? 0)) : 0
	);
</script>

<svelte:head><title>Nimbus Pro Dashboard</title></svelte:head>

<header>
	<div class="brand">
		<span class="logo" aria-hidden="true">☁</span>
		<div>
			<h1>Nimbus Pro</h1>
			<p class="small muted">Smart Sky-Watcher & Auto-Laundry</p>
		</div>
	</div>
	<div class="head-right">
		{#if gateways.length > 1}
			<select bind:value={gw} aria-label="เลือก Gateway">
				{#each gateways as g}<option value={g.gateway_id}>{g.name} ({g.gateway_id})</option>{/each}
			</select>
		{/if}
		{#if ov}
			<span class="pill {ov.gateway.online ? 'ok' : 'bad'}">
				<span class="dot"></span>{ov.gateway.online ? 'Gateway ออนไลน์' : 'Gateway ออฟไลน์'}
			</span>
			<span class="small muted">โหมด {ov.gateway.mode === 'auto' ? 'อัตโนมัติ' : 'ควบคุมเอง'}</span>
		{/if}
		<span class="small muted live"><span class="pulse"></span>อัปเดต {ago(updated)}</span>
	</div>
</header>

<main>
	{#if error}<div class="card err">{error}</div>{/if}
	{#if ov}
		<section class="metrics" aria-label="ค่าล่าสุดแบบ real-time">
			{#each LIVE as k}
				{@const v = ov.metrics[k]}
				<div class="card metric">
					<span class="small muted">{METRICS[k].label}</span>
					<b class="num">{fmt(v?.value, METRICS[k].digits)}<small> {METRICS[k].unit}</small></b>
					<span class="small muted">{v ? (v.source === 'gateway' ? 'Gateway' : 'Node ' + v.source.slice(-4)) : 'ยังไม่มีข้อมูล'}</span>
				</div>
			{/each}
		</section>
		{#if nodeSeen && Date.now() / 1000 - nodeSeen > 120}
			<p class="small muted">⚠ ไม่ได้รับข้อมูลจาก Sensor Node (ESP32) มา {ago(nodeSeen)}</p>
		{/if}

		<section class="grid">
			<div class="col">
				<RiskGauge {ov} />
				<CoverPanel {ov} {gw} onchange={refresh} />
				<LaundryPanel {ov} {gw} onchange={refresh} />
			</div>
			<div class="col">
				<SkyWatch {ov} {gw} />
				<Timeline items={timeline} />
			</div>
		</section>

		<section class="hist">
			<div class="range-bar">
				<h2>ประวัติ</h2>
				<div class="seg" role="group" aria-label="ช่วงเวลา">
					{#each RANGES as r}<button class:on={range === r} onclick={() => (range = r)}>{r}</button>{/each}
				</div>
			</div>
			<div class="grid2">
				{#key gw}
					<HistoryChart {gw} {range} />
					<RiskChart {gw} {range} thresholds={ov.thresholds} />
				{/key}
			</div>
		</section>
	{/if}
</main>

<style>
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 12px;
		padding: 14px 24px;
		background: var(--card);
		border-bottom: 1px solid var(--line);
		position: sticky;
		top: 0;
		z-index: 5;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.logo {
		font-size: 30px;
		color: var(--accent);
	}
	h1 {
		font-size: 1.2rem;
	}
	.brand p {
		margin: 0;
	}
	.head-right {
		display: flex;
		align-items: center;
		gap: 12px;
		flex-wrap: wrap;
	}
	select {
		font: inherit;
		padding: 4px 8px;
		border-radius: 8px;
		border: 1px solid var(--line);
		background: var(--card);
		color: var(--ink);
	}
	.live {
		display: inline-flex;
		align-items: center;
		gap: 6px;
	}
	.pulse {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--ok);
		animation: pulse 2s infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.3;
		}
	}
	main {
		max-width: 1280px;
		margin: 0 auto;
		padding: 20px 24px 40px;
		display: grid;
		gap: 16px;
	}
	.err {
		border-color: var(--bad);
		color: var(--bad);
	}
	.metrics {
		display: grid;
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: 12px;
	}
	.metric {
		display: grid;
		gap: 2px;
		padding: 12px 14px;
	}
	.metric b {
		font-size: 1.5rem;
		font-weight: 600;
	}
	.metric small {
		font-size: 0.8rem;
		color: var(--muted);
		font-weight: 400;
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
		gap: 16px;
		align-items: start;
	}
	.col {
		display: grid;
		gap: 16px;
		min-width: 0;
	}
	.range-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: 10px;
	}
	.grid2 {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	p {
		margin: 0;
	}
	@media (max-width: 1000px) {
		.metrics {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.grid,
		.grid2 {
			grid-template-columns: 1fr;
		}
	}
	@media (max-width: 560px) {
		header,
		main {
			padding-left: 16px;
			padding-right: 16px;
		}
		.metrics {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
