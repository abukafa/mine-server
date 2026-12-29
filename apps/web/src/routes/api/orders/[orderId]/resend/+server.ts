import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { resendOrderDelivery } from '$lib/server/db/queries';

export const POST: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	try {
		const result = await resendOrderDelivery(params.orderId);
		if (!result.found) {
			return json({ error: 'Order not found' }, { status: 404 });
		}
		return json({
			ok: true,
			order_id: params.orderId,
			publishedToRedis: result.publishedToRedis,
			event: result.event
		});
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Failed to resend delivery' },
			{ status: 500 }
		);
	}
};
