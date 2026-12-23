import { useCallback, useMemo, useState } from 'react';
import type { Pokemon } from '../types/pokemon';
import {
  exportAccountToJson,
  inventoryEntryKey,
  normalizeUsernameKey,
  readAccountsMap,
  readActiveUserKey,
  validateAccountData,
  writeAccountsMap,
  writeActiveUserKey,
  type AccountData,
  type AccountsMap,
  type CollectedPokemon,
} from '../utils/accountStore';
import {
  buildGachaPools,
  GACHA_PULL_COST,
  rollSingleGacha,
  type GachaRarity,
} from '../utils/gachaLogic';

export interface GachaPullItem {
  pokemon: Pokemon;
  rarity: GachaRarity;
  shiny: boolean;
  isDuplicate: boolean;
  refundPesos: number;
}

export interface GachaPullOutcome {
  pulls: GachaPullItem[];
  totalCost: number;
  totalRefund: number;
  netSpent: number;
  remainingPesos: number;
}

export function useAccount() {
  const [accounts, setAccounts] = useState<AccountsMap>(() => readAccountsMap());
  const [activeKey, setActiveKey] = useState<string | null>(() => {
    const savedKey = readActiveUserKey();
    if (!savedKey) return null;
    const savedAccounts = readAccountsMap();
    return savedAccounts[savedKey] ? savedKey : null;
  });

  const activeAccount: AccountData | null = useMemo(() => {
    if (!activeKey) return null;
    return accounts[activeKey] ?? null;
  }, [accounts, activeKey]);

  const accountList: AccountData[] = useMemo(() => {
    return Object.values(accounts).sort((a, b) =>
      a.username.localeCompare(b.username, 'es', { sensitivity: 'base' })
    );
  }, [accounts]);

  /** Crea una cuenta nueva si no existe o cambia a la existente con ese nombre. */
  const loginOrCreateUser = useCallback((rawUsername: string): boolean => {
    const trimmed = rawUsername.trim();
    if (!trimmed) return false;

    const key = normalizeUsernameKey(trimmed);
    const currentAccounts = readAccountsMap();
    const existing = currentAccounts[key];

    const updatedAccounts: AccountsMap = existing
      ? currentAccounts
      : {
          ...currentAccounts,
          [key]: {
            version: 1,
            username: trimmed,
            pesos: 0,
            inventory: [],
          },
        };

    if (!existing) {
      writeAccountsMap(updatedAccounts);
    }
    writeActiveUserKey(key);
    setAccounts(updatedAccounts);
    setActiveKey(key);
    return true;
  }, []);

  /** Cambia directamente a una cuenta ya guardada por su clave o nombre. */
  const switchAccount = useCallback((usernameOrKey: string): boolean => {
    const key = normalizeUsernameKey(usernameOrKey);
    const currentAccounts = readAccountsMap();
    if (!currentAccounts[key]) return false;
    writeActiveUserKey(key);
    setAccounts(currentAccounts);
    setActiveKey(key);
    return true;
  }, []);

  /** Suma pesos al usuario activo y persiste en localStorage. */
  const addPesos = useCallback(
    (amount: number): void => {
      const cleanAmount = Math.floor(amount);
      if (cleanAmount <= 0 || !activeKey) return;

      const currentAccounts = readAccountsMap();
      const target = currentAccounts[activeKey];
      if (!target) return;

      const updatedAccount: AccountData = {
        ...target,
        pesos: target.pesos + cleanAmount,
      };
      const nextAccounts: AccountsMap = {
        ...currentAccounts,
        [activeKey]: updatedAccount,
      };

      writeAccountsMap(nextAccounts);
      setAccounts(nextAccounts);
    },
    [activeKey]
  );

  /**
   * Operación atómica de Gacha: verifica pesos suficientes, descuenta el costo,
   * ejecuta 1 o 6 tiradas, guarda los nuevos en el inventario, devuelve +1 peso por repetido
   * y persiste en localStorage.
   */
  const spendAndPull = useCallback(
    (count: 1 | 6, pokemonList: Pokemon[]): GachaPullOutcome | null => {
      if (!activeKey || pokemonList.length === 0) return null;

      const totalCost = count * GACHA_PULL_COST;
      const currentAccounts = readAccountsMap();
      const target = currentAccounts[activeKey];
      if (!target || target.pesos < totalCost) return null;

      const pools = buildGachaPools(pokemonList);
      const nextInventory: CollectedPokemon[] = [...target.inventory];
      const ownedSet = new Set<string>(
        nextInventory.map((item) => inventoryEntryKey(item.id, item.shiny))
      );

      let totalRefund = 0;
      const pulls: GachaPullItem[] = [];
      const nowIso = new Date().toISOString();

      for (let i = 0; i < count; i++) {
        const rolled = rollSingleGacha(pools, pokemonList);
        const key = inventoryEntryKey(rolled.pokemon.id, rolled.shiny);
        const isDuplicate = ownedSet.has(key);

        if (isDuplicate) {
          totalRefund += 1;
        } else {
          ownedSet.add(key);
          nextInventory.push({
            id: rolled.pokemon.id,
            shiny: rolled.shiny,
            obtainedAt: nowIso,
          });
        }

        pulls.push({
          pokemon: rolled.pokemon,
          rarity: rolled.rarity,
          shiny: rolled.shiny,
          isDuplicate,
          refundPesos: isDuplicate ? 1 : 0,
        });
      }

      const remainingPesos = target.pesos - totalCost + totalRefund;
      const updatedAccount: AccountData = {
        ...target,
        pesos: remainingPesos,
        inventory: nextInventory,
      };
      const nextAccounts: AccountsMap = {
        ...currentAccounts,
        [activeKey]: updatedAccount,
      };

      writeAccountsMap(nextAccounts);
      setAccounts(nextAccounts);

      return {
        pulls,
        totalCost,
        totalRefund,
        netSpent: totalCost - totalRefund,
        remainingPesos,
      };
    },
    [activeKey]
  );

  /** Exporta la cuenta activa como archivo JSON descargable. */
  const exportActiveAccount = useCallback((): boolean => {
    if (!activeAccount) return false;
    exportAccountToJson(activeAccount);
    return true;
  }, [activeAccount]);

  /** Importa y valida un archivo JSON de cuenta, lo guarda y activa ese usuario. */
  const importAccountFromText = useCallback(
    (jsonText: string): { ok: true; username: string } | { ok: false; error: string } => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonText);
      } catch {
        return { ok: false, error: 'El archivo no tiene un formato JSON válido.' };
      }

      const validated = validateAccountData(parsed);
      if (!validated.ok) {
        return { ok: false, error: validated.error };
      }

      const importedAccount = validated.data;
      const key = normalizeUsernameKey(importedAccount.username);
      const currentAccounts = readAccountsMap();
      const nextAccounts: AccountsMap = {
        ...currentAccounts,
        [key]: importedAccount,
      };

      writeAccountsMap(nextAccounts);
      writeActiveUserKey(key);
      setAccounts(nextAccounts);
      setActiveKey(key);

      return { ok: true, username: importedAccount.username };
    },
    []
  );

  return {
    activeAccount,
    activeKey,
    accountList,
    loginOrCreateUser,
    switchAccount,
    addPesos,
    spendAndPull,
    exportActiveAccount,
    importAccountFromText,
  };
}
