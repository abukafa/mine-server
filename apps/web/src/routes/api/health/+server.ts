import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { BRAND } from '$lib/config/brand';

export const GET: RequestHandler = async () => {
	return json({
		status: 'ok',
		brand: BRAND.name,
		serverIp: BRAND.serverIp,
		timestamp: new Date().toISOString()
	});
};
