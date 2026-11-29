<script lang="ts">
	import { api, type Overview } from '$lib/api';
	import { ago, fmt } from '$lib/format';

	let { ov, gw, onchange }: { ov: Overview; gw: string; onchange: () => void } = $props();
	const l = $derived(ov.laundry);
	const pct = $derived(Math.round((l?.progress ?? 0) * 100));
	let busy = $state(false);
	async function run(op: 'start' | 'stop') {
		busy = true;
		try {
			await api.laundry(gw, op);
			onchange();
		} finally {
			busy = false;
		}
	}
</script>

<div class="card">
	<div class="card-head">
		<h2>Laundry Progress</h2>
		{#if l}
			<span class="pill {l.dry ? 'ok' : ''}">{l.dry ? 'แห้งแล้ว ✓' : 'กำลังตาก'}</span>
		{/if}
	</div>
	{#if l}
		<div class="bar" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100">
			<span style="width:{pct}%"></span>
		</div>
		<div class="meta small">
			<span class="num">{pct}% (DryScore {fmt(l.dry_score, 0)} / {l.k})</span>
			<span>
				{#if l.dry}เก็บผ้าได้เลย{:else if l.eta_minutes != null}คาดว่าแห้งในอีก ~{l.eta_minutes} นาที{:else}รอข้อมูลอุณหภูมิ/ความชื้น{/if}
			</span>
		</div>
		<p class="small muted">เริ่มตาก {ago(l.started_at)} · VPD {fmt(l.vpd_kpa, 2)} kPa (แรงดึงความชื้นของอากาศ)</p>
		<button disabled={busy} onclick={() => run('stop')}>เก็บผ้าแล้ว / หยุดนับ</button>
	{:else}
		<p class="small muted">กดปุ่มด้านล่าง หรือกดปุ่มบนเครื่อง Gateway เมื่อเริ่มตากผ้า ระบบจะประเมินเวลาผ้าแห้งจากอุณหภูมิและความชื้น</p>
		<button class="primary" disabled={busy} onclick={() => run('start')}>👕 ตากผ้าแล้ว</button>
	{/if}
</div>

<style>
	.bar {
		height: 12px;
		border-radius: 6px;
		background: var(--line);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--ok);
		transition: width 0.6s;
	}
	.meta {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 4px;
		margin-top: 6px;
	}
	p {
		margin: 8px 0 12px;
	}
</style>
