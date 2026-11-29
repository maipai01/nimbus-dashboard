<script lang="ts">
	import { api, type Overview } from '$lib/api';
	import { fmt } from '$lib/format';

	let { ov, gw, onchange }: { ov: Overview; gw: string; onchange: () => void } = $props();
	const g = $derived(ov.gateway);
	const m = $derived(ov.metrics);
	const wet = $derived(m.rain?.value === 1);
	const STATE: Record<string, [string, string]> = {
		open: ['เปิดอยู่', 'ok'],
		closed: ['ปิดแล้ว', 'warn'],
		moving: ['กำลังเคลื่อน', 'warn'],
		unknown: ['ไม่ทราบ', '']
	};
	const st = $derived(STATE[g.cover_state] ?? STATE.unknown);
	let busy = $state(false);

	async function run(fn: () => Promise<unknown>) {
		busy = true;
		try {
			await fn();
			onchange();
		} finally {
			busy = false;
		}
	}
</script>

<div class="card">
	<div class="card-head">
		<h2>หลังคา (Cover)</h2>
		<span class="pill {st[1]}"><span class="dot"></span>{st[0]}</span>
	</div>
	<div class="grid">
		<div class="tile {wet ? 'wet' : ''}">
			<span class="muted small">เซนเซอร์ฝน</span>
			<b>{m.rain ? (wet ? '💧 เปียก' : 'แห้ง') : '–'}</b>
		</div>
		<div class="tile">
			<span class="muted small">มุมหลังคา (MPU6050)</span>
			<b class="num">{fmt(m.cover_angle_deg?.value, 1)}°</b>
		</div>
		<div class="tile">
			<span class="muted small">Reed switch</span>
			<b>{m.cover_closed ? (m.cover_closed.value === 1 ? 'ปิดสนิท' : 'ไม่ชิด') : '–'}</b>
		</div>
		<div class="tile">
			<span class="muted small">ลมกระโชก</span>
			<b class="num">{m.gust_index ? `${fmt(m.gust_index.value, 2)}×` : '–'}</b>
		</div>
	</div>
	<div class="row">
		<span class="small muted">โหมด</span>
		<div class="seg" role="group" aria-label="โหมดการทำงาน">
			<button class:on={g.mode === 'auto'} disabled={busy} onclick={() => run(() => api.setMode(gw, 'auto'))}>
				อัตโนมัติ
			</button>
			<button
				class:on={g.mode === 'manual'}
				disabled={busy}
				onclick={() => run(() => api.setMode(gw, 'manual'))}>ควบคุมเอง</button
			>
		</div>
	</div>
	<div class="row">
		<button class="primary" disabled={busy} onclick={() => run(() => api.cover(gw, 'open'))}>เปิดหลังคา</button>
		<button class="danger" disabled={busy} onclick={() => run(() => api.cover(gw, 'close'))}>
			ปิดหลังคา (Safe-Close)
		</button>
	</div>
	{#if g.closed_by_system}
		<p class="small muted">ระบบเป็นผู้ปิด — จะเปิดกลับเองเมื่อ Risk ต่ำกว่า {ov.thresholds.reopen} ติดกัน 3 รอบ</p>
	{/if}
</div>

<style>
	.grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.tile {
		display: grid;
		padding: 8px 10px;
		border-radius: 8px;
		background: var(--bg);
	}
	.tile.wet {
		background: var(--accent-soft);
		color: var(--rain);
	}
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-top: 12px;
	}
	p {
		margin: 10px 0 0;
	}
</style>
