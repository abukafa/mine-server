export const BRAND = {
	name: 'MineServe',
	networkName: 'MINESERVE NETWORK',
	serverIp: 'play.mineserve.net',
	tagline:
		'The All-in-One Multi-Server Platform & Creator Marketplace. Dive into Lobby, Survival, and Custom Gamemodes. Connect now!',
	disclaimer:
		'MineServe Network is a community-run platform and is not affiliated with Mojang Studios or Microsoft.',
	navLinks: [
		{ label: 'SERVERS', href: '/servers' },
		{ label: 'PLUGINS', href: '/plugins' },
		{ label: 'STORE', href: '/store' },
		{ label: 'DOCS', href: '/#features' },
		{ label: 'SUPPORT', href: '/#footer' }
	],
	footerLinks: [
		{ label: 'Servers', href: '/servers' },
		{ label: 'Plugins', href: '/plugins' },
		{ label: 'Store', href: '/store' },
		{ label: 'Dashboard', href: '/dashboard' },
		{ label: 'Terms of Service', href: '/#footer' },
		{ label: 'Privacy Policy', href: '/#footer' },
		{ label: 'Support', href: '/#footer' },
		{ label: 'Community Guidelines', href: '/#footer' }
	]
} as const;

export const FEATURE_ROWS = [
	{
		title: 'VELOCITY PROXY ENGINE',
		description:
			'Seamless multi-server routing with zero lag. Switch between Hub, Survival, and custom gamemodes instantly via proxy network.',
		cta: 'HOW TO CONNECT',
		href: '/servers',
		image: '/assets/mockup/images/feature-velocity-proxy.webp',
		imageSide: 'right' as const
	},
	{
		title: 'THE CREATOR MARKETPLACE',
		description:
			'A dedicated marketplace for players and developers. Buy & sell verified plugins, custom 3D Blockbench models, ranks, and cosmetics.',
		cta: 'EXPLORE PLUGINS',
		href: '/plugins',
		image: '/assets/mockup/images/feature-creator-marketplace.webp',
		imageSide: 'left' as const
	},
	{
		title: 'BOUNTY & ECONOMY SYSTEMS',
		description:
			'Track targets, claim rewards, and build your fortune with our cross-server MySQL & Redis backed economy.',
		cta: 'VIEW WEB STORE',
		href: '/store',
		image: '/assets/mockup/images/feature-bounty-economy.webp',
		imageSide: 'right' as const
	},
	{
		title: 'WEB DASHBOARD & STORE',
		description:
			'Manage your inventory, track marketplace purchases, and buy ranks directly from any device. Fully synced in-game.',
		cta: 'OPEN DASHBOARD',
		href: '/dashboard',
		image: '/assets/mockup/images/feature-web-dashboard.webp',
		imageSide: 'left' as const
	}
];
