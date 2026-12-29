export const REDIS_SCHEMA_VERSION = 1 as const;

export const REDIS_CHANNELS = {
	DELIVERY: 'mc:delivery',
	DELIVERY_ACK: 'mc:delivery:ack',
	HEARTBEAT: 'mc:heartbeat'
} as const;

export type RewardType = 'RANK' | 'ITEM' | 'CURRENCY';

export interface DeliveryEvent {
	schema_version: typeof REDIS_SCHEMA_VERSION;
	event_id: string;
	order_id: string;
	player_uuid: string;
	player_name: string;
	target_server: string;
	reward_type: RewardType;
	commands: string[];
	issued_at: string;
}

export interface DeliveryAck {
	schema_version: typeof REDIS_SCHEMA_VERSION;
	event_id: string;
	order_id: string;
	server_id: string;
	status: 'DELIVERED' | 'FAILED';
	message: string;
	processed_at: string;
}

export interface ServerHeartbeat {
	schema_version: typeof REDIS_SCHEMA_VERSION;
	server_id: string;
	server_name: string;
	online_players: number;
	max_players: number;
	tps: number;
	status: 'ONLINE' | 'OFFLINE';
	timestamp: string;
}
