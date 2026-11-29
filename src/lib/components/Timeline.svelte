<script lang="ts">
	import type { TimelineItem } from '$lib/api';
	import { EVENTS, clock, fmt } from '$lib/format';

	let { items }: { items: TimelineItem[] } = $props();
	const TONE: Record<string, string> = {
		close: 'bad',
		cover_blocked: 'bad',
		cover_jammed: 'bad',
		offline_close: 'bad',
		warn: 'warn',
		notify: 'warn',
		offline: 'warn',
		open: 'ok',
		laundry_dry: 'ok',
		online: 'ok'
	};
	const visible = $derived(items.filter((i) => !(i.kind === 'event' && i.type === 'ack' && i.detail?.target === 'led')));

	function describe(i: TimelineItem): string {
		const d = i.detail ?? {};
		if (i.kind === 'decision') return `${d.reason || ''}${d.source ? ` (${d.source})` : ''}`;
		if (i.type === 'ack') return `${d.target}/${d.action}: ${d.success ? 'สำเร็จ' : 'ไม่สำเร็จ'}${d.detail?.error ? ` – ${d.detail.error}` : ''}`;
		if (i.type === 'mode') return d.mode === 'manual' ? 'ควบคุมเอง' : 'อัตโนมัติ';
		if (i.type === 'cover_blocked') return `ติดที่มุม ${fmt(d.angle, 1)}°`;
		if (d.by) return `โดย ${d.by === 'button' ? 'ปุ่มที่เครื่อง' : 'Dashboard'}`;
		return '';
	}
</script>

<div class="card">
	<div class="card-head"><h2>Timeline</h2><span class="small muted">การตัดสินใจและเหตุการณ์ล่าสุด</span></div>
	{#if visible.length}
		<ol>
			{#each visible as i, idx (`${idx}-${i.time}-${i.kind}-${i.type}`)}
				<li>
					<span class="t num small muted">{clock(i.time)}</span>
					<span class="pill {TONE[i.type] ?? ''}">{EVENTS[i.type] ?? i.type}</span>
					<span class="small">{describe(i)}</span>
				</li>
			{/each}
		</ol>
	{:else}
		<p class="small muted">ยังไม่มีเหตุการณ์</p>
	{/if}
</div>

<style>
	ol {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
		max-height: 420px;
		overflow: auto;
	}
	li {
		display: grid;
		grid-template-columns: 70px auto 1fr;
		gap: 8px;
		align-items: center;
	}
	.t {
		white-space: nowrap;
	}
</style>
