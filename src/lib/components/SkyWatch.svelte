<script lang="ts">
	import { api, imgUrl, type Overview } from '$lib/api';
	import { WEATHER, ago, fmt } from '$lib/format';

	let { ov, gw }: { ov: Overview; gw: string } = $props();
	const inf = $derived(ov.inference);
	const ai = $derived(inf?.ai);
	const src = $derived.by(() => {
		if (!ov.image) return null;
		const path = ov.image.annotated_url ?? ov.image.url;
		return imgUrl(path) + (path.includes('?') ? '&' : '?') + `v=${ov.image.id}`;
	});
	let busy = $state(false);
	async function capture() {
		busy = true;
		try {
			await api.capture(gw);
		} finally {
			setTimeout(() => (busy = false), 4000);
		}
	}
</script>

<div class="card">
	<div class="card-head">
		<h2>Sky Watch</h2>
		<button onclick={capture} disabled={busy}>{busy ? 'กำลังถ่าย…' : '📷 ถ่ายภาพตอนนี้'}</button>
	</div>
	{#if src}
		<img {src} alt="ภาพล่าสุดจากกล้อง Gateway (มี overlay เมฆ)" />
		<p class="small muted">ภาพเมื่อ {ago(ov.image?.time)} · ฟ้า = เมฆ, แดง = เมฆฝน/มืด</p>
	{:else}
		<div class="empty muted">ยังไม่มีภาพจากกล้อง</div>
	{/if}
	{#if inf}
		<div class="stats">
			<div><span class="muted small">สภาพฟ้า</span><b>{WEATHER[inf.weather_label] ?? inf.weather_label}</b></div>
			<div><span class="muted small">เมฆปกคลุม</span><b class="num">{fmt(inf.cloud_cover_pct, 0)}%</b></div>
			<div><span class="muted small">เมฆฝน</span><b class="num">{fmt(inf.dark_cloud_pct, 0)}%</b></div>
			<div>
				<span class="muted small">เวลาประมวลผล</span>
				<b class="num">{fmt(inf.latency_ms?.cloud, 1)} ms</b>
			</div>
		</div>
	{/if}
	{#if ai}
		<div class="ai">
			<div class="ai-head">
				<span class="pill">AI · {ai.model}</span>
				<span class="small muted">
					risk {ai.rain_risk} · {ai.action}{ai.eta_minutes != null ? ` · ฝนใน ~${ai.eta_minutes} นาที` : ''}
				</span>
			</div>
			<p>{ai.line_message_th}</p>
			<p class="small muted">{ai.reason_th}</p>
		</div>
	{/if}
	{#if ov.ai_usage}
		<p class="small muted">
			AI วันนี้ {ov.ai_usage.calls}/{ov.ai_usage.limit} ครั้ง · {ov.ai_usage.tokens.toLocaleString('th-TH')} tokens
			(เรียกเฉพาะตอนเสี่ยงหรือทุก 30 นาที เพื่อให้ใช้ฟรีได้ทั้งวัน)
		</p>
	{/if}
</div>

<style>
	img {
		width: 100%;
		border-radius: 8px;
		display: block;
		background: var(--bg);
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	.empty {
		aspect-ratio: 16 / 9;
		display: grid;
		place-items: center;
		background: var(--bg);
		border-radius: 8px;
	}
	p {
		margin: 6px 0 0;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 8px;
		margin-top: 12px;
	}
	.stats div {
		display: grid;
	}
	.ai {
		margin-top: 12px;
		padding: 10px 12px;
		border-radius: 8px;
		background: var(--accent-soft);
	}
	.ai-head {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		align-items: center;
	}
	@media (max-width: 520px) {
		.stats {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
