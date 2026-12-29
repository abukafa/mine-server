import { redirect, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getGoogleConfig, OAUTH_STATE_COOKIE } from '$lib/server/auth';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const google = getGoogleConfig();
	if (!google.configured) {
		throw error(500, 'Google OAuth is not configured (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)');
	}

	const next = url.searchParams.get('next') ?? '/dashboard';
	const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
	const state = `${crypto.randomUUID()}:${encodeURIComponent(safeNext)}`;

	cookies.set(OAUTH_STATE_COOKIE, state, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: url.protocol === 'https:',
		maxAge: 600
	});

	const redirectUri = `${url.origin}/api/auth/google/callback`;
	const params = new URLSearchParams({
		client_id: google.clientId,
		redirect_uri: redirectUri,
		response_type: 'code',
		scope: 'openid email profile',
		state,
		prompt: 'select_account'
	});

	throw redirect(302, `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
};
