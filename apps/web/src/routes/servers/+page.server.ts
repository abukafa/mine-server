import type { PageServerLoad } from './$types';
import { getServerNodes } from '$lib/server/db/queries';

export const load: PageServerLoad = async () => {
	try {
		const servers = await getServerNodes();
		return {
			dbConnected: true as const,
			dbError: null as string | null,
			servers
		};
	} catch (err) {
		return {
			dbConnected: false as const,
			dbError: err instanceof Error ? err.message : 'Failed to connect to MySQL',
			servers: []
		};
	}
};
