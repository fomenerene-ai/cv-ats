import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { db } from '../../../db/db';
import type { Cv } from '../../../schema';
import { Dialogue } from '../../ia/Dialogue';
import { champ } from '../../editeur/champs/styles';
import { estMotVide, jetons, normaliser } from '../texte';

type Exemple = { id: string; origine: string; texte: string };

export function AssocierExemple({
  cv,
  phrase,
  choix,
  onValider,
  onFermer,
}: {
  cv: Cv;
  phrase: string;
  choix?: string;
  onValider: (v: Exemple) => void;
  onFermer: () => void;
}) {
  const { t } = useTranslation();
  const banque = useLiveQuery(() => db.realisations.toArray(), []);
  const [recherche, chercher] = useState('');
  const [selection, selectionner] = useState(choix);
  const exemples: Exemple[] = [];
  for (const s of cv.sections) {
    if (!s.visible || s.type !== 'experience') continue;
    for (const it of s.items) {
      const titre = [it.poste, it.employeur].filter(Boolean).join(' · ');
      const puces = it.puces.filter((p) => p.trim());
      for (const [i, p] of (puces.length ? puces : [titre]).entries()) {
        if (p.trim())
          exemples.push({
            id: JSON.stringify([s.id, it.id, i, titre, p]),
            origine: puces.length && titre ? titre : s.titre,
            texte: p,
          });
      }
    }
  }
  for (const r of banque ?? [])
    exemples.push({
      id: JSON.stringify([r.id, r.texte]),
      origine: t('banque.titre'),
      texte: r.texte,
    });
  const mots = new Set(
    jetons(phrase)
      .map((j) => j.cle)
      .filter((k) => k.length > 1 && !estMotVide(k) && !/^[0-9]+$/.test(k)),
  );
  const visibles = exemples
    .map((exemple) => {
      const contenu = exemple.origine + ' ' + exemple.texte;
      const communs = new Set(
        jetons(contenu)
          .filter((j) => mots.has(j.cle))
          .map((j) => j.cle),
      );
      return { ...exemple, contenu, score: communs.size };
    })
    .filter((x) => normaliser(x.contenu).includes(normaliser(recherche.trim())))
    .sort((a, b) => b.score - a.score);
  const retenu = visibles.find((x) => x.id === selection);
  return (
    <Dialogue
      titre={t('exemple.titre')}
      icone="banque"
      onFermer={onFermer}
      actions={[
        { libelle: t('banque.annuler'), onClick: onFermer },
        {
          libelle: t('exemple.valider'),
          principal: true,
          desactive: !retenu,
          onClick: () => {
            if (retenu) onValider({ id: retenu.id, origine: retenu.origine, texte: retenu.texte });
          },
        },
      ]}
    >
      <blockquote className="rounded-xl bg-accent-light p-3 font-medium text-blue-950">
        {phrase}
      </blockquote>
      <p className="text-slate-600">{t('exemple.aide')}</p>
      <label className="block font-medium">
        {t('exemple.chercher')}
        <input
          type="search"
          className={champ + ' mt-1'}
          value={recherche}
          onChange={(e) => chercher(e.target.value)}
        />
      </label>
      <fieldset className="min-w-0 space-y-2">
        <legend className="sr-only">{t('exemple.titre')}</legend>
        {visibles.map((x) => (
          <label
            key={x.id}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 focus-within:ring-2 focus-within:ring-accent ${selection === x.id ? 'border-accent bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}
          >
            <input
              type="radio"
              name="exemple"
              checked={selection === x.id}
              onChange={() => selectionner(x.id)}
              className="mt-1 size-5 shrink-0 accent-accent"
            />
            <span className="min-w-0 wrap-anywhere">
              <span className="mb-1 block font-semibold text-slate-700">{x.origine}</span>
              {x.texte}
            </span>
          </label>
        ))}
      </fieldset>
      {!visibles.length && (
        <p role="status">
          {t(!banque ? 'exemple.chargement' : exemples.length ? 'exemple.vide' : 'exemple.absent')}
        </p>
      )}
    </Dialogue>
  );
}
