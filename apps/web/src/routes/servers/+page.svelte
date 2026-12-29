<script lang="ts">
	import { BRAND } from '$lib/config/brand';

	let { data } = $props();
	let copied = $state(false);

	async function copyIp() {
		try {
			await navigator.clipboard.writeText(BRAND.serverIp);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// Ignore if clipboard unavailable
		}
	}

	const totalPlayers = $derived(data.servers.reduce((sum, s) => sum + s.playersOnline, 0));
	const totalCapacity = $derived(data.servers.reduce((sum, s) => sum + s.maxPlayers, 0));
</script>

<section class="page-hero">
	<div class="container hero-flex">
		<div>
			<h1>{BRAND.name.toUpperCase()} SERVER NODES</h1>
			<p>
				Connect via Velocity Proxy at <strong>{BRAND.serverIp}</strong> — {totalPlayers} / {totalCapacity} players online.
			</p>
		</div>
		<button type="button" class="mc-btn" onclick={copyIp}>
			{copied ? `COPIED: ${BRAND.serverIp}` : `COPY IP: ${BRAND.serverIp}`}
		</button>
	</div>
</section>

<section class="page-body">
	<div class="container">
		{#if !data.dbConnected}
			<div class="db-error" role="alert">MySQL error: {data.dbError}</div>
		{:else}
			<div class="server-grid">
				{#each data.servers as srv}
					<article class="node-card">
						<div class="node-img">
							<img src={srv.image} alt={srv.title} />
							<span class={['status-badge', srv.status === 'ONLINE' ? 'online' : 'offline']}>
								{srv.status}
							</span>
						</div>
						<div class="node-info">
							<h2>{srv.title}</h2>
							<p>{srv.description}</p>
							<div class="metrics">
								<span>Players: <strong>{srv.playersOnline}/{srv.maxPlayers}</strong></span>
								<span>TPS: <strong>{srv.tps.toFixed(2)}</strong></span>
							</div>
						</div>
					</article>
				{/each}
			</div>
		{/if}
	</div>
</section>

<style>
	.page-hero {
		background: #1d1c1b;
		color: #ffffff;
		padding-block: var(--space-5);
		border-bottom: 4px solid #3c8527;
	}
	.hero-flex {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-4);
		flex-wrap: wrap;
	}
	.page-hero h1 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.618rem, 3vw, calc(var(--text-section-title) * 1.25));
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	.page-hero p {
		margin: 0;
		color: #c8c6c4;
		font-size: clamp(1rem, 1.4vw, 1.25rem);
		line-height: var(--lh-body);
	}
	.mc-btn {
		background: #3c8527;
		color: #ffffff;
		border: none;
		padding: 13px 22px;
		font-weight: 800;
		cursor: pointer;
		box-shadow: inset 0 2px 0 #6bc349, inset 0 -2px 0 #265918;
		transition: background-color 0.2s ease, transform 0.15s ease;
	}
	.mc-btn:hover {
		background: #489e30;
		transform: translateY(-1px);
	}
	.page-body {
		background: #f3f3f3;
		padding-block: var(--space-5) var(--space-6);
		min-height: 65vh;
	}
	.db-error {
		background: #7c2d12;
		color: #fff;
		padding: 14px;
	}
	.server-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
		gap: var(--space-4);
	}
	.node-card {
		background: #ffffff;
		border: 1px solid #dddddd;
		overflow: hidden;
		transition: border-color 0.2s ease, box-shadow 0.2s ease;
	}
	.node-card:hover {
		border-color: #52a535;
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
	}
	.node-img {
		position: relative;
		aspect-ratio: 16 / 10;
		overflow: hidden;
	}
	.node-img img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.status-badge {
		position: absolute;
		top: 12px;
		right: 12px;
		padding: 4px 10px;
		font-size: 11px;
		font-weight: 900;
		color: #ffffff;
	}
	.status-badge.online {
		background: #3c8527;
	}
	.status-badge.offline {
		background: #b91c1c;
	}
	.node-info {
		padding: var(--space-4);
	}
	.node-info h2 {
		margin: 0 0 var(--space-2);
		font-size: var(--text-card-title);
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	.node-info p {
		margin: 0 0 var(--space-3);
		color: #555;
		font-size: var(--text-sub-sm);
		line-height: var(--lh-body);
	}
	.metrics {
		display: flex;
		justify-content: space-between;
		padding-top: 12px;
		border-top: 1px solid #eeeeee;
		font-size: 13px;
	}
</style>
