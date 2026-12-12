import { openAlerts, openGames } from '../lib/alerts.mjs';
import { runAlerts } from './send-alerts.mjs';

export default async () => {
  await runAlerts(openAlerts(), openGames(), undefined, undefined, { liveOnly: true });
  return new Response(null, { status: 204 });
};
