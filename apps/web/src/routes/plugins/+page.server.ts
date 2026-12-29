import type { PageServerLoad } from './$types';
import { getProducts, getServerNodes } from '$lib/server/db/queries';

export const load: PageServerLoad = async () => {
	try {
		const [products, servers] = await Promise.all([getProducts(), getServerNodes()]);
		return {
			dbConnected: true as const,
			dbError: null as string | null,
			products,
			servers
		};
	} catch (err) {
		return {
			dbConnected: false as const,
			dbError: err instanceof Error ? err.message : 'Failed to connect to MySQL',
			products: [],
			servers: []
		};
	}
};
