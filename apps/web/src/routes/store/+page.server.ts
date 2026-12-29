import type { PageServerLoad } from './$types';
import { getProducts, getRecentOrders, getServerNodes } from '$lib/server/db/queries';

export const load: PageServerLoad = async () => {
	try {
		const [servers, products, orders] = await Promise.all([
			getServerNodes(),
			getProducts(),
			getRecentOrders(10)
		]);
		return {
			dbConnected: true as const,
			dbError: null as string | null,
			servers,
			products,
			orders
		};
	} catch (err) {
		return {
			dbConnected: false as const,
			dbError: err instanceof Error ? err.message : 'Failed to connect to MySQL',
			servers: [],
			products: [],
			orders: []
		};
	}
};
