import { createApp } from './app.ts';
import { openDb } from './db.ts';

const port = Number(process.env.PORT ?? 5202);
const app = createApp({ db: openDb(process.env.DB_PATH ?? 'daily-feed.db'), adminToken: process.env.ADMIN_TOKEN, ipSalt: process.env.IP_SALT });
app.listen(port, () => console.log(`daily-feed api on :${port}`));
