import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { readFile, existsSync } from 'fs';
import { promisify } from 'util';
import { join } from 'path';

const readFileAsync = promisify(readFile);

export const GET: RequestHandler = async () => {
	try {
		const dataDir = process.env.DATA_DIR || './src/data';
		const activitiesPath = join(dataDir, 'activities', 'activities.json');

		// Check if activities file exists
		if (!existsSync(activitiesPath)) {
			return json({
				activities: [],
				message: 'No activities synced yet. Please run a sync first.'
			});
		}

		// Read activities file
		const fileContent = await readFileAsync(activitiesPath, 'utf-8');
		const activities = JSON.parse(fileContent);

		return json({
			activities: Array.isArray(activities) ? activities : [],
			count: Array.isArray(activities) ? activities.length : 0
		});
	} catch (error) {
		console.error('Failed to load activities:', error);
		return json(
			{
				activities: [],
				error: error instanceof Error ? error.message : 'Failed to load activities'
			},
			{ status: 500 }
		);
	}
};
