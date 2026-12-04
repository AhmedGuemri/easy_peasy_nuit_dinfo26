import type { ItemDef } from '../engine/types';

/**
 * Inventory items. The key is the item id used by `giveItem` / `hasItem`.
 * Example: key: { name: 'Clé en laiton', description: 'Une petite clé ancienne.', color: '#d9a45b' }
 */
export const items: Record<string, ItemDef> = {
  capsule_moustiques: {
    name: 'Capsule de moustiques',
    description: 'Des moustiques vaccinateurs, prêts à piquer pour la bonne cause.',
    color: '#5fe8ff',
  },
};
