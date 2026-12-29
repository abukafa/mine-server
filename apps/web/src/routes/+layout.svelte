<script lang="ts">
	import { page } from '$app/state';
	import { BRAND } from '$lib/config/brand';

	let { data, children } = $props();
	let menuOpen = $state(false);
	let avatarFailed = $state(false);
	let dropdownRef = $state<HTMLDivElement | null>(null);

	function handleAnchorClick(e: MouseEvent, href: string) {
		const hashIndex = href.indexOf('#');
		if (hashIndex === -1) return;
		const hash = href.slice(hashIndex);
		const pathPart = href.slice(0, hashIndex);
		if (pathPart && pathPart !== '/' && pathPart !== page.url.pathname) return;
		if (page.url.pathname !== '/' && (!pathPart || pathPart === '/')) return;

		const target = document.querySelector(hash);
		if (!target) return;

		e.preventDefault();
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
		history.replaceState(null, '', hash);
	}

	function handleWindowClick(e: MouseEvent) {
		if (!menuOpen || !dropdownRef) return;
		if (!dropdownRef.contains(e.target as Node)) {
			menuOpen = false;
		}
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && menuOpen) {
			menuOpen = false;
		}
	}

	const userInitial = $derived(
		data.user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U'
	);
</script>

<svelte:window onclick={handleWindowClick} onkeydown={handleWindowKeydown} />

<div class="site-shell">
	<header class="site-header">
		<nav class="main-nav" aria-label="Primary Navigation">
			<div class="container nav-inner">
				<a href="/" class="brand-logo" aria-label={BRAND.networkName}>
					<img src="/assets/mockup/svg/logo-mineserve.svg" alt={BRAND.networkName} height="40" />
				</a>

				<ul class="nav-links">
					{#each BRAND.navLinks as link}
						<li>
							<a href={link.href} onclick={(e) => handleAnchorClick(e, link.href)}>
								{link.label}
							</a>
						</li>
					{/each}
				</ul>

				<div class="nav-auth">
					{#if data.user}
						<div class="profile-menu" bind:this={dropdownRef}>
							<button
								type="button"
								class="profile-trigger"
								aria-haspopup="menu"
								aria-expanded={menuOpen}
								aria-label="Account menu"
								onclick={() => (menuOpen = !menuOpen)}
							>
								{#if data.user.avatarUrl && !avatarFailed}
									<img
										src={data.user.avatarUrl}
										alt={data.user.name}
										class="profile-avatar"
										referrerpolicy="no-referrer"
										onerror={() => (avatarFailed = true)}
									/>
								{:else}
									<span class="profile-avatar fallback" aria-hidden="true">{userInitial}</span>
								{/if}
							</button>

							{#if menuOpen}
								<div class="profile-dropdown" role="menu">
									<div class="dropdown-user">
										<strong>{data.user.name}</strong>
										<span>{data.user.email}</span>
									</div>
									<a
										href="/dashboard"
										role="menuitem"
										class="dropdown-item"
										onclick={() => (menuOpen = false)}
									>
										Dashboard
									</a>
									<a
										href="/profile"
										role="menuitem"
										class="dropdown-item"
										onclick={() => (menuOpen = false)}
									>
										Profile
									</a>
									<form method="POST" action="/api/auth/logout" class="dropdown-logout-form">
										<button type="submit" role="menuitem" class="dropdown-item danger">
											Logout
										</button>
									</form>
								</div>
							{/if}
						</div>
					{:else}
						<a href="/login" class="nav-login-btn">LOGIN</a>
					{/if}
				</div>
			</div>
		</nav>
	</header>

	<main>
		{@render children()}
	</main>

	<footer id="footer" class="site-footer">
		<div class="container footer-inner">
			<div class="footer-brand">
				<img src="/assets/mockup/svg/logo-mineserve.svg" alt={BRAND.networkName} height="36" />
			</div>

			<ul class="footer-links">
				{#each BRAND.footerLinks as link}
					<li>
						<a href={link.href} onclick={(e) => handleAnchorClick(e, link.href)}>
							{link.label}
						</a>
					</li>
				{/each}
			</ul>

			<p class="footer-disclaimer">{BRAND.disclaimer}</p>
		</div>
	</footer>
</div>

<style>
	:global(:root) {
		/* Golden Ratio scale (phi = 1.618) */
		--phi: 1.618;
		--container-max: 1180px;
		--gutter-x: clamp(1.25rem, 4.5vw, 3.5rem);

		/* Golden Ratio Typography */
		--text-sub-sm: 0.875rem;
		--text-card-title: calc(var(--text-sub-sm) * var(--phi));
		--text-sub-md: 1rem;
		--text-section-title: calc(var(--text-sub-md) * var(--phi));
		--text-hero-sub: clamp(1rem, 1.35vw, 1.125rem);
		--text-hero-title: clamp(2.1rem, 3.6vw, 2.75rem);

		--lh-body: 1.618;
		--lh-heading: 1.18;

		/* Golden Ratio Spacing */
		--space-1: 0.382rem;
		--space-2: 0.618rem;
		--space-3: 1rem;
		--space-4: 1.618rem;
		--space-5: 2.618rem;
		--space-6: 4.236rem;
	}

	:global(html) {
		scroll-behavior: smooth;
		scroll-padding-top: 76px;
	}

	@media (prefers-reduced-motion: reduce) {
		:global(html) {
			scroll-behavior: auto;
		}
	}

	:global(*),
	:global(*::before),
	:global(*::after) {
		box-sizing: border-box;
	}

	:global(body) {
		margin: 0;
		font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
		background: #171615;
		color: #222222;
		line-height: var(--lh-body);
		-webkit-font-smoothing: antialiased;
	}

	:global(a) {
		color: inherit;
		text-decoration: none;
	}

	:global(.container) {
		width: 100%;
		max-width: var(--container-max);
		margin-inline: auto;
		padding-inline: var(--gutter-x);
	}

	.site-header {
		background: #171615;
		color: #ffffff;
		border-bottom: 1px solid #2b2927;
		position: sticky;
		top: 0;
		z-index: 40;
	}

	.main-nav {
		padding: 12px 0;
	}

	.nav-inner {
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: var(--space-4);
	}

	.brand-logo {
		display: inline-flex;
		align-items: center;
		justify-self: start;
		flex-shrink: 0;
	}

	.nav-links {
		display: flex;
		list-style: none;
		margin: 0;
		padding: 0;
		gap: var(--space-4);
		justify-content: center;
		justify-self: center;
		flex-wrap: wrap;
	}

	.nav-links a {
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.06em;
		color: #e5e5e5;
		transition: color 0.2s ease;
	}

	.nav-links a:hover {
		color: #6bc349;
	}

	.nav-auth {
		display: flex;
		align-items: center;
		justify-self: end;
	}

	.nav-login-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: #3c8527;
		color: #ffffff;
		border: 2px solid #52a535;
		padding: 7px 18px;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		transition: background-color 0.2s ease, transform 0.15s ease;
	}

	.nav-login-btn:hover {
		background: #489e30;
		transform: translateY(-1px);
	}

	.profile-menu {
		position: relative;
	}

	.profile-trigger {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		padding: 0;
		border-radius: 50%;
		border: 2px solid #52a535;
		background: #171615;
		overflow: hidden;
		cursor: pointer;
		transition: border-color 0.2s ease, transform 0.15s ease;
	}

	.profile-trigger:hover {
		border-color: #6bc349;
		transform: scale(1.04);
	}

	.profile-avatar {
		width: 100%;
		height: 100%;
		border-radius: 50%;
		object-fit: cover;
		display: block;
	}

	.profile-avatar.fallback {
		display: grid;
		place-items: center;
		background: #3c8527;
		color: #ffffff;
		font-size: 0.875rem;
		font-weight: 800;
	}

	.profile-dropdown {
		position: absolute;
		right: 0;
		top: calc(100% + 8px);
		min-width: 210px;
		background: #22201f;
		border: 1px solid #3a3734;
		box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
		padding: 6px;
		z-index: 60;
		display: flex;
		flex-direction: column;
	}

	.dropdown-user {
		padding: 10px 12px;
		border-bottom: 1px solid #34312e;
		margin-bottom: 4px;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.dropdown-user strong {
		font-size: 0.8125rem;
		color: #ffffff;
		line-height: 1.3;
	}

	.dropdown-user span {
		font-size: 0.72rem;
		color: #9e9b98;
		word-break: break-all;
	}

	.dropdown-item {
		display: block;
		width: 100%;
		text-align: left;
		background: none;
		border: none;
		padding: 9px 12px;
		font-family: inherit;
		font-size: 0.8125rem;
		font-weight: 600;
		color: #e5e5e5;
		cursor: pointer;
		transition: background-color 0.15s ease, color 0.15s ease;
	}

	.dropdown-item:hover {
		background: #2f2c29;
		color: #6bc349;
	}

	.dropdown-item.danger:hover {
		color: #f87171;
	}

	.dropdown-logout-form {
		margin: 0;
		border-top: 1px solid #34312e;
		margin-top: 4px;
		padding-top: 4px;
	}

	.site-footer {
		background: #171615;
		color: #b5b5b5;
		padding: var(--space-5) 0;
		border-top: 2px solid #2b2927;
	}

	.footer-inner {
		display: flex;
		flex-direction: column;
		gap: var(--space-4);
	}

	.footer-links {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3) var(--space-4);
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: var(--text-sub-sm);
	}

	.footer-links a {
		transition: color 0.2s ease;
	}

	.footer-links a:hover {
		color: #ffffff;
	}

	.footer-disclaimer {
		margin: 0;
		font-size: 0.75rem;
		color: #7c7a78;
		line-height: var(--lh-body);
	}

	@media (max-width: 768px) {
		.nav-inner {
			grid-template-columns: 1fr auto;
			gap: var(--space-2) var(--space-3);
		}
		.nav-links {
			grid-column: 1 / -1;
			width: 100%;
			gap: var(--space-3);
			padding-top: 4px;
		}
	}
</style>
