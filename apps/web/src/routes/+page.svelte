<script lang="ts">
	import { BRAND, FEATURE_ROWS } from '$lib/config/brand';

	let { data } = $props();

	let copiedHero = $state(false);

	// Carousel state with seamless infinite autoslide
	const serverCount = $derived(data.servers.length);
	const slides = $derived(serverCount > 0 ? [...data.servers, ...data.servers] : []);
	let slideIndex = $state(0);
	let animateTrack = $state(true);
	let isPaused = $state(false);

	async function copyHeroIp() {
		try {
			await navigator.clipboard.writeText(BRAND.serverIp);
			copiedHero = true;
			setTimeout(() => (copiedHero = false), 2000);
		} catch {
			// Ignore if clipboard unavailable
		}
	}

	function nextSlide() {
		if (serverCount <= 1) return;
		if (!animateTrack) animateTrack = true;
		slideIndex += 1;
	}

	function prevSlide() {
		if (serverCount <= 1) return;
		if (slideIndex === 0) {
			animateTrack = false;
			slideIndex = serverCount;
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					animateTrack = true;
					slideIndex = serverCount - 1;
				});
			});
		} else {
			animateTrack = true;
			slideIndex -= 1;
		}
	}

	function goToSlide(index: number) {
		animateTrack = true;
		slideIndex = index;
	}

	function handleTrackTransitionEnd() {
		if (serverCount > 0 && slideIndex >= serverCount) {
			animateTrack = false;
			slideIndex = slideIndex % serverCount;
			requestAnimationFrame(() => {
				requestAnimationFrame(() => {
					animateTrack = true;
				});
			});
		}
	}

	function smoothScrollTo(e: MouseEvent, href: string) {
		if (!href.startsWith('#')) return;
		const target = document.querySelector(href);
		if (!target) return;

		e.preventDefault();
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
		history.replaceState(null, '', href);
	}

	$effect(() => {
		if (isPaused || serverCount <= 1) return;
		if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return;
		}

		const timer = setInterval(() => {
			nextSlide();
		}, 4200);

		return () => clearInterval(timer);
	});

	const activeDot = $derived(serverCount > 0 ? slideIndex % serverCount : 0);
</script>

{#if !data.dbConnected}
	<div class="db-banner" role="alert">
		<strong>MySQL belum terhubung:</strong> {data.dbError}. Isi kredensial di <code>apps/web/.env</code> lalu jalankan <code>bun run db:seed</code>.
	</div>
{/if}

<!-- 1. HERO BANNER -->
<section class="hero">
	<div class="hero-bg" aria-hidden="true"></div>
	<div class="hero-scrim" aria-hidden="true"></div>
	<div class="container hero-content">
		<div class="hero-copy">
			<h1>WELCOME TO<br />{BRAND.networkName}</h1>
			<p>{BRAND.tagline}</p>
			<button type="button" class="mc-btn mc-btn-primary" onclick={copyHeroIp}>
				{copiedHero ? `IP COPIED: ${BRAND.serverIp}` : `PLAY NOW: ${BRAND.serverIp}`}
			</button>
		</div>
	</div>
</section>

<!-- 2. EXPLORE OUR SERVERS (AUTOSLIDE CAROUSEL) -->
<section id="servers" class="section-light">
	<div class="container">
		<h2 class="section-title">EXPLORE OUR SERVERS</h2>
		<p class="section-subtitle center-sub">
			Choose your realm and jump straight into low-latency gameplay across our connected nodes.
		</p>

		{#if slides.length > 0}
			<div
				class="carousel-shell"
				role="region"
				aria-label="Server nodes carousel"
				onmouseenter={() => (isPaused = true)}
				onmouseleave={() => (isPaused = false)}
				onfocusin={() => (isPaused = true)}
				onfocusout={() => (isPaused = false)}
			>
				<div class="carousel-wrap">
					<button
						type="button"
						class="carousel-arrow"
						aria-label="Previous server"
						onclick={prevSlide}
					>
						&#9664;
					</button>

					<div class="carousel-viewport">
						<div
							class={['carousel-track', !animateTrack && 'no-transition']}
							style:--slide-index={slideIndex}
							ontransitionend={handleTrackTransitionEnd}
						>
							{#each slides as server, idx}
								<article class="server-card server-slide" aria-hidden={idx >= serverCount}>
									<div class="server-img-wrap">
										<img src={server.image} alt={server.title} loading="lazy" />
										<span class="online-badge">{server.playersOnline} ONLINE</span>
									</div>
									<h3>{server.title}</h3>
									<p>{server.description}</p>
								</article>
							{/each}
						</div>
					</div>

					<button
						type="button"
						class="carousel-arrow"
						aria-label="Next server"
						onclick={nextSlide}
					>
						&#9654;
					</button>
				</div>

				<div class="carousel-dots" role="tablist" aria-label="Select server slide">
					{#each data.servers as server, i}
						<button
							type="button"
							role="tab"
							class={['carousel-dot', activeDot === i && 'active']}
							aria-label={`Show ${server.title}`}
							aria-selected={activeDot === i}
							onclick={() => goToSlide(i)}
						></button>
					{/each}
				</div>
			</div>
		{:else}
			<p class="empty-db">Belum ada data server di tabel <code>server_nodes</code>.</p>
		{/if}
	</div>
</section>

<!-- 3. LATEST SERVER & MARKETPLACE NEWS -->
<section class="section-dark">
	<div class="container">
		<h2 class="section-title light">LATEST SERVER &amp; MARKETPLACE NEWS</h2>

		{#if data.news.length > 0}
			<div class="card-grid-3">
				{#each data.news as item}
					<article class={['news-card', item.featured && 'featured']}>
						<div class="news-img-wrap">
							<img src={item.image} alt={item.title} loading="lazy" />
							{#if item.featured}
								<span class="featured-pill">FEATURED</span>
							{/if}
						</div>
						<h3>{item.title}</h3>
						<p>{item.description}</p>
					</article>
				{/each}
			</div>
		{:else}
			<p class="empty-db light">Belum ada berita di tabel <code>news_posts</code>.</p>
		{/if}
	</div>
</section>

<!-- PIXEL TRANSITION DIVIDER -->
<div class="pixel-divider-wrap flip-x" aria-hidden="true">
	<img src="/assets/mockup/svg/divider-pixel-dark.svg" alt="" class="pixel-divider" />
</div>

<!-- 4. ALTERNATING FEATURE ROWS -->
<section id="features" class="section-features">
	<div class="container features-stack">
		{#each FEATURE_ROWS as row}
			<div class={['feature-row', row.imageSide === 'left' && 'reverse']}>
				<div class="feature-text">
					<h3>{row.title}</h3>
					<p>{row.description}</p>
					<a
						href={row.href}
						class="mc-btn mc-btn-primary"
						onclick={(e) => smoothScrollTo(e, row.href)}
					>
						{row.cta}
					</a>
				</div>
				<div class="feature-media">
					<img src={row.image} alt={row.title} loading="lazy" />
				</div>
			</div>
		{/each}
	</div>
</section>

<!-- PIXEL TRANSITION DIVIDER (BOTTOM) -->
<div class="pixel-divider-wrap bg-light rotate-180" aria-hidden="true">
	<img src="/assets/mockup/svg/divider-pixel-dark.svg" alt="" class="pixel-divider" />
</div>

<!-- 5. COMMUNITY CREATIONS & MARKETPLACE -->
<section id="marketplace" class="section-light">
	<div class="container center-header">
		<h2 class="section-title">COMMUNITY CREATIONS &amp; MARKETPLACE</h2>
		<p class="section-subtitle">
			Discover the latest custom plugins, resource packs, 3D models, and server ranks built for {BRAND.name}.
		</p>
		<a href="/store" class="mc-btn mc-btn-primary">EXPLORE</a>

		{#if data.products.length > 0}
			<div class="card-grid-4">
				{#each data.products as item}
					<a href="/store" class="market-card">
						<div class="market-img-wrap">
							<img src={item.image} alt={item.title} loading="lazy" />
							{#if item.badge}
								<span class="market-badge" style:background={item.badgeColor}>{item.badge}</span>
							{/if}
						</div>
						<div class="market-meta">
							<h4>{item.title}</h4>
							<span class="market-price">{item.priceLabel}</span>
						</div>
					</a>
				{/each}
			</div>
		{:else}
			<p class="empty-db">Belum ada produk di tabel <code>products</code>.</p>
		{/if}

		<div class="center-actions">
			<a href="/store" class="mc-btn mc-btn-primary">LOAD MORE ITEMS</a>
		</div>
	</div>
</section>

<!-- 6. FOLLOW MINESERVE -->
<section id="community" class="section-social">
	<div class="container center-header">
		<h3 class="social-title">FOLLOW {BRAND.name.toUpperCase()}</h3>
		<div class="social-row">
			<a href="#footer" class="social-btn discord" aria-label="Discord" onclick={(e) => smoothScrollTo(e, '#footer')}>Discord</a>
			<a href="#footer" class="social-btn twitter" aria-label="Twitter" onclick={(e) => smoothScrollTo(e, '#footer')}>X / Twitter</a>
			<a href="#footer" class="social-btn youtube" aria-label="YouTube" onclick={(e) => smoothScrollTo(e, '#footer')}>YouTube</a>
			<a href="#footer" class="social-btn github" aria-label="GitHub" onclick={(e) => smoothScrollTo(e, '#footer')}>GitHub</a>
		</div>
	</div>
</section>

<style>
	.db-banner {
		background: #7c2d12;
		color: #fef2f2;
		padding: 10px var(--gutter-x);
		text-align: center;
		font-size: var(--text-sub-sm);
	}

	.empty-db {
		text-align: center;
		color: #666666;
		font-size: var(--text-sub-sm);
		margin: var(--space-4) 0;
	}

	.empty-db.light {
		color: #b5b5b5;
	}

	/* Hero */
	.hero {
		position: relative;
		min-height: 480px;
		display: flex;
		align-items: center;
		background: #171615;
		color: #ffffff;
		overflow: hidden;
	}

	.hero-bg {
		position: absolute;
		inset: 0 0 0 28%;
		background: url('/assets/mockup/images/hero-bg.webp') center right / cover no-repeat;
	}

	.hero-scrim {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			90deg,
			#171615 0%,
			#171615 32%,
			rgba(23, 22, 21, 0.88) 48%,
			rgba(23, 22, 21, 0.2) 76%,
			rgba(23, 22, 21, 0) 100%
		);
	}

	.hero-content {
		position: relative;
		z-index: 2;
		padding-block: var(--space-6);
	}

	.hero-copy {
		max-width: 540px;
	}

	.hero-copy h1 {
		margin: 0 0 var(--space-3);
		font-size: var(--text-hero-title);
		font-weight: 900;
		line-height: 1.1;
		letter-spacing: 0.02em;
		text-transform: uppercase;
	}

	.hero-copy p {
		margin: 0 0 var(--space-4);
		color: #dcdad8;
		font-size: var(--text-hero-sub);
		line-height: var(--lh-body);
	}

	/* Minecraft-style beveled green button */
	.mc-btn {
		display: inline-block;
		padding: 13px 26px;
		font-size: 0.8125rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		cursor: pointer;
		border: none;
		transition:
			background-color 0.2s ease,
			transform 0.15s ease;
	}

	.mc-btn-primary {
		background: #3c8527;
		color: #ffffff;
		box-shadow:
			inset 0 3px 0 #6bc349,
			inset 0 -3px 0 #265918,
			0 4px 12px rgba(0, 0, 0, 0.25);
	}

	.mc-btn-primary:hover {
		background: #489e30;
		transform: translateY(-1px);
	}

	/* Sections */
	.section-light {
		background: #ffffff;
		padding-block: var(--space-6);
	}

	.section-dark {
		background: #1d1c1b;
		color: #ffffff;
		padding-block: var(--space-6) var(--space-5);
	}

	.section-features {
		background: #f3f3f3;
		padding-block: var(--space-6);
	}

	.section-social {
		background: #f7f7f7;
		padding-block: var(--space-5);
		border-top: 1px solid #e5e5e5;
	}

	/* Golden ratio: Section title (1.618rem) / subtitle (1rem) = 1.618 */
	.section-title {
		text-align: center;
		margin: 0 0 var(--space-3);
		font-size: clamp(1.38rem, 2.4vw, var(--text-section-title));
		font-weight: 900;
		line-height: var(--lh-heading);
		letter-spacing: 0.04em;
		color: #1d1c1b;
	}

	.section-title.light {
		color: #ffffff;
		margin-bottom: var(--space-5);
	}

	.section-subtitle {
		max-width: 580px;
		margin: 0 auto var(--space-4);
		color: #555555;
		font-size: var(--text-sub-md);
		line-height: var(--lh-body);
	}

	.center-sub {
		text-align: center;
		margin-bottom: var(--space-5);
	}

	.center-header {
		text-align: center;
	}

	/* Autoslide Carousel */
	.carousel-shell {
		--visible-cards: 3;
		--carousel-gap: var(--space-4);
	}

	.carousel-wrap {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: var(--space-3);
	}

	.carousel-viewport {
		overflow: hidden;
		width: 100%;
	}

	.carousel-track {
		display: flex;
		gap: var(--carousel-gap);
		transform: translate3d(
			calc(-1 * var(--slide-index, 0) * ((100% + var(--carousel-gap)) / var(--visible-cards))),
			0,
			0
		);
		transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
		will-change: transform;
	}

	.carousel-track.no-transition {
		transition: none;
	}

	.server-slide {
		flex: 0 0 calc((100% - (var(--visible-cards) - 1) * var(--carousel-gap)) / var(--visible-cards));
	}

	.carousel-arrow {
		background: #3c8527;
		color: #ffffff;
		border: none;
		width: 38px;
		height: 38px;
		font-size: 14px;
		cursor: pointer;
		display: grid;
		place-items: center;
		box-shadow: inset 0 -2px 0 #265918;
		transition:
			background-color 0.2s ease,
			transform 0.15s ease;
	}

	.carousel-arrow:hover {
		background: #489e30;
		transform: scale(1.06);
	}

	.carousel-dots {
		display: flex;
		justify-content: center;
		gap: var(--space-2);
		margin-top: var(--space-4);
	}

	.carousel-dot {
		width: 10px;
		height: 10px;
		padding: 0;
		border: none;
		border-radius: 999px;
		background: #cfcfcf;
		cursor: pointer;
		transition:
			width 0.3s ease,
			background-color 0.3s ease;
	}

	.carousel-dot.active {
		width: 28px;
		background: #3c8527;
	}

	/* 3-column News Grid */
	.card-grid-3 {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
		gap: var(--space-4);
	}

	/* Golden ratio: Card title (1.416rem) / Card subtext (0.875rem) = 1.618 */
	.server-card {
		background: #f7f7f7;
		border: 1px solid #e2e2e2;
		padding: var(--space-3);
		text-align: center;
		transition:
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}

	.server-card:hover {
		border-color: #52a535;
		box-shadow: 0 8px 20px rgba(0, 0, 0, 0.06);
	}

	.server-img-wrap {
		position: relative;
		overflow: hidden;
		aspect-ratio: 3 / 4;
		margin-bottom: var(--space-3);
	}

	.server-img-wrap img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		transition: transform 0.45s ease;
	}

	.server-card:hover .server-img-wrap img {
		transform: scale(1.03);
	}

	.online-badge {
		position: absolute;
		bottom: 10px;
		right: 10px;
		background: rgba(23, 22, 21, 0.88);
		color: #6bc349;
		font-size: 0.6875rem;
		font-weight: 800;
		padding: 4px 9px;
		letter-spacing: 0.04em;
	}

	.server-card h3 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.15rem, 1.5vw, var(--text-card-title));
		font-weight: 800;
		line-height: var(--lh-heading);
		color: #1d1c1b;
	}

	.server-card p {
		margin: 0;
		font-size: var(--text-sub-sm);
		line-height: var(--lh-body);
		color: #555555;
	}

	/* News Cards */
	.news-card {
		background: #262524;
		border: 1px solid #383634;
		padding: var(--space-3);
		text-align: center;
		transition:
			transform 0.25s ease,
			border-color 0.25s ease;
	}

	.news-card:hover {
		border-color: #6bc349;
	}

	.news-card.featured {
		border-color: #52a535;
		transform: translateY(-4px);
	}

	.news-img-wrap {
		position: relative;
		aspect-ratio: 16 / 10;
		margin-bottom: var(--space-3);
		overflow: hidden;
	}

	.news-img-wrap img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}

	.featured-pill {
		position: absolute;
		bottom: 10px;
		left: 50%;
		transform: translateX(-50%);
		background: #ffffff;
		color: #171615;
		font-size: 0.625rem;
		font-weight: 900;
		padding: 3px 10px;
		letter-spacing: 0.06em;
	}

	.news-card h3 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.1rem, 1.45vw, var(--text-card-title));
		font-weight: 800;
		line-height: var(--lh-heading);
		color: #ffffff;
	}

	.news-card p {
		margin: 0;
		font-size: var(--text-sub-sm);
		line-height: var(--lh-body);
		color: #c2bfbc;
	}

	/* Pixel Dividers */
	.pixel-divider-wrap {
		background: #f3f3f3;
		line-height: 0;
	}

	.pixel-divider-wrap.bg-light {
		background: #ffffff;
	}

	.pixel-divider {
		width: 100%;
		height: 36px;
		display: block;
	}

	.rotate-180 .pixel-divider {
		transform: rotate(180deg);
	}

	/* Alternating Feature Rows — Golden ratio: h3 (1.618rem) / p (1rem) = 1.618 */
	.features-stack {
		display: flex;
		flex-direction: column;
		gap: var(--space-6);
	}

	.feature-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-5);
		align-items: center;
	}

	.feature-row.reverse .feature-media {
		order: -1;
	}

	.feature-text h3 {
		margin: 0 0 var(--space-3);
		font-size: clamp(1.35rem, 2.2vw, var(--text-section-title));
		font-weight: 900;
		line-height: var(--lh-heading);
		color: #1d1c1b;
	}

	.feature-text p {
		margin: 0 0 var(--space-4);
		color: #4d4d4d;
		font-size: var(--text-sub-md);
		line-height: var(--lh-body);
	}

	.feature-media img {
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
		border-radius: 6px;
		box-shadow: 0 12px 32px rgba(0, 0, 0, 0.14);
		display: block;
	}

	/* Marketplace Grid */
	.card-grid-4 {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
		gap: var(--space-4);
		margin-top: var(--space-5);
		text-align: left;
	}

	.market-card {
		background: #f8f8f8;
		border: 1px solid #e2e2e2;
		display: flex;
		flex-direction: column;
		transition:
			transform 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease;
	}

	.market-card:hover {
		transform: translateY(-4px);
		border-color: #52a535;
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
	}

	.market-img-wrap {
		position: relative;
		aspect-ratio: 1 / 1;
		overflow: hidden;
	}

	.market-img-wrap img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}

	.market-badge {
		position: absolute;
		top: 10px;
		right: 10px;
		color: #ffffff;
		font-size: 0.625rem;
		font-weight: 900;
		padding: 3px 8px;
		letter-spacing: 0.05em;
	}

	.market-meta {
		padding: var(--space-3);
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: var(--space-2);
	}

	.market-meta h4 {
		margin: 0;
		font-size: 0.92rem;
		font-weight: 800;
		line-height: 1.35;
		color: #1d1c1b;
	}

	.market-price {
		font-size: 0.875rem;
		font-weight: 800;
		color: #3c8527;
		white-space: nowrap;
	}

	.center-actions {
		margin-top: var(--space-5);
	}

	/* Social */
	.social-title {
		margin: 0 0 var(--space-3);
		font-size: var(--text-sub-md);
		font-weight: 900;
		letter-spacing: 0.06em;
	}

	.social-row {
		display: flex;
		justify-content: center;
		gap: var(--space-3);
		flex-wrap: wrap;
	}

	.social-btn {
		padding: 9px 18px;
		font-size: 0.75rem;
		font-weight: 700;
		color: #ffffff;
		border-radius: 4px;
		transition:
			opacity 0.2s ease,
			transform 0.15s ease;
	}

	.social-btn:hover {
		opacity: 0.9;
		transform: translateY(-1px);
	}

	.discord {
		background: #5865f2;
	}
	.twitter {
		background: #1da1f2;
	}
	.youtube {
		background: #ff0000;
	}
	.github {
		background: #24292e;
	}

	@media (max-width: 900px) {
		.carousel-shell {
			--visible-cards: 2;
		}
	}

	@media (max-width: 768px) {
		.feature-row {
			grid-template-columns: 1fr;
			gap: var(--space-4);
		}
		.feature-row.reverse .feature-media {
			order: 0;
		}
		.hero-bg {
			inset: 0;
			opacity: 0.45;
		}
	}

	@media (max-width: 600px) {
		.carousel-shell {
			--visible-cards: 1;
		}
		.carousel-wrap {
			grid-template-columns: 1fr;
		}
		.carousel-arrow {
			display: none;
		}
	}
</style>
