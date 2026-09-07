import { DatabaseSync } from 'node:sqlite';
import path from 'path';

const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
export const db = new DatabaseSync(dbPath);