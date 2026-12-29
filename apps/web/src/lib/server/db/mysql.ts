import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import mysql, { type Pool } from 'mysql2/promise';

let pool: Pool | null = null;
let envLoaded = false;

function ensureEnvLoaded(): void {
	if (envLoaded || process.env.MYSQL_HOST) {
		envLoaded = true;
		return;
	}
	envLoaded = true;
	const envPath = join(process.cwd(), '.env');
	if (!existsSync(envPath)) return;

	const lines = readFileSync(envPath, 'utf-8').split(/\r?\n/);
	for (const line of lines) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const eqIdx = trimmed.indexOf('=');
		if (eqIdx === -1) continue;
		const key = trimmed.slice(0, eqIdx).trim();
		const val = trimmed.slice(eqIdx + 1).trim();
		if (key && process.env[key] === undefined) {
			process.env[key] = val;
		}
	}
}

export function isMysqlConfigured(): boolean {
	ensureEnvLoaded();
	return Boolean(process.env.MYSQL_HOST && process.env.MYSQL_DATABASE && process.env.MYSQL_USER);
}

export function getMysqlPool(): Pool | null {
	if (!isMysqlConfigured()) return null;
	if (!pool) {
		pool = mysql.createPool({
			host: process.env.MYSQL_HOST,
			port: Number(process.env.MYSQL_PORT ?? 3306),
			database: process.env.MYSQL_DATABASE,
			user: process.env.MYSQL_USER,
			password: process.env.MYSQL_PASSWORD ?? '',
			waitForConnections: true,
			connectionLimit: 10
		});
	}
	return pool;
}
