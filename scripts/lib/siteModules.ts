/**
 * Loads the site's own modules exactly as the site sees them (through Vite, like
 * scripts/generate-social), so scripts and tests work on the real published data: the
 * composed years with their manual overrides, not the raw generated files.
 */
import { createServer, createServerModuleRunner } from 'vite';
import { projectRoot } from './generated.ts';

export interface SiteModules {
	load<T>(path: string): Promise<T>;
	close(): Promise<void>;
}

export async function siteModules(): Promise<SiteModules> {
	const server = await createServer({
		root: projectRoot,
		configFile: false,
		logLevel: 'error',
		server: { middlewareMode: true, hmr: false, watch: null },
		optimizeDeps: { noDiscovery: true, include: [] }
	});
	const runner = createServerModuleRunner(server.environments.ssr, { hmr: false });
	return {
		load: async <T>(path: string) => (await runner.import(path)) as T,
		close: () => server.close()
	};
}
