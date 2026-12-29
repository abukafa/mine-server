import { createHmac, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { getMysqlPool, isMysqlConfigured } from '$lib/server/db/mysql';

export const SESSION_COOKIE_NAME = 'mineserve_session';
export const OAUTH_STATE_COOKIE = 'mineserve_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionUser {
	id: number;
	email: string;
	name: string;
	avatarUrl: string | null;
	role: 'USER' | 'ADMIN';
}

interface SessionPayload {
	user: SessionUser;
	exp: number;
}

function getAuthSecret(): string {
	isMysqlConfigured(); // ensures .env is loaded in Vite SSR
	return (
		process.env.AUTH_SECRET ||
		process.env.GOOGLE_CLIENT_SECRET ||
		'dev-insecure-fallback-change-in-prod'
	);
}

export function getGoogleConfig() {
	isMysqlConfigured(); // ensures .env is loaded in Vite SSR
	const clientId = process.env.GOOGLE_CLIENT_ID ?? '';
	const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? '';
	return {
		clientId,
		clientSecret,
		configured: Boolean(clientId && clientSecret)
	};
}

function signPayload(dataB64: string): string {
	return createHmac('sha256', getAuthSecret()).update(dataB64).digest('base64url');
}

export function createSessionToken(user: SessionUser): string {
	const payload: SessionPayload = {
		user,
		exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
	};
	const dataB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
	const sig = signPayload(dataB64);
	return `${dataB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
	if (!token) return null;
	const parts = token.split('.');
	if (parts.length !== 2) return null;

	const [dataB64, sig] = parts;
	const expectedSig = signPayload(dataB64);
	const a = Buffer.from(sig);
	const b = Buffer.from(expectedSig);
	if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

	try {
		const parsed = JSON.parse(Buffer.from(dataB64, 'base64url').toString('utf-8')) as SessionPayload;
		if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
		return parsed.user;
	} catch {
		return null;
	}
}

export function setSessionCookie(cookies: Cookies, user: SessionUser, isSecure: boolean): void {
	const token = createSessionToken(user);
	cookies.set(SESSION_COOKIE_NAME, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: isSecure,
		maxAge: SESSION_TTL_SECONDS
	});
}

export function clearSessionCookie(cookies: Cookies): void {
	cookies.delete(SESSION_COOKIE_NAME, { path: '/' });
}

interface UserRow extends RowDataPacket {
	id: number;
	email: string;
	name: string;
	avatar_url: string | null;
	role: 'USER' | 'ADMIN';
}

export async function upsertGoogleUser(profile: {
	sub: string;
	email: string;
	name: string;
	picture?: string;
}): Promise<SessionUser> {
	const pool = getMysqlPool();
	if (!pool) {
		return {
			id: 0,
			email: profile.email,
			name: profile.name,
			avatarUrl: profile.picture ?? null,
			role: 'USER'
		};
	}

	await pool.execute<ResultSetHeader>(
		`INSERT INTO users (google_sub, email, name, avatar_url, role, last_login_at)
		 VALUES (?, ?, ?, ?, 'USER', NOW())
		 ON DUPLICATE KEY UPDATE
		 email = VALUES(email),
		 name = VALUES(name),
		 avatar_url = VALUES(avatar_url),
		 last_login_at = NOW()`,
		[profile.sub, profile.email, profile.name, profile.picture ?? null]
	);

	const [rows] = await pool.execute<UserRow[]>(
		`SELECT id, email, name, avatar_url, role FROM users WHERE google_sub = ? LIMIT 1`,
		[profile.sub]
	);
	const row = rows[0];
	return {
		id: row.id,
		email: row.email,
		name: row.name,
		avatarUrl: row.avatar_url,
		role: row.role
	};
}
