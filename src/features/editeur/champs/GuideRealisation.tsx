import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialogue } from '../../ia/Dialogue';
import { champ, etiquette } from './styles';
import { useIdChamp } from './contexte';

export function GuideRealisation({
  onFermer,
  onAjouter,
}: {
  onFermer: () => void;
  onAjouter: (texte: string) => void;
}) {
  const { t } = useTranslation();
  const prefixe = useIdChamp('guide');
  const [saisie, modifier] = useState({ contexte: '', action: '', resultat: '', source: '' });
  const segments = [saisie.action, saisie.contexte, saisie.resultat]
    .map((s) => s.trim())
    .filter(Boolean);
  const texte = segments
    .map((s, i) => (i === segments.length - 1 || /[.!?]$/.test(s) ? s : s + '.'))
    .join(' ');
  const chiffre = /\d/.test(saisie.resultat);
  const manque = chiffre && !saisie.source.trim();
  return (
    <Dialogue
      titre={t('guide.titre')}
      icone="contenu"
      onFermer={onFermer}
      actions={[
        { libelle: t('banque.annuler'), onClick: onFermer },
        {
          libelle: t('guide.ajouter'),
          principal: true,
          desactive: !saisie.action.trim() || manque || texte.length > 1000,
          onClick: () => onAjouter(texte),
        },
      ]}
    >
      <p className="text-slate-600">{t('guide.aide')}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['contexte', 'action', 'resultat', 'source'] as const).map((champGuide, i) => {
          const id = prefixe + '-' + champGuide;
          return (
            <div key={id} className="min-w-0">
              <label htmlFor={id} className={etiquette + ' flex items-center gap-2'}>
                <span
                  aria-hidden
                  className="grid size-6 place-items-center rounded-lg bg-accent-light text-xs font-bold text-accent"
                >
                  {i + 1}
                </span>
                {t(`guide.${champGuide}`)}
              </label>
              <textarea
                id={id}
                rows={1}
                maxLength={1000}
                autoComplete="off"
                className={champ + ' block field-sizing-content max-h-36'}
                value={saisie[champGuide]}
                required={champGuide === 'action' || (champGuide === 'source' && chiffre)}
                aria-describedby={id + '-aide'}
                onChange={(e) => modifier({ ...saisie, [champGuide]: e.target.value })}
              />
              <p id={id + '-aide'} className="text-xs leading-5 text-slate-600">
                {t(`guide.${champGuide}Aide`)}
              </p>
            </div>
          );
        })}
      </div>
      <div className="rounded-xl bg-blue-50 p-3 text-blue-950">
        <div className="mb-1 flex justify-between gap-2 font-semibold">
          <h3>{t('guide.apercu')}</h3>
          <span className="tabular-nums">{texte.length}/1000</span>
        </div>
        <p className="wrap-anywhere">{texte || t('guide.vide')}</p>
      </div>
      <p role="status" className="font-medium text-amber-900 empty:hidden">
        {texte.length > 1000 ? t('guide.long') : manque ? t('guide.manque') : ''}
      </p>
    </Dialogue>
  );
}
