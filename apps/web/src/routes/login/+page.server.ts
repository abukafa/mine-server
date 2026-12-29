import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getGoogleConfig } from '$lib/server/auth';

export const load: PageServerLoad = async ({ locals, url }) => {
	const next = url.searchParams.get('next') ?? '/dashboard';
	const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';

	if (locals.user) {
		throw redirect(303, safeNext);
	}

	return {
		next: safeNext,
		error: url.searchParams.get('error'),
		googleConfigured: getGoogleConfig().configured
	};
};
