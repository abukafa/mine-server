import { describe, expect, it } from 'bun:test';
import { OrderLedger } from './store';
import { REDIS_SCHEMA_VERSION } from '../contracts/redis';

describe('OrderLedger idempotency', () => {
	it('creates a delivery event once and flags duplicate webhooks', () => {
		const ledger = new OrderLedger();
		const payload = {
			order_id: 'ord_test_001',
			player_uuid: '00000000-0000-0000-0000-000000000001',
			player_name: 'Steve',
			target_server: 'survival',
			reward_type: 'RANK' as const,
			commands: ['lp user Steve parent add vip']
		};

		const first = ledger.processWebhook(payload);
		expect(first.duplicate).toBe(false);
		expect(first.order.event.schema_version).toBe(REDIS_SCHEMA_VERSION);
		expect(first.order.event.commands).toEqual(['lp user Steve parent add vip']);

		const second = ledger.processWebhook(payload);
		expect(second.duplicate).toBe(true);
		expect(second.order.event.event_id).toBe(first.order.event.event_id);
		expect(ledger.listOrders().length).toBe(1);
	});
});
