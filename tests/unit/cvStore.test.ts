import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '../../src/db/db';
import { creerEtEnregistrerCv } from '../../src/db/cvs';
import { DELAI_SAUVEGARDE_MS, useCvStore } from '../../src/store/cvStore';

beforeEach(async () => {
  await db.delete();
  await db.open();
  useCvStore.setState({ cv: null, etat: 'enregistre', erreur: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('sauvegarde automatique', () => {
  it('regroupe les frappes et écrit une seule fois après le délai', async () => {
    const cv = await creerEtEnregistrerCv('Départ', 'fr');
    await useCvStore.getState().charger(cv.id);
    const espion = vi.spyOn(db.cvs, 'put');
    vi.useFakeTimers();

    const { modifier } = useCvStore.getState();
    for (const nom of ['A', 'Ab', 'Abc']) modifier((c) => ({ ...c, nom }));
    expect(useCvStore.getState().etat).toBe('en_attente');
    expect(espion).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(DELAI_SAUVEGARDE_MS + 10);
    vi.useRealTimers();
    await vi.waitFor(() => expect(useCvStore.getState().etat).toBe('enregistre'));

    expect(espion).toHaveBeenCalledTimes(1);
    expect((await db.cvs.get(cv.id))?.nom).toBe('Abc');
  });

  it('vider() écrit immédiatement la modification en attente', async () => {
    const cv = await creerEtEnregistrerCv('Départ', 'fr');
    await useCvStore.getState().charger(cv.id);
    useCvStore.getState().modifier((c) => ({ ...c, nom: 'Immédiat' }));
    await useCvStore.getState().vider();
    expect((await db.cvs.get(cv.id))?.nom).toBe('Immédiat');
  });

  it('met à jour majLe à chaque modification', async () => {
    const cv = await creerEtEnregistrerCv('Départ', 'fr');
    await useCvStore.getState().charger(cv.id);
    useCvStore.getState().modifier((c) => ({ ...c, nom: 'x' }));
    expect((useCvStore.getState().cv?.majLe ?? '') >= cv.majLe).toBe(true);
    await useCvStore.getState().vider();
  });

  it('signale une erreur sans écraser la donnée valide', async () => {
    const cv = await creerEtEnregistrerCv('Départ', 'fr');
    await useCvStore.getState().charger(cv.id);
    useCvStore.getState().modifier((c) => ({ ...c, format: { ...c.format, marges: 99 } }));
    await useCvStore.getState().vider();
    expect(useCvStore.getState().etat).toBe('erreur');
    expect((await db.cvs.get(cv.id))?.format.marges).toBe(18);
  });
});
