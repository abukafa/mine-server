import { redirect, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	getGoogleConfig,
	OAUTH_STATE_COOKIE,
	setSessionCookie,
	upsertGoogleUser
} from '$lib/server/auth';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const google = getGoogleConfig();
	if (!google.configured) {
		throw error(500, 'Google OAuth is not configured');
	}

	const code = url.searchParams.get('code');
	const state = url.searchParams.get('state');
	const expectedState = cookies.get(OAUTH_STATE_COOKIE);
	cookies.delete(OAUTH_STATE_COOKIE, { path: '/' });

	if (!code || !state || !expectedState || state !== expectedState) {
		throw redirect(302, '/login?error=invalid_state');
	}

	const redirectUri = `${url.origin}/api/auth/google/callback`;
	const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
		method: 'POST',
		headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
		body: new URLSearchParams({
			code,
			client_id: google.clientId,
			client_secret: google.clientSecret,
			redirect_uri: redirectUri,
			grant_type: 'authorization_code'
		})
	});

	if (!tokenRes.ok) {
		throw redirect(302, '/login?error=token_exchange_failed');
	}

	const tokenData = (await tokenRes.json()) as { access_token?: string };
	if (!tokenData.access_token) {
		throw redirect(302, '/login?error=missing_token');
	}

	const userRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
		headers: { Authorization: `Bearer ${tokenData.access_token}` }
	});

	if (!userRes.ok) {
		throw redirect(302, '/login?error=userinfo_failed');
	}

	const profile = (await userRes.json()) as {
		sub: string;
		email: string;
		name: string;
		picture?: string;
	};

	const user = await upsertGoogleUser(profile);
	setSessionCookie(cookies, user, url.protocol === 'https:');

	const [, encodedNext] = state.split(':');
	const nextPath = encodedNext ? decodeURIComponent(encodedNext) : '/dashboard';
	const safeNext = nextPath.startsWith('/') && !nextPath.startsWith('//') ? nextPath : '/dashboard';
	throw redirect(302, safeNext);
};
