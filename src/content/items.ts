import type { ItemDef } from '../engine/types';

/**
 * Inventory items. The key is the item id used by `giveItem` / `hasItem`.
 * Example: key: { name: 'Clé en laiton', description: 'Une petite clé ancienne.', color: '#d9a45b' }
 */
export const items: Record<string, ItemDef> = {};
