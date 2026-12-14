import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icone } from './Icone';

type Etat = 'attente' | 'pret' | 'inconnu';

async function verifierAccueil() {
  if (!navigator.serviceWorker || !window.caches) return false;
  const base = new URL(import.meta.env.BASE_URL, location.origin);
  const inscription = await navigator.serviceWorker.ready;
  if (inscription.scope !== base.href || !inscription.active) return false;
  // Workbox ajoute la révision à la clé de cache de la page d’entrée.
  const accueil = await caches.match(new URL('index.html', base), { ignoreSearch: true });
  return accueil?.ok === true;
}

export function EtatHorsLigne() {
  const { t } = useTranslation();
  const [etat, modifier] = useState<Etat>('attente');
  useEffect(() => {
    let actif = true;
    const delai = window.setTimeout(() => modifier('inconnu'), 15000);
    // Une connexion lente peut terminer le premier chargement après ce délai.
    void verifierAccueil()
      .catch(() => false)
      .then((pret) => {
        clearTimeout(delai);
        if (actif) modifier(pret ? 'pret' : 'inconnu');
      });
    return () => {
      actif = false;
      clearTimeout(delai);
    };
  }, []);
  return (
    <div className="mt-3 text-sm leading-5">
      <p
        role="status"
        className={`flex items-start gap-2 font-semibold ${etat === 'pret' ? 'text-teal-800' : 'text-slate-700'}`}
      >
        <Icone
          nom={etat === 'pret' ? 'valider' : 'horloge'}
          taille={17}
          className="mt-0.5 shrink-0"
        />
        {t(`modeLocal.${etat}`)}
      </p>
      {etat === 'pret' && <p className="mt-1 text-slate-600">{t('modeLocal.info')}</p>}
    </div>
  );
}
