/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	theme: {
		extend: {
			colors: {
				strava: {
					orange: '#FC4C02',
					black: '#141414',
					gray: '#767676',
					light: '#F5F5F5'
				}
			}
		}
	},
	plugins: []
};
