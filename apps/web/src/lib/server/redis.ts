import Redis from 'ioredis';
import { REDIS_CHANNELS, type DeliveryEvent } from '$lib/contracts/redis';
import { isMysqlConfigured } from '$lib/server/db/mysql';

let publisher: Redis | null = null;

export function isRedisConfigured(): boolean {
	isMysqlConfigured(); // ensures .env is loaded in Vite SSR dev mode
	return Boolean(process.env.REDIS_URL);
}

export function getRedisPublisher(): Redis | null {
	if (!isRedisConfigured()) return null;
	if (!publisher) {
		publisher = new Redis(process.env.REDIS_URL!, {
			lazyConnect: true,
			maxRetriesPerRequest: 2
		});
	}
	return publisher;
}

export async function publishDeliveryEvent(event: DeliveryEvent): Promise<boolean> {
	const client = getRedisPublisher();
	if (!client) return false;
	await client.publish(REDIS_CHANNELS.DELIVERY, JSON.stringify(event));
	return true;
}
