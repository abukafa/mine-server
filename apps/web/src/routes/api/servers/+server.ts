import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getServerNodes } from '$lib/server/db/queries';

export const GET: RequestHandler = async () => {
	try {
		const servers = await getServerNodes();
		return json({
			source: 'mysql',
			servers
		});
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Database connection error' },
			{ status: 503 }
		);
	}
};
