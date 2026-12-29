import type { RowDataPacket } from 'mysql2/promise';
import { getMysqlPool } from '$lib/server/db/mysql';
import { REDIS_SCHEMA_VERSION, type DeliveryEvent, type RewardType } from '$lib/contracts/redis';
import { publishDeliveryEvent } from '$lib/server/redis';

export interface ServerNodeItem {
	id: string;
	title: string;
	description: string;
	image: string;
	playersOnline: number;
	maxPlayers: number;
	tps: number;
	status: 'ONLINE' | 'OFFLINE';
}

export interface NewsItem {
	slug: string;
	title: string;
	description: string;
	image: string;
	featured: boolean;
}

export interface ProductItem {
	slug: string;
	title: string;
	badge: string | null;
	badgeColor: string;
	priceCents: number;
	priceLabel: string;
	rewardType: RewardType;
	targetServer: string;
	commands: string[];
	image: string;
}

export interface RecentOrderItem {
	order_id: string;
	event_id: string;
	player_uuid: string;
	player_name: string;
	target_server: string;
	reward_type: RewardType;
	commands: string[];
	status: 'PAID_QUEUED' | 'DELIVERED' | 'FAILED';
	created_at: string;
}

interface ServerNodeRow extends RowDataPacket {
	server_id: string;
	server_name: string;
	description: string;
	image_path: string;
	online_players: number;
	max_players: number;
	tps: number;
	status: 'ONLINE' | 'OFFLINE';
}

interface NewsRow extends RowDataPacket {
	slug: string;
	title: string;
	description: string;
	image_path: string;
	featured: number;
}

interface ProductRow extends RowDataPacket {
	slug: string;
	title: string;
	badge: string | null;
	badge_color: string;
	price_cents: number;
	reward_type: RewardType;
	target_server: string;
	commands_json: string | string[];
	image_path: string;
}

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

function requirePool() {
	const pool = getMysqlPool();
	if (!pool) {
		throw new Error(
			'MySQL is not configured. Set MYSQL_HOST, MYSQL_DATABASE, MYSQL_USER, and MYSQL_PASSWORD in apps/web/.env'
		);
	}
	return pool;
}

export async function getServerNodes(): Promise<ServerNodeItem[]> {
	const pool = requirePool();
	const [rows] = await pool.execute<ServerNodeRow[]>(
		`SELECT server_id, server_name, description, image_path, online_players, max_players, tps, status
		 FROM server_nodes ORDER BY FIELD(server_id, 'lobby', 'survival', 'bounty'), server_id ASC`
	);
	return rows.map((r) => ({
		id: r.server_id,
		title: r.server_name,
		description: r.description,
		image: r.image_path,
		playersOnline: Number(r.online_players),
		maxPlayers: Number(r.max_players),
		tps: Number(r.tps),
		status: r.status
	}));
}

export async function getNewsPosts(): Promise<NewsItem[]> {
	const pool = requirePool();
	const [rows] = await pool.execute<NewsRow[]>(
		`SELECT slug, title, description, image_path, featured FROM news_posts ORDER BY id ASC`
	);
	return rows.map((r) => ({
		slug: r.slug,
		title: r.title,
		description: r.description,
		image: r.image_path,
		featured: Boolean(r.featured)
	}));
}

export async function getProducts(): Promise<ProductItem[]> {
	const pool = requirePool();
	const [rows] = await pool.execute<ProductRow[]>(
		`SELECT slug, title, badge, badge_color, price_cents, reward_type, target_server, commands_json, image_path
		 FROM products WHERE active = 1 ORDER BY id ASC`
	);
	return rows.map((r) => {
		const commands: string[] = Array.isArray(r.commands_json)
			? r.commands_json
			: JSON.parse(r.commands_json);
		return {
			slug: r.slug,
			title: r.title,
			badge: r.badge,
			badgeColor: r.badge_color,
			priceCents: Number(r.price_cents),
			priceLabel: r.price_cents === 0 ? 'FREE' : `$${(r.price_cents / 100).toFixed(2)}`,
			rewardType: r.reward_type,
			targetServer: r.target_server,
			commands,
			image: r.image_path
		};
	});
}

export async function getRecentOrders(limit = 25): Promise<RecentOrderItem[]> {
	const pool = requirePool();
	const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
	const [rows] = await pool.execute<OrderRow[]>(
		`SELECT order_id, event_id, player_uuid, player_name, target_server, reward_type, commands_json, status, created_at
		 FROM orders ORDER BY id DESC LIMIT ?`,
		[safeLimit]
	);
	return rows.map((r) => ({
		order_id: r.order_id,
		event_id: r.event_id,
		player_uuid: r.player_uuid,
		player_name: r.player_name,
		target_server: r.target_server,
		reward_type: r.reward_type,
		commands: Array.isArray(r.commands_json) ? r.commands_json : JSON.parse(r.commands_json),
		status: r.status,
		created_at: new Date(r.created_at).toISOString()
	}));
}

export async function resendOrderDelivery(orderId: string): Promise<{
	found: boolean;
	publishedToRedis: boolean;
	event?: DeliveryEvent;
}> {
	const pool = requirePool();
	const [rows] = await pool.execute<OrderRow[]>(
		`SELECT order_id, event_id, player_uuid, player_name, target_server, reward_type, commands_json, status, created_at
		 FROM orders WHERE order_id = ? LIMIT 1`,
		[orderId]
	);
	if (rows.length === 0) {
		return { found: false, publishedToRedis: false };
	}

	const r = rows[0];
	const event: DeliveryEvent = {
		schema_version: REDIS_SCHEMA_VERSION,
		event_id: `evt_${crypto.randomUUID()}`,
		order_id: r.order_id,
		player_uuid: r.player_uuid,
		player_name: r.player_name,
		target_server: r.target_server,
		reward_type: r.reward_type,
		commands: Array.isArray(r.commands_json) ? r.commands_json : JSON.parse(r.commands_json),
		issued_at: new Date().toISOString()
	};

	const publishedToRedis = await publishDeliveryEvent(event);
	return { found: true, publishedToRedis, event };
}
