import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { processOrderWebhook, type PaymentWebhookInput } from '$lib/server/store';

export const POST: RequestHandler = async ({ request }) => {
	let body: Partial<PaymentWebhookInput>;
	try {
		body = await request.json();
	} catch {
		return json({ error: 'Invalid JSON payload' }, { status: 400 });
	}

	if (
		!body.order_id ||
		!body.player_name ||
		!body.player_uuid ||
		!body.target_server ||
		!Array.isArray(body.commands) ||
		body.commands.length === 0
	) {
		return json({ error: 'Missing required order fields' }, { status: 400 });
	}

	const result = await processOrderWebhook({
		order_id: body.order_id,
		player_uuid: body.player_uuid,
		player_name: body.player_name,
		target_server: body.target_server,
		reward_type: body.reward_type ?? 'RANK',
		commands: body.commands
	});

	return json(
		{
			ok: true,
			duplicate: result.duplicate,
			persisted: result.persisted,
			publishedToRedis: result.publishedToRedis,
			order_id: result.order.order_id,
			event: result.order.event
		},
		{ status: result.duplicate ? 200 : 201 }
	);
};
