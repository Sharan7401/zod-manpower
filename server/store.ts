import fs from 'fs';
import path from 'path';
import { DatabaseState, RolePersona } from '../shared/types.js';
import { createInitialState } from './seed.js';

const STATE_FILE = path.join('/tmp', 'zod-manpower-state.json');

let memoryCache: DatabaseState | null = null;

export function getDb(): DatabaseState {
  if (memoryCache) return memoryCache;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf-8');
      memoryCache = JSON.parse(raw) as DatabaseState;
      return memoryCache;
    }
  } catch {
    // Fallback to fresh seed if /tmp file is corrupt or unreadable
  }
  memoryCache = createInitialState();
  saveDb(memoryCache);
  return memoryCache;
}

export function saveDb(state: DatabaseState): void {
  memoryCache = state;
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(state), 'utf-8');
  } catch {
    // Ignore write errors in read-only edge cases; memoryCache still holds state
  }
}

export function resetDb(): DatabaseState {
  const fresh = createInitialState();
  saveDb(fresh);
  return fresh;
}

export function logAudit(
  db: DatabaseState,
  user: RolePersona | undefined,
  action: string,
  module: string,
  recordId: string,
  oldValue: string,
  newValue: string
): void {
  const now = new Date();
  const ts = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const id = `AUD-${String(db.auditLogs.length + 1).padStart(3, '0')}`;
  db.auditLogs.unshift({
    id,
    timestamp: ts,
    userName: user?.name || 'System',
    userRole: user?.roleTitle || 'Super Admin',
    action,
    module,
    recordId,
    oldValue,
    newValue,
  });
}
