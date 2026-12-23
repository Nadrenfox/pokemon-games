export const ACCOUNTS_STORAGE_KEY = 'pokemon-games-accounts';
export const ACTIVE_USER_STORAGE_KEY = 'pokemon-games-active-user';

export interface CollectedPokemon {
  id: number;
  shiny: boolean;
  obtainedAt: string; // Fecha ISO
}

export interface AccountData {
  version: 1;
  username: string; // Nombre tal como lo escribió el usuario
  pesos: number;
  sparkPoints: number;
  inventory: CollectedPokemon[]; // Pares únicos (id, shiny)
}

export type AccountsMap = Record<string, AccountData>;

/** Clave normalizada para indexar cuentas sin duplicados por mayúsculas o espacios. */
export function normalizeUsernameKey(username: string): string {
  return username.trim().toLowerCase();
}

/** Construye una clave única para el par (id, shiny). */
export function inventoryEntryKey(id: number, shiny: boolean): string {
  return `${id}:${shiny ? 1 : 0}`;
}

function isValidCollectedPokemon(entry: unknown): entry is CollectedPokemon {
  if (!entry || typeof entry !== 'object') return false;
  const item = entry as Record<string, unknown>;
  return (
    typeof item.id === 'number' &&
    Number.isInteger(item.id) &&
    item.id > 0 &&
    typeof item.shiny === 'boolean' &&
    typeof item.obtainedAt === 'string' &&
    item.obtainedAt.trim().length > 0
  );
}

/** Limpia un inventario eliminando posibles pares (id, shiny) repetidos. */
function deduplicateInventory(items: CollectedPokemon[]): CollectedPokemon[] {
  const seen = new Set<string>();
  const result: CollectedPokemon[] = [];
  for (const item of items) {
    const key = inventoryEntryKey(item.id, item.shiny);
    if (!seen.has(key)) {
      seen.add(key);
      result.push({
        id: item.id,
        shiny: item.shiny,
        obtainedAt: item.obtainedAt,
      });
    }
  }
  return result;
}

/** Valida y normaliza un objeto desconocido como AccountData. */
export function validateAccountData(raw: unknown): {
  ok: true;
  data: AccountData;
} | {
  ok: false;
  error: string;
} {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'El archivo JSON no contiene un objeto de cuenta válido.' };
  }

  const obj = raw as Record<string, unknown>;

  if (obj.version !== undefined && obj.version !== 1) {
    return { ok: false, error: 'Versión de cuenta no compatible.' };
  }

  if (typeof obj.username !== 'string' || obj.username.trim().length === 0) {
    return { ok: false, error: 'El campo "username" debe ser un texto no vacío.' };
  }

  if (typeof obj.pesos !== 'number' || !Number.isFinite(obj.pesos) || obj.pesos < 0) {
    return { ok: false, error: 'El campo "pesos" debe ser un número mayor o igual a 0.' };
  }

  if (
    obj.sparkPoints !== undefined &&
    (typeof obj.sparkPoints !== 'number' || !Number.isFinite(obj.sparkPoints) || obj.sparkPoints < 0)
  ) {
    return { ok: false, error: 'El campo "sparkPoints" debe ser un número mayor o igual a 0.' };
  }

  if (!Array.isArray(obj.inventory) || !obj.inventory.every(isValidCollectedPokemon)) {
    return {
      ok: false,
      error: 'El campo "inventory" debe ser un arreglo válido de Pokémon obtenidos.',
    };
  }

  return {
    ok: true,
    data: {
      version: 1,
      username: obj.username.trim(),
      pesos: Math.floor(obj.pesos),
      sparkPoints: obj.sparkPoints === undefined ? 0 : Math.floor(obj.sparkPoints),
      inventory: deduplicateInventory(obj.inventory),
    },
  };
}

/** Lee el mapa completo de cuentas guardadas en localStorage. */
export function readAccountsMap(): AccountsMap {
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};

    const clean: AccountsMap = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      const checked = validateAccountData(value);
      if (checked.ok) {
        const normalizedKey = normalizeUsernameKey(checked.data.username) || key;
        clean[normalizedKey] = checked.data;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

/** Guarda el mapa completo de cuentas en localStorage. */
export function writeAccountsMap(accounts: AccountsMap): void {
  try {
    window.localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

/** Lee la clave del usuario activo desde localStorage. */
export function readActiveUserKey(): string | null {
  try {
    const raw = window.localStorage.getItem(ACTIVE_USER_STORAGE_KEY);
    if (!raw || raw.trim().length === 0) return null;
    return normalizeUsernameKey(raw);
  } catch {
    return null;
  }
}

/** Guarda o limpia el usuario activo en localStorage. */
export function writeActiveUserKey(userKey: string | null): void {
  try {
    if (userKey === null) {
      window.localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ACTIVE_USER_STORAGE_KEY, userKey);
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
}

/** Descarga un archivo JSON con los datos de la cuenta indicada. */
export function exportAccountToJson(account: AccountData): void {
  const safeBaseName =
    account.username
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_') || 'cuenta';
  const filename = `${safeBaseName}-pokemon-games.json`;
  const payload = JSON.stringify(account, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
