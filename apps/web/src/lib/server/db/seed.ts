import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import mysql from 'mysql2/promise';

async function seed() {
	const host = process.env.MYSQL_HOST ?? '127.0.0.1';
	const port = Number(process.env.MYSQL_PORT ?? 3306);
	const database = process.env.MYSQL_DATABASE ?? 'mineserve';
	const user = process.env.MYSQL_USER ?? 'root';
	const password = process.env.MYSQL_PASSWORD ?? '';

	if (!password) {
		console.warn('Warning: MYSQL_PASSWORD is empty. Set it in apps/web/.env if MySQL requires a password.');
	}

	const conn = await mysql.createConnection({
		host,
		port,
		user,
		password,
		multipleStatements: true
	});

	await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
	await conn.query(`USE \`${database}\`;`);

	const schemaSql = readFileSync(join(import.meta.dir, 'schema.sql'), 'utf-8');
	await conn.query(schemaSql);

	// 1. Seed Server Nodes
	const serverNodes = [
		[
			'lobby',
			'HUB & LOBBY',
			'The gateway to all server nodes. Features minigames, social hub, cosmetics, and server selector.',
			'/assets/mockup/images/server-hub-lobby.webp',
			0,
			200,
			20.0,
			'ONLINE'
		],
		[
			'survival',
			'SURVIVAL SMP',
			'Vanilla+ survival with economy, player claims, custom biomes, and trade marketplace.',
			'/assets/mockup/images/server-survival-smp.webp',
			0,
			300,
			20.0,
			'ONLINE'
		],
		[
			'bounty',
			'BOUNTY & GTA',
			'Custom gamemode with bounties, factions, custom weapons, vehicles, players, and turf missions.',
			'/assets/mockup/images/server-bounty-gta.webp',
			0,
			150,
			20.0,
			'ONLINE'
		]
	];

	for (const node of serverNodes) {
		await conn.execute(
			`INSERT INTO server_nodes
			 (server_id, server_name, description, image_path, online_players, max_players, tps, status)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?)
			 ON DUPLICATE KEY UPDATE
			 server_name = VALUES(server_name),
			 description = VALUES(description),
			 image_path = VALUES(image_path),
			 max_players = VALUES(max_players)`,
			node
		);
	}

	// 2. Seed Marketplace Products
	const products = [
		[
			'weapons-pack',
			'BLOCKBENCH 3D WEAPONS PACK',
			'HOT',
			'#D94B38',
			1299,
			'ITEM',
			'survival',
			JSON.stringify(['give {player} diamond_sword 1', 'say [MineServe] Delivered Blockbench Weapons Pack to {player}']),
			'/assets/mockup/images/item-weapons-pack.webp'
		],
		[
			'core-bridge',
			'CORE-BRIDGE REDIS PLUGIN (V1.2)',
			'FREE',
			'#52A535',
			0,
			'ITEM',
			'lobby',
			JSON.stringify(['say [MineServe] Unlocked Core-Bridge Starter Kit for {player}']),
			'/assets/mockup/images/item-core-bridge.webp'
		],
		[
			'cosmetics-pets',
			'EXCLUSIVE COSMETICS & PETS',
			'NEW',
			'#E09B2D',
			750,
			'RANK',
			'lobby',
			JSON.stringify(['lp user {player} permission set mineserve.pets.wolf true']),
			'/assets/mockup/images/item-cosmetics-pets.webp'
		],
		[
			'lobby-schematic',
			'LOBBY SPAWN SCHEMATIC MAP',
			'POPULAR',
			'#E09B2D',
			1900,
			'ITEM',
			'survival',
			JSON.stringify(['give {player} emerald 16', 'say [MineServe] Delivered Schematic Token to {player}']),
			'/assets/mockup/images/item-lobby-schematic.webp'
		],
		[
			'bounty-immunity-60m',
			'CHRONOBOUNTY IMMUNITY SHIELD (60M)',
			'NEW',
			'#D94B38',
			499,
			'RANK',
			'survival',
			JSON.stringify(['chronobounty grant-immunity {player} 60m']),
			'/assets/mockup/images/feature-bounty-economy.webp'
		],
		[
			'aether-dash-blade',
			'AETHER RELICS: DASH BLADE',
			'HOT',
			'#8B5CF6',
			999,
			'ITEM',
			'survival',
			JSON.stringify(['aetherrelics give {player} dash_blade {order_id}']),
			'/assets/mockup/images/item-weapons-pack.webp'
		],
		[
			'ecopulse-surge-30m',
			'ECOPULSE 2X XP & HASTE SURGE (30M)',
			'BOOST',
			'#52A535',
			699,
			'ITEM',
			'survival',
			JSON.stringify(['ecopulse surge {player} 30']),
			'/assets/mockup/images/item-core-bridge.webp'
		]
	];

	for (const p of products) {
		await conn.execute(
			`INSERT INTO products
			 (slug, title, badge, badge_color, price_cents, reward_type, target_server, commands_json, image_path)
			 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
			 ON DUPLICATE KEY UPDATE
			 title = VALUES(title),
			 badge = VALUES(badge),
			 badge_color = VALUES(badge_color),
			 price_cents = VALUES(price_cents),
			 reward_type = VALUES(reward_type),
			 target_server = VALUES(target_server),
			 commands_json = VALUES(commands_json),
			 image_path = VALUES(image_path)`,
			p
		);
	}

	// 3. Seed News Posts
	const news = [
		[
			'marketplace-launch',
			'MARKETPLACE LAUNCH: PLUGINS & ASSETS',
			'Buy and sell custom plugins, 3D models, and resource packs.',
			'/assets/mockup/images/news-marketplace.webp',
			0
		],
		[
			'velocity-paper-update',
			'VELOCITY & PAPER 1.21 UPDATE',
			'Sub-second server switching and optimized TPS performance.',
			'/assets/mockup/images/news-velocity-paper.webp',
			1
		],
		[
			'season-1-ranks',
			'SEASON 1 RANKS & COSMETICS',
			'Unlock VIP, custom pets, and exclusive cosmetic tags now.',
			'/assets/mockup/images/news-season-ranks.webp',
			0
		]
	];

	for (const n of news) {
		await conn.execute(
			`INSERT INTO news_posts (slug, title, description, image_path, featured)
			 VALUES (?, ?, ?, ?, ?)
			 ON DUPLICATE KEY UPDATE
			 title = VALUES(title),
			 description = VALUES(description),
			 image_path = VALUES(image_path),
			 featured = VALUES(featured)`,
			n
		);
	}

	console.log(`Seeded database '${database}' successfully (${serverNodes.length} server_nodes, ${products.length} products, ${news.length} news_posts).`);
	await conn.end();
}

seed().catch((err) => {
	console.error('Failed to seed MySQL:', err.message);
	process.exit(1);
});
