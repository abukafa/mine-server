<script lang="ts">
	import { BRAND } from '$lib/config/brand';

	let { data } = $props();
</script>

<section class="login-wrap">
	<div class="login-card">
		<img src="/assets/mockup/svg/logo-mineserve.svg" alt={BRAND.networkName} height="42" />
		<h1>SIGN IN TO {BRAND.name.toUpperCase()}</h1>
		<p>
			Masuk menggunakan akun Google untuk mengakses <strong>Dashboard</strong>, melakukan checkout di
			<strong>Store</strong>, dan mengelola pengiriman order.
		</p>

		{#if data.error}
			<div class="error-box" role="alert">
				Login gagal (<code>{data.error}</code>). Silakan coba lagi.
			</div>
		{/if}

		{#if data.googleConfigured}
			<a href="/api/auth/google?next={encodeURIComponent(data.next)}" class="google-btn">
				<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
					<path
						fill="#4285F4"
						d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
					/>
					<path
						fill="#34A853"
						d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
					/>
					<path
						fill="#FBBC05"
						d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
					/>
					<path
						fill="#EA4335"
						d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
					/>
				</svg>
				<span>CONTINUE WITH GOOGLE</span>
			</a>
		{:else}
			<div class="error-box">
				<code>GOOGLE_CLIENT_ID</code> / <code>GOOGLE_CLIENT_SECRET</code> belum dikonfigurasi di <code>.env</code>.
			</div>
		{/if}

		<a href="/" class="back-link">&larr; Back to Home</a>
	</div>
</section>

<style>
	.login-wrap {
		min-height: 72vh;
		display: grid;
		place-items: center;
		background: #171615;
		padding: var(--space-5) var(--gutter-x);
	}
	.login-card {
		background: #22201f;
		border: 2px solid #3c8527;
		color: #ffffff;
		width: min(460px, 100%);
		padding: var(--space-5) var(--space-4);
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-3);
	}
	h1 {
		margin: var(--space-1) 0 0;
		font-size: clamp(1.25rem, 2.2vw, var(--text-card-title));
		font-weight: 900;
		line-height: var(--lh-heading);
	}
	p {
		margin: 0;
		color: #c8c6c4;
		font-size: var(--text-sub-sm);
		line-height: var(--lh-body);
	}
	.error-box {
		background: #7c2d12;
		color: #fef2f2;
		padding: 10px 14px;
		font-size: 13px;
		width: 100%;
	}
	.google-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		width: 100%;
		padding: 13px 20px;
		background: #ffffff;
		color: #1d1c1b;
		font-size: 13px;
		font-weight: 800;
		letter-spacing: 0.04em;
		border: none;
		cursor: pointer;
	}
	.google-btn:hover {
		background: #f3f3f3;
	}
	.back-link {
		font-size: 13px;
		color: #9e9b98;
	}
	.back-link:hover {
		color: #ffffff;
	}
</style>
