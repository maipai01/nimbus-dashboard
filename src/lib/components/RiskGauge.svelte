<script lang="ts">
	import type { Overview } from '$lib/api';
	import { COMPONENTS, fmt, riskTone } from '$lib/format';

	let { ov }: { ov: Overview } = $props();
	const d = $derived(ov.decision);
	const risk = $derived(d?.risk_score ?? 0);
	const tone = $derived(riskTone(risk, ov.thresholds));
	// semicircle: angle 180deg (left) -> 0deg (right)
	const R = 80;
	const arc = (v: number) => {
		const a = Math.PI * (1 - Math.min(100, Math.max(0, v)) / 100);
		return [100 + R * Math.cos(a), 100 - R * Math.sin(a)];
	};
	const end = $derived(arc(risk));
	const tick = (v: number) => {
		const [x1, y1] = arc(v);
		const a = Math.PI * (1 - v / 100);
		return { x1, y1, x2: 100 + (R + 12) * Math.cos(a), y2: 100 - (R + 12) * Math.sin(a) };
	};
	const comps = $derived(Object.entries(d?.components ?? {}).sort((a, b) => b[1] - a[1]));
	const label = $derived(
		tone === 'bad' ? 'เสี่ยงสูง – ปิดหลังคา' : tone === 'warn' ? 'เริ่มเสี่ยง – เตือนล่วงหน้า' : 'ปลอดภัย'
	);
</script>

<div class="card">
	<div class="card-head">
		<h2>Rain Risk Score</h2>
		<span class="pill {tone}"><span class="dot"></span>{label}</span>
	</div>
	<div class="wrap">
		<svg viewBox="0 0 200 118" role="img" aria-label="Rain risk {fmt(risk, 0)} of 100">
			<path d="M20 100 A80 80 0 0 1 180 100" class="track" />
			{#if risk > 0}
				<path
					d="M20 100 A80 80 0 0 1 {end[0]} {end[1]}"
					class="val {tone}"
				/>
			{/if}
			{#each [ov.thresholds.warn, ov.thresholds.close] as t}
				{@const k = tick(t)}
				<line x1={k.x1} y1={k.y1} x2={k.x2} y2={k.y2} class="tick" />
			{/each}
			<text x="100" y="88" class="big num">{fmt(risk, 0)}</text>
			<text x="100" y="108" class="sub">/ 100</text>
		</svg>
		<div class="split small">
			<div><span class="muted">กฎ (Sensor + CV)</span><b class="num">{fmt(d?.rule_risk, 0)}</b></div>
			<div><span class="muted">AI (Gemini)</span><b class="num">{fmt(d?.ai_risk, 0)}</b></div>
		</div>
	</div>
	<h3 class="small muted sec">ทำไมระบบถึงตัดสินใจแบบนี้</h3>
	{#if comps.length}
		<ul class="comps">
			{#each comps as [k, v]}
				<li>
					<span>{COMPONENTS[k] ?? k}</span>
					<span class="bar"><span style="width:{Math.min(100, v * 5)}%"></span></span>
					<b class="num">+{fmt(v, 0)}</b>
				</li>
			{/each}
		</ul>
	{:else}
		<p class="small muted">ยังไม่มีสัญญาณเสี่ยงจากเซนเซอร์หรือภาพ</p>
	{/if}
	{#if d?.reason}<p class="small reason">{d.reason}</p>{/if}
</div>

<style>
	.wrap {
		display: grid;
		gap: 8px;
	}
	svg {
		width: 100%;
		max-width: 260px;
		margin: 0 auto;
		display: block;
	}
	.track,
	.val {
		fill: none;
		stroke-width: 14;
		stroke-linecap: round;
	}
	.track {
		stroke: var(--line);
	}
	.val.ok {
		stroke: var(--ok);
	}
	.val.warn {
		stroke: var(--warn);
	}
	.val.bad {
		stroke: var(--bad);
	}
	.tick {
		stroke: var(--muted);
		stroke-width: 1.5;
	}
	.big {
		font-size: 34px;
		font-weight: 700;
		text-anchor: middle;
		fill: var(--ink);
	}
	.sub {
		font-size: 11px;
		text-anchor: middle;
		fill: var(--muted);
	}
	.split {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		text-align: center;
	}
	.split div {
		display: grid;
		background: var(--bg);
		border-radius: 8px;
		padding: 6px;
	}
	.sec {
		margin: 14px 0 6px;
		font-weight: 500;
	}
	.comps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 6px;
	}
	.comps li {
		display: grid;
		grid-template-columns: 1fr 80px 36px;
		align-items: center;
		gap: 8px;
		font-size: 0.85rem;
	}
	.bar {
		height: 6px;
		background: var(--line);
		border-radius: 3px;
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--warn);
	}
	.comps b {
		text-align: right;
	}
	.reason {
		margin: 10px 0 0;
		padding: 8px 10px;
		border-radius: 8px;
		background: var(--bg);
	}
</style>
