<script lang="ts">
	import { BRAND } from '$lib/config/brand';

	let { data } = $props();
	let typeFilter = $state('ALL');
	let search = $state('');

	const filtered = $derived(
		data.products.filter((p) => {
			const matchType = typeFilter === 'ALL' || p.rewardType === typeFilter;
			const matchSearch = !search.trim() || p.title.toLowerCase().includes(search.trim().toLowerCase());
			return matchType && matchSearch;
		})
	);
</script>

<section class="mp-hero">
	<div class="container">
		<h1>{BRAND.name.toUpperCase()} PLUGINS &amp; CREATIONS</h1>
		<p>Verified plugins, 3D Blockbench weapons, cosmetics, and schematic maps built for {BRAND.name}.</p>
	</div>
</section>

<section class="mp-body">
	<div class="container">
		{#if !data.dbConnected}
			<div class="db-error" role="alert">MySQL error: {data.dbError}</div>
		{:else}
			<div class="toolbar">
				<div class="pills">
					{#each ['ALL', 'ITEM', 'RANK', 'CURRENCY'] as t}
						<button
							type="button"
							class={['pill', typeFilter === t && 'active']}
							onclick={() => (typeFilter = t)}
						>
							{t}
						</button>
					{/each}
				</div>
				<input type="search" placeholder="Filter plugins..." bind:value={search} />
			</div>

			<div class="mp-grid">
				{#each filtered as item}
					<article class="mp-card">
						<div class="mp-img">
							<img src={item.image} alt={item.title} />
							{#if item.badge}
								<span class="badge" style:background={item.badgeColor}>{item.badge}</span>
							{/if}
						</div>
						<div class="mp-content">
							<span class="meta">{item.rewardType} • {item.targetServer.toUpperCase()}</span>
							<h2>{item.title}</h2>
							<div class="mp-foot">
								<strong>{item.priceLabel}</strong>
								<a href="/store" class="store-link">GO TO STORE &rarr;</a>
							</div>
						</div>
					</article>
				{/each}
			</div>
		{/if}
	</div>
</section>

<style>
	.mp-hero {
		background: #1d1c1b;
		color: #ffffff;
		padding-block: var(--space-5);
		border-bottom: 4px solid #3c8527;
	}
	.mp-hero h1 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.618rem, 3vw, calc(var(--text-section-title) * 1.25));
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	.mp-hero p {
		margin: 0;
		color: #c8c6c4;
		font-size: clamp(1rem, 1.4vw, 1.25rem);
		line-height: var(--lh-body);
	}
	.mp-body {
		background: #f3f3f3;
		padding-block: var(--space-5) var(--space-6);
		min-height: 65vh;
	}
	.db-error {
		background: #7c2d12;
		color: #fff;
		padding: 14px;
	}
	.toolbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: var(--space-3);
		flex-wrap: wrap;
		margin-bottom: var(--space-4);
	}
	.pills {
		display: flex;
		gap: var(--space-2);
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
	input {
		padding: 9px 14px;
		border: 1px solid #cccccc;
		min-width: 220px;
	}
	.mp-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: var(--space-4);
	}
	.mp-card {
		background: #ffffff;
		border: 1px solid #e0e0e0;
		display: flex;
		flex-direction: column;
		transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
	}
	.mp-card:hover {
		transform: translateY(-3px);
		border-color: #52a535;
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
	}
	.mp-img {
		position: relative;
		aspect-ratio: 1 / 1;
		overflow: hidden;
	}
	.mp-img img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.badge {
		position: absolute;
		top: 10px;
		right: 10px;
		color: #ffffff;
		font-size: 10px;
		font-weight: 900;
		padding: 3px 8px;
	}
	.mp-content {
		padding: 16px;
		display: flex;
		flex-direction: column;
		gap: 8px;
		flex: 1;
	}
	.meta {
		font-size: 11px;
		font-weight: 800;
		color: #3c8527;
	}
	.mp-content h2 {
		margin: 0;
		font-size: 1rem;
		font-weight: 800;
		flex: 1;
	}
	.mp-foot {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding-top: 12px;
		border-top: 1px solid #eeeeee;
	}
	.store-link {
		font-size: 12px;
		font-weight: 800;
		color: #3c8527;
	}
</style>
