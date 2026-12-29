import type { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { REDIS_SCHEMA_VERSION, type DeliveryEvent, type RewardType } from '$lib/contracts/redis';
import { getMysqlPool } from '$lib/server/db/mysql';
import { publishDeliveryEvent } from '$lib/server/redis';

export interface PaymentWebhookInput {
	order_id: string;
	player_uuid: string;
	player_name: string;
	target_server: string;
	reward_type: RewardType;
	commands: string[];
}

export interface OrderRecord {
	order_id: string;
	player_name: string;
	target_server: string;
	status: 'PAID_QUEUED' | 'DELIVERED' | 'FAILED';
	event: DeliveryEvent;
	created_at: string;
}

export interface WebhookProcessResult {
	duplicate: boolean;
	persisted: 'mysql' | 'memory';
	publishedToRedis: boolean;
	order: OrderRecord;
}

/**
 * In-memory idempotent ledger for local dev & unit tests without MySQL.
 */
export class OrderLedger {
	private orders = new Map<string, OrderRecord>();

	processWebhook(input: PaymentWebhookInput): Omit<WebhookProcessResult, 'persisted' | 'publishedToRedis'> {
		const existing = this.orders.get(input.order_id);
		if (existing) {
			return { duplicate: true, order: existing };
		}

		const now = new Date().toISOString();
		const event: DeliveryEvent = {
			schema_version: REDIS_SCHEMA_VERSION,
			event_id: `evt_${crypto.randomUUID()}`,
			order_id: input.order_id,
			player_uuid: input.player_uuid,
			player_name: input.player_name,
			target_server: input.target_server,
			reward_type: input.reward_type,
			commands: input.commands,
			issued_at: now
		};

		const record: OrderRecord = {
			order_id: input.order_id,
			player_name: input.player_name,
			target_server: input.target_server,
			status: 'PAID_QUEUED',
			event,
			created_at: now
		};

		this.orders.set(input.order_id, record);
		return { duplicate: false, order: record };
	}

	listOrders(): OrderRecord[] {
		return Array.from(this.orders.values()).reverse();
	}
}

export const defaultLedger = new OrderLedger();

interface OrderRow extends RowDataPacket {
	order_id: string;
	event_id: string;
	player_uuid: string;
	player_name: string;
	target_server: string;
	reward_type: RewardType;
	commands_json: string | string[];
	status: 'PAID_QUEUED' | 'DELIVERED' | 'FAILED';
	created_at: Date;
}

/**
 * Production-ready idempotent order processor:
 * Uses MySQL INSERT IGNORE + UNIQUE(order_id) + Redis mc:delivery when configured,
 * falling back cleanly to in-memory OrderLedger during local dev without DB.
 */
export async function processOrderWebhook(input: PaymentWebhookInput): Promise<WebhookProcessResult> {
	const pool = getMysqlPool();
	if (!pool) {
		const mem = defaultLedger.processWebhook(input);
		const published = mem.duplicate ? false : await publishDeliveryEvent(mem.order.event);
		return {
			...mem,
			persisted: 'memory',
			publishedToRedis: published
		};
	}

	const now = new Date().toISOString();
	const eventId = `evt_${crypto.randomUUID()}`;
	const [insertResult] = await pool.execute<ResultSetHeader>(
		`INSERT IGNORE INTO orders
		 (order_id, event_id, player_uuid, player_name, target_server, reward_type, commands_json, status)
		 VALUES (?, ?, ?, ?, ?, ?, ?, 'PAID_QUEUED')`,
		[
			input.order_id,
			eventId,
			input.player_uuid,
			input.player_name,
			input.target_server,
			input.reward_type,
			JSON.stringify(input.commands)
		]
	);

	const duplicate = insertResult.affectedRows === 0;
	const [rows] = await pool.execute<OrderRow[]>(
		`SELECT order_id, event_id, player_uuid, player_name, target_server, reward_type, commands_json, status, created_at
		 FROM orders WHERE order_id = ? LIMIT 1`,
		[input.order_id]
	);

	const row = rows[0];
	const commands: string[] = Array.isArray(row.commands_json)
		? row.commands_json
		: JSON.parse(row.commands_json);

	const event: DeliveryEvent = {
		schema_version: REDIS_SCHEMA_VERSION,
		event_id: row.event_id,
		order_id: row.order_id,
		player_uuid: row.player_uuid,
		player_name: row.player_name,
		target_server: row.target_server,
		reward_type: row.reward_type,
		commands,
		issued_at: row.created_at ? new Date(row.created_at).toISOString() : now
	};

	const publishedToRedis = duplicate ? false : await publishDeliveryEvent(event);

	return {
		duplicate,
		persisted: 'mysql',
		publishedToRedis,
		order: {
			order_id: row.order_id,
			player_name: row.player_name,
			target_server: row.target_server,
			status: row.status,
			event,
			created_at: event.issued_at
		}
	};
}
