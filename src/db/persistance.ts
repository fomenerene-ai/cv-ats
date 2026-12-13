/**
 * Demande au navigateur de ne pas purger IndexedDB.
 * Sur iPhone, Safari peut effacer les données d'un site non installé après 7 jours sans visite.
 */
export async function demanderStockagePersistant(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}

export async function stockagePersistant(): Promise<boolean> {
  return (await navigator.storage?.persisted?.()) ?? false;
}
