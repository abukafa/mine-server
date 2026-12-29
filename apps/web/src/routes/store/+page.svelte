<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { BRAND } from '$lib/config/brand';

	let { data } = $props();

	let searchQuery = $state('');
	let serverFilter = $state('ALL');
	let selectedProductSlug = $state<string | null>(null);
	let playerName = $state('Steve');
	let targetServer = $state('survival');
	let lastResponse = $state<string | null>(null);
	let submitting = $state(false);

	const filteredProducts = $derived(
		data.products.filter((p) => {
			const matchesServer = serverFilter === 'ALL' || p.targetServer === serverFilter;
			const matchesQuery =
				!searchQuery.trim() || p.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
			return matchesServer && matchesQuery;
		})
	);

	const activeProduct = $derived(
		data.products.find((p) => p.slug === selectedProductSlug) ?? null
	);

	function openCheckout(slug: string, defaultServer: string) {
		selectedProductSlug = slug;
		targetServer = defaultServer;
		lastResponse = null;
	}

	function closeCheckout() {
		selectedProductSlug = null;
	}

	async function submitOrder(e: SubmitEvent) {
		e.preventDefault();
		if (!activeProduct) return;

		submitting = true;
		lastResponse = null;

		const orderId = `ord_${Date.now()}`;
		const commands = activeProduct.commands.map((c) => c.replaceAll('{player}', playerName));

		try {
			const res = await fetch('/api/webhooks/payment', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					order_id: orderId,
					player_uuid: '00000000-0000-0000-0000-000000000001',
					player_name: playerName,
					target_server: targetServer,
					reward_type: activeProduct.rewardType,
					commands
				})
			});
			const payload = await res.json();
			lastResponse = JSON.stringify(payload, null, 2);
			await invalidateAll();
		} finally {
			submitting = false;
		}
	}
</script>

<section class="store-hero">
	<div class="container">
		<h1>{BRAND.name.toUpperCase()} STORE &amp; MARKETPLACE</h1>
		<p>
			Browse verified plugins, 3D Blockbench packs, ranks, and schematics. Instant delivery across
			<strong>{BRAND.serverIp}</strong>.
		</p>
	</div>
</section>

<section class="store-page">
	<div class="container">
		{#if !data.dbConnected}
			<div class="db-error" role="alert">
				<strong>MySQL belum terhubung:</strong> {data.dbError}
			</div>
		{:else}
			<!-- Filter & Search Bar -->
			<div class="toolbar">
				<div class="filter-pills">
					<button
						type="button"
						class={['pill', serverFilter === 'ALL' && 'active']}
						onclick={() => (serverFilter = 'ALL')}
					>
						ALL ITEMS
					</button>
					{#each data.servers as srv}
						<button
							type="button"
							class={['pill', serverFilter === srv.id && 'active']}
							onclick={() => (serverFilter = srv.id)}
						>
							{srv.title}
						</button>
					{/each}
				</div>

				<input
					type="search"
					class="search-input"
					placeholder="Search products..."
					bind:value={searchQuery}
				/>
			</div>

			<!-- Product Grid -->
			{#if filteredProducts.length === 0}
				<p class="empty-msg">Tidak ada produk yang cocok dengan filter.</p>
			{:else}
				<div class="product-grid">
					{#each filteredProducts as item}
						<article class="product-card">
							<div class="product-img-wrap">
								<img src={item.image} alt={item.title} loading="lazy" />
								{#if item.badge}
									<span class="product-badge" style:background={item.badgeColor}>{item.badge}</span>
								{/if}
								<span class="server-tag">{item.targetServer.toUpperCase()}</span>
							</div>

							<div class="product-body">
								<span class="reward-type">{item.rewardType}</span>
								<h3>{item.title}</h3>
								<div class="product-footer">
									<span class="price">{item.priceLabel}</span>
									<button
										type="button"
										class="buy-btn"
										onclick={() => openCheckout(item.slug, item.targetServer)}
									>
										{item.priceCents === 0 ? 'CLAIM FREE' : 'BUY NOW'}
									</button>
								</div>
							</div>
						</article>
					{/each}
				</div>
			{/if}

			<!-- Recent Orders -->
			<div class="orders-card">
				<h2>Recent Orders in MySQL</h2>
				{#if data.orders.length === 0}
					<p class="empty-msg">Belum ada order di tabel <code>orders</code>. Klik BUY NOW pada produk di atas untuk mencoba.</p>
				{:else}
					<table>
						<thead>
							<tr>
								<th>Order ID</th>
								<th>Player</th>
								<th>Server</th>
								<th>Type</th>
								<th>Status</th>
							</tr>
						</thead>
						<tbody>
							{#each data.orders as ord}
								<tr>
									<td><code>{ord.order_id}</code></td>
									<td>{ord.player_name}</td>
									<td>{ord.target_server}</td>
									<td>{ord.reward_type}</td>
									<td><span class="status-pill">{ord.status}</span></td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
			</div>
		{/if}
	</div>
</section>

<!-- Checkout Modal -->
{#if activeProduct}
	<div class="modal-backdrop" role="dialog" aria-modal="true" aria-label="Checkout">
		<div class="modal-card">
			<div class="modal-head">
				<h2>Checkout: {activeProduct.title}</h2>
				<button type="button" class="close-btn" onclick={closeCheckout} aria-label="Close">&times;</button>
			</div>

			<div class="modal-summary">
				<img src={activeProduct.image} alt={activeProduct.title} />
				<div>
					<p class="summary-price">{activeProduct.priceLabel}</p>
					<p class="summary-meta">Reward: {activeProduct.rewardType} • Node: {activeProduct.targetServer}</p>
				</div>
			</div>

			{#if !data.user}
				<div class="auth-prompt">
					<p>Silakan masuk dengan Google terlebih dahulu untuk melanjutkan checkout.</p>
					<a href="/login?next=/store" class="confirm-btn link-btn">SIGN IN WITH GOOGLE</a>
				</div>
			{:else}
				<form onsubmit={submitOrder}>
					<label>
						Minecraft Username
						<input type="text" bind:value={playerName} required />
					</label>

					<label>
						Target Server
						<select bind:value={targetServer}>
							{#each data.servers as srv}
								<option value={srv.id}>{srv.title}</option>
							{/each}
						</select>
					</label>

					<button type="submit" class="confirm-btn" disabled={submitting}>
						{submitting ? 'PROCESSING...' : `CONFIRM (${activeProduct.priceLabel})`}
					</button>
				</form>
			{/if}

			{#if lastResponse}
				<pre class="modal-response">{lastResponse}</pre>
			{/if}
		</div>
	</div>
{/if}

<style>
	.store-hero {
		background: #1d1c1b;
		color: #ffffff;
		padding-block: var(--space-5);
		border-bottom: 4px solid #3c8527;
	}
	.store-hero h1 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.618rem, 3vw, calc(var(--text-section-title) * 1.25));
		font-weight: 900;
		line-height: var(--lh-heading);
		letter-spacing: 0.03em;
	}
	.store-hero p {
		margin: 0;
		color: #c8c6c4;
		font-size: clamp(1rem, 1.4vw, 1.25rem);
		line-height: var(--lh-body);
	}
	.store-page {
		background: #f3f3f3;
		min-height: 70vh;
		padding-block: var(--space-5) var(--space-6);
	}
	.db-error {
		background: #7c2d12;
		color: #fff;
		padding: 14px 18px;
	}
	.toolbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-3);
		flex-wrap: wrap;
		margin-bottom: var(--space-4);
	}
	.filter-pills {
		display: flex;
		gap: 8px;
		flex-wrap: wrap;
	}
	.pill {
		background: #ffffff;
		border: 1px solid #d4d4d4;
		padding: 8px 14px;
		font-size: 12px;
		font-weight: 800;
		cursor: pointer;
	}
	.pill.active {
		background: #3c8527;
		color: #ffffff;
		border-color: #3c8527;
	}
	.search-input {
		padding: 9px 14px;
		border: 1px solid #cccccc;
		min-width: 220px;
		font-size: 13px;
	}
	.product-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: var(--space-4);
		margin-bottom: var(--space-5);
	}
	.product-card {
		background: #ffffff;
		border: 1px solid #e0e0e0;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		transition: transform 0.15s ease, border-color 0.15s ease;
	}
	.product-card:hover {
		transform: translateY(-3px);
		border-color: #52a535;
	}
	.product-img-wrap {
		position: relative;
		aspect-ratio: 1 / 1;
		background: #171615;
		overflow: hidden;
	}
	.product-img-wrap img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.product-badge {
		position: absolute;
		top: 10px;
		right: 10px;
		color: #ffffff;
		font-size: 10px;
		font-weight: 900;
		padding: 3px 8px;
		letter-spacing: 0.05em;
	}
	.server-tag {
		position: absolute;
		bottom: 10px;
		left: 10px;
		background: rgba(23, 22, 21, 0.85);
		color: #e5e5e5;
		font-size: 10px;
		font-weight: 800;
		padding: 3px 8px;
	}
	.product-body {
		padding: 16px;
		display: flex;
		flex-direction: column;
		flex: 1;
		gap: 8px;
	}
	.reward-type {
		font-size: 11px;
		font-weight: 800;
		color: #3c8527;
		letter-spacing: 0.05em;
	}
	.product-body h3 {
		margin: 0;
		font-size: 0.98rem;
		font-weight: 800;
		color: #1d1c1b;
		flex: 1;
	}
	.product-footer {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-top: 8px;
		padding-top: 12px;
		border-top: 1px solid #eeeeee;
	}
	.price {
		font-size: 1.05rem;
		font-weight: 900;
		color: #1d1c1b;
	}
	.buy-btn {
		background: #3c8527;
		color: #ffffff;
		border: none;
		padding: 9px 14px;
		font-size: 12px;
		font-weight: 800;
		cursor: pointer;
		box-shadow: inset 0 2px 0 #6bc349, inset 0 -2px 0 #265918;
	}
	.buy-btn:hover {
		background: #489e30;
	}
	.orders-card {
		background: #ffffff;
		border: 1px solid #dddddd;
		padding: var(--space-4);
		overflow-x: auto;
	}
	.orders-card h2 {
		margin: 0 0 var(--space-3);
		font-size: var(--text-card-title);
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	.empty-msg {
		color: #666;
		font-size: var(--text-sub-sm);
		line-height: var(--lh-body);
		margin: 0;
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
	.status-pill {
		background: #dcfce7;
		color: #166534;
		font-weight: 700;
		font-size: 11px;
		padding: 3px 8px;
	}
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.72);
		display: grid;
		place-items: center;
		z-index: 100;
		padding: 16px;
	}
	.modal-card {
		background: #ffffff;
		width: min(460px, 100%);
		padding: 24px;
		border: 2px solid #3c8527;
	}
	.modal-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		margin-bottom: 16px;
	}
	.modal-head h2 {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 900;
	}
	.close-btn {
		background: none;
		border: none;
		font-size: 24px;
		cursor: pointer;
		line-height: 1;
	}
	.modal-summary {
		display: flex;
		gap: 14px;
		align-items: center;
		background: #f7f7f7;
		padding: 12px;
		margin-bottom: 18px;
	}
	.modal-summary img {
		width: 60px;
		height: 60px;
		object-fit: cover;
	}
	.summary-price {
		margin: 0 0 4px;
		font-weight: 900;
		color: #3c8527;
	}
	.summary-meta {
		margin: 0;
		font-size: 12px;
		color: #555;
	}
	label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 13px;
		font-weight: 700;
		margin-bottom: 14px;
	}
	input,
	select {
		padding: 10px;
		border: 1px solid #cccccc;
		font-size: 14px;
	}
	.confirm-btn {
		width: 100%;
		padding: 12px;
		background: #3c8527;
		color: #ffffff;
		font-weight: 800;
		border: none;
		cursor: pointer;
	}
	.link-btn {
		display: block;
		text-align: center;
	}
	.auth-prompt p {
		margin: 0 0 12px;
		font-size: 13px;
		color: #444;
	}
	.modal-response {
		margin-top: 14px;
		background: #171615;
		color: #80c95a;
		padding: 12px;
		font-size: 11px;
		overflow-x: auto;
	}
</style>
