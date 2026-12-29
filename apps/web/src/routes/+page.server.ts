import type { PageServerLoad } from './$types';
import { getNewsPosts, getProducts, getServerNodes } from '$lib/server/db/queries';

export const load: PageServerLoad = async () => {
	try {
		const [servers, news, products] = await Promise.all([
			getServerNodes(),
			getNewsPosts(),
			getProducts()
		]);
		return {
			dbConnected: true as const,
			dbError: null as string | null,
			servers,
			news,
			products
		};
	} catch (err) {
		return {
			dbConnected: false as const,
			dbError: err instanceof Error ? err.message : 'Failed to connect to MySQL',
			servers: [],
			news: [],
			products: []
		};
	}
};
