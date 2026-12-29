<script lang="ts">
	import { BRAND } from '$lib/config/brand';

	let { data } = $props();
	let resendNotice = $state<string | null>(null);
	let resendingId = $state<string | null>(null);

	const onlineNodes = $derived(data.servers.filter((s) => s.status === 'ONLINE').length);

	async function resendDelivery(orderId: string) {
		resendingId = orderId;
		resendNotice = null;
		try {
			const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/resend`, {
				method: 'POST'
			});
			const body = await res.json();
			if (res.ok) {
				resendNotice = `Order ${orderId} re-dispatched (publishedToRedis=${body.publishedToRedis}).`;
			} else {
				resendNotice = `Failed to resend ${orderId}: ${body.error}`;
			}
		} finally {
			resendingId = null;
		}
	}
</script>

<section class="dash-hero">
	<div class="container">
		<h1>{BRAND.name.toUpperCase()} ADMIN DASHBOARD</h1>
		<p>Real-time MySQL order ledger, Redis delivery control, and server node telemetry.</p>
	</div>
</section>

<section class="dash-body">
	<div class="container">
		{#if !data.dbConnected}
			<div class="db-error" role="alert">MySQL error: {data.dbError}</div>
		{:else}
			<div class="kpi-grid">
				<div class="kpi-card">
					<span class="kpi-label">SERVER NODES ONLINE</span>
					<strong>{onlineNodes} / {data.servers.length}</strong>
				</div>
				<div class="kpi-card">
					<span class="kpi-label">ACTIVE PRODUCTS</span>
					<strong>{data.products.length}</strong>
				</div>
				<div class="kpi-card">
					<span class="kpi-label">TOTAL ORDERS</span>
					<strong>{data.orders.length}</strong>
				</div>
			</div>

			{#if resendNotice}
				<div class="notice-banner">{resendNotice}</div>
			{/if}

			<div class="panel">
				<h2>Server Nodes Status</h2>
				<table>
					<thead>
						<tr>
							<th>Node ID</th>
							<th>Name</th>
							<th>Players</th>
							<th>TPS</th>
							<th>Status</th>
						</tr>
					</thead>
					<tbody>
						{#each data.servers as srv}
							<tr>
								<td><code>{srv.id}</code></td>
								<td>{srv.title}</td>
								<td>{srv.playersOnline} / {srv.maxPlayers}</td>
								<td>{srv.tps.toFixed(2)}</td>
								<td><span class="badge-ok">{srv.status}</span></td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<div class="panel">
				<h2>Orders &amp; Delivery Queue</h2>
				{#if data.orders.length === 0}
					<p class="empty">Belum ada order di MySQL. Buat order dari <a href="/store">/store</a>.</p>
				{:else}
					<table>
						<thead>
							<tr>
								<th>Order ID</th>
								<th>Player</th>
								<th>Node</th>
								<th>Type</th>
								<th>Status</th>
								<th>Action</th>
							</tr>
						</thead>
						<tbody>
							{#each data.orders as ord}
								<tr>
									<td><code>{ord.order_id}</code></td>
									<td>{ord.player_name}</td>
									<td>{ord.target_server}</td>
									<td>{ord.reward_type}</td>
									<td><span class="badge-ok">{ord.status}</span></td>
									<td>
										<button
											type="button"
											class="resend-btn"
											disabled={resendingId === ord.order_id}
											onclick={() => resendDelivery(ord.order_id)}
										>
											{resendingId === ord.order_id ? 'SENDING...' : 'RESEND DELIVERY'}
										</button>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
			</div>
		{/if}
	</div>
</section>

<style>
	.dash-hero {
		background: #1d1c1b;
		color: #ffffff;
		padding-block: var(--space-5);
		border-bottom: 4px solid #3c8527;
	}
	.dash-hero h1 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.618rem, 3vw, calc(var(--text-section-title) * 1.25));
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	.dash-hero p {
		margin: 0;
		color: #c8c6c4;
		font-size: clamp(1rem, 1.4vw, 1.25rem);
		line-height: var(--lh-body);
	}
	.dash-body {
		background: #f3f3f3;
		padding-block: var(--space-5) var(--space-6);
		min-height: 65vh;
	}
	.db-error {
		background: #7c2d12;
		color: #fff;
		padding: 14px;
	}
	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: var(--space-3);
		margin-bottom: var(--space-4);
	}
	.kpi-card {
		background: #ffffff;
		border: 1px solid #dddddd;
		padding: var(--space-4);
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
	}
	.kpi-label {
		font-size: 11px;
		font-weight: 800;
		color: #666666;
		letter-spacing: 0.05em;
	}
	.kpi-card strong {
		font-size: 1.8rem;
		font-weight: 900;
		color: #1d1c1b;
	}
	.notice-banner {
		background: #14532d;
		color: #dcfce7;
		padding: 12px 16px;
		margin-bottom: 20px;
		font-size: 13px;
	}
	.panel {
		background: #ffffff;
		border: 1px solid #dddddd;
		padding: var(--space-4);
		margin-bottom: var(--space-4);
		overflow-x: auto;
	}
	.panel h2 {
		margin: 0 0 var(--space-3);
		font-size: var(--text-card-title);
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 13px;
	}
	th,
	td {
		text-align: left;
		padding: 10px;
		border-bottom: 1px solid #eeeeee;
	}
	.badge-ok {
		background: #dcfce7;
		color: #166534;
		font-weight: 800;
		font-size: 11px;
		padding: 3px 8px;
	}
	.resend-btn {
		background: #3c8527;
		color: #ffffff;
		border: none;
		padding: 7px 12px;
		font-size: 11px;
		font-weight: 800;
		white-space: nowrap;
		cursor: pointer;
	}
	.empty {
		color: #666;
		font-size: 14px;
	}
	.empty a {
		color: #3c8527;
		font-weight: 700;
	}
</style>
