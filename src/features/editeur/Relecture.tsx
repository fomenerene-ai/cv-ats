import { useTranslation } from 'react-i18next';
import { Icone } from '../../app/composants/Icone';
import type { Cv } from '../../schema';
import { controlesCompletude } from '../ats/controles/completude';
import { normaliser } from '../ats/texte';
import { idChamp, type Cible } from '../ats/types';
import { sectionsTriees } from './operations';

type Point = { cible: Cible; titre: string; detail?: string };

export function Relecture({ cv, onAller }: { cv: Cv; onAller: (c: Cible) => void }) {
  const { t } = useTranslation();
  const points: Point[] = [];
  const dejaVu = new Set<string>();
  const controles = controlesCompletude(cv);
  for (const { cible, code } of controles) {
    if (cible.type !== 'coordonnees') continue;
    points.push({
      cible,
      titre: t(`ats.constat.${code}.titre`, { libelle: t(`ats.champs.${cible.champ}`) }),
    });
  }
  const manquantes = new Set(
    controles.filter((c) => c.code === 'date-manquante').map((c) => idChamp(c.cible)),
  );
  for (const s of sectionsTriees(cv)) {
    if (!s.visible) continue;
    for (const it of s.items) {
      const cible = (champ: string, index?: number): Cible => ({
        type: 'section',
        sectionId: s.id,
        itemId: it.id,
        champ,
        index,
      });
      const nom =
        'poste' in it
          ? it.poste
          : 'diplome' in it
            ? it.diplome
            : 'titre' in it
              ? it.titre
              : 'nom' in it
                ? it.nom
                : '';
      const detail = [s.titre, nom].filter(Boolean).join(' · ');
      if ('debut' in it) {
        for (const champ of ['debut', 'fin']) {
          if (manquantes.has(idChamp(cible(champ))))
            points.push({ cible: cible(champ), titre: t(`relecture.${champ}`), detail });
        }
        // Une année seule peut représenter n’importe quel mois de cette année.
        const precision = Math.min(it.debut.length, it.fin.length);
        if (
          !('enCours' in it && it.enCours) &&
          it.debut.slice(0, precision) > it.fin.slice(0, precision)
        )
          points.push({
            cible: cible('fin'),
            titre: t('relecture.inverse'),
            detail: [detail, it.debut, it.fin].join(' · '),
          });
      }
      const verifier = (champ: string, texte: string, index?: number) => {
        const valeur = normaliser(texte).trim().replace(/\s+/g, ' ').replace(/\.$/, '');
        if (!valeur) return;
        const cle = JSON.stringify([champ, valeur]);
        if (dejaVu.has(cle))
          points.push({
            cible: cible(champ, index),
            titre: t('relecture.double'),
            detail: [detail, texte].filter(Boolean).join(' · '),
          });
        dejaVu.add(cle);
      };
      if ('puces' in it) it.puces.forEach((p, i) => verifier('puces', p, i));
      if ('competences' in it) it.competences.forEach((c) => verifier('competences', c));
      if ('poste' in it && it.poste.trim() && it.employeur.trim())
        verifier(
          'poste',
          [it.poste, it.employeur, it.debut, it.enCours ? '' : it.fin].filter(Boolean).join(' · '),
        );
      if ('diplome' in it && it.diplome.trim() && it.etablissement.trim())
        verifier(
          'diplome',
          [it.diplome, it.etablissement, it.debut, it.fin].filter(Boolean).join(' · '),
        );
    }
  }

  return (
    <details className="group mt-2 rounded-xl border border-slate-200 bg-white text-sm">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 hover:bg-slate-50">
        <Icone nom="securite" className="text-accent" />
        <span className="flex-1 font-semibold">{t('relecture.titre')}</span>
        <span
          className={`rounded-lg px-2 py-1 text-xs font-semibold ${points.length ? 'bg-amber-50 text-amber-900' : 'bg-teal-50 text-teal-900'}`}
        >
          {points.length ? t('relecture.points', { count: points.length }) : t('relecture.ok')}
        </span>
        <Icone nom="bas" taille={16} className="group-open:rotate-180" />
      </summary>
      <p className="px-3 py-2 text-slate-600">{t('relecture.aide')}</p>
      <ul className="divide-y divide-slate-100">
        {points.map(({ cible, titre, detail }, index) => (
          <li key={idChamp(cible) + index}>
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-accent-light"
              onClick={() => onAller(cible)}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-accent">{titre}</span>
                {detail && <span className="block text-slate-600">{detail}</span>}
              </span>
              <Icone nom="suite" taille={17} className="text-accent" />
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
