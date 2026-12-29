import { describe, expect, it } from 'bun:test';
import { createSessionToken, verifySessionToken } from './auth';

describe('Session token signing', () => {
	it('creates and verifies a valid session token and rejects tampering', () => {
		const user = {
			id: 1,
			email: 'player@example.com',
			name: 'PlayerOne',
			avatarUrl: null,
			role: 'USER' as const
		};

		const token = createSessionToken(user);
		const verified = verifySessionToken(token);
		expect(verified).toEqual(user);

		const tampered = `${token}x`;
		expect(verifySessionToken(tampered)).toBeNull();
	});
});
