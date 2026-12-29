<script lang="ts">
	import { BRAND } from '$lib/config/brand';

	let { data } = $props();
	let avatarFailed = $state(false);

	const initial = $derived(data.user.name.trim().charAt(0).toUpperCase() || 'U');
</script>

<section class="profile-hero">
	<div class="container">
		<h1>{BRAND.name.toUpperCase()} ACCOUNT PROFILE</h1>
		<p>Detail akun Google yang terhubung ke {BRAND.networkName}.</p>
	</div>
</section>

<section class="profile-body">
	<div class="container">
		<div class="profile-card">
			<div class="profile-top">
				{#if data.user.avatarUrl && !avatarFailed}
					<img
						src={data.user.avatarUrl}
						alt={data.user.name}
						class="avatar-lg"
						referrerpolicy="no-referrer"
						onerror={() => (avatarFailed = true)}
					/>
				{:else}
					<div class="avatar-lg fallback">{initial}</div>
				{/if}

				<div class="profile-meta">
					<h2>{data.user.name}</h2>
					<p>{data.user.email}</p>
				</div>
			</div>

			<dl class="profile-details">
				<div>
					<dt>Account ID</dt>
					<dd><code>{data.user.id}</code></dd>
				</div>
				<div>
					<dt>Authentication</dt>
					<dd>Google OAuth 2.0</dd>
				</div>
			</dl>

			<div class="profile-actions">
				<a href="/dashboard" class="mc-btn">OPEN DASHBOARD</a>
				<a href="/store" class="mc-btn secondary">GO TO STORE</a>
				<form method="POST" action="/api/auth/logout">
					<button type="submit" class="mc-btn danger">LOGOUT</button>
				</form>
			</div>
		</div>
	</div>
</section>

<style>
	.profile-hero {
		background: #1d1c1b;
		color: #ffffff;
		padding-block: var(--space-5);
		border-bottom: 4px solid #3c8527;
	}

	.profile-hero h1 {
		margin: 0 0 var(--space-2);
		font-size: clamp(1.618rem, 3vw, calc(var(--text-section-title) * 1.25));
		font-weight: 900;
		line-height: var(--lh-heading);
	}

	.profile-hero p {
		margin: 0;
		color: #c8c6c4;
		font-size: clamp(1rem, 1.4vw, 1.25rem);
		line-height: var(--lh-body);
	}

	.profile-body {
		background: #f3f3f3;
		padding-block: var(--space-5) var(--space-6);
		min-height: 60vh;
	}

	.profile-card {
		background: #ffffff;
		border: 1px solid #dddddd;
		padding: var(--space-5);
		max-width: 680px;
	}

	.profile-top {
		display: flex;
		align-items: center;
		gap: var(--space-4);
		margin-bottom: var(--space-4);
		flex-wrap: wrap;
	}

	.avatar-lg {
		width: 72px;
		height: 72px;
		border-radius: 50%;
		object-fit: cover;
		border: 3px solid #3c8527;
	}

	.avatar-lg.fallback {
		display: grid;
		place-items: center;
		background: #3c8527;
		color: #ffffff;
		font-size: 1.75rem;
		font-weight: 900;
	}

	.profile-meta h2 {
		margin: 0 0 var(--space-1);
		font-size: var(--text-card-title);
		font-weight: 900;
		line-height: var(--lh-heading);
		color: #1d1c1b;
	}

	.profile-meta p {
		margin: 0;
		font-size: var(--text-sub-sm);
		color: #555555;
		line-height: var(--lh-body);
	}

	.profile-details {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
		gap: var(--space-3);
		padding-block: var(--space-3);
		border-top: 1px solid #eeeeee;
		border-bottom: 1px solid #eeeeee;
		margin: 0 0 var(--space-4);
	}

	.profile-details dt {
		font-size: 0.75rem;
		font-weight: 800;
		color: #666666;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-bottom: 4px;
	}

	.profile-details dd {
		margin: 0;
		font-size: var(--text-sub-sm);
		color: #1d1c1b;
	}

	.profile-actions {
		display: flex;
		gap: var(--space-3);
		flex-wrap: wrap;
	}

	.mc-btn {
		display: inline-block;
		background: #3c8527;
		color: #ffffff;
		border: none;
		padding: 11px 20px;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.05em;
		cursor: pointer;
	}

	.mc-btn.secondary {
		background: #242220;
	}

	.mc-btn.danger {
		background: #b91c1c;
	}
</style>
