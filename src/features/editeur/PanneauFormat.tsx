import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Cv, FormatCv, Langue } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { champ, etiquette } from './champs/styles';
import { changerLangueCv } from './operations';

/** Teintes sobres, appliquées aux titres seulement. */
const ACCENTS = [
  { valeur: '#1F3A5F', cle: 'marine' },
  { valeur: '#374151', cle: 'anthracite' },
  { valeur: '#1E4D3A', cle: 'sapin' },
  { valeur: '#6B1E2E', cle: 'bordeaux' },
  { valeur: '#000000', cle: 'noir' },
] as const;

function Choix<T extends string>({
  nom,
  label,
  value,
  options,
  onChange,
  aide,
}: {
  nom?: keyof FormatCv;
  label: string;
  value: T;
  options: { valeur: T; libelle: string }[];
  onChange: (v: T) => void;
  aide?: ReactNode;
}) {
  const auto = useId();
  const id = nom ? `champ-format-${nom}` : auto;
  return (
    <div>
      <label htmlFor={id} className={etiquette}>
        {label}
      </label>
      <select
        id={id}
        className={champ}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.valeur} value={o.valeur}>
            {o.libelle}
          </option>
        ))}
      </select>
      {aide ? <p className="mt-1 text-sm text-slate-600">{aide}</p> : null}
    </div>
  );
}

function Curseur({
  nom,
  label,
  value,
  min,
  max,
  pas,
  unite,
  onChange,
}: {
  nom: keyof FormatCv;
  label: string;
  value: number;
  min: number;
  max: number;
  pas: number;
  unite: string;
  onChange: (v: number) => void;
}) {
  const id = `champ-format-${nom}`;
  return (
    <div>
      <label htmlFor={id} className={`${etiquette} flex justify-between`}>
        <span>{label}</span>
        <span className="font-normal text-slate-600">
          {value.toLocaleString(undefined, { maximumFractionDigits: 2 })} {unite}
        </span>
      </label>
      <input
        id={id}
        type="range"
        className="w-full accent-accent"
        min={min}
        max={max}
        step={pas}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export function PanneauFormat({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const modifier = useCvStore((s) => s.modifier);
  const f = cv.format;
  const m = (patch: Partial<FormatCv>) =>
    modifier((x) => ({ ...x, format: { ...x.format, ...patch } }));

  return (
    <div className="space-y-5 rounded-lg bg-white p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-2">
        <Choix<Langue>
          label={t('fmt.langue')}
          value={cv.langue}
          options={[
            { valeur: 'fr', libelle: t('langues.fr') },
            { valeur: 'en', libelle: t('langues.en') },
          ]}
          aide={t('fmt.langueAide')}
          onChange={(l) => modifier((x) => changerLangueCv(x, l))}
        />
        <Choix<FormatCv['modele']>
          nom="modele"
          label={t('fmt.modele')}
          value={f.modele}
          options={(['classique', 'moderne', 'compact'] as const).map((v) => ({
            valeur: v,
            libelle: t(`fmt.modeles.${v}`),
          }))}
          onChange={(modele) => m({ modele })}
        />
        <Choix<FormatCv['convention']>
          nom="convention"
          label={t('fmt.convention')}
          value={f.convention}
          options={[
            { valeur: 'fr', libelle: t('fmt.conventionFr') },
            { valeur: 'en', libelle: t('fmt.conventionEn') },
          ]}
          aide={t('fmt.conventionAide')}
          onChange={(convention) =>
            m(
              convention === 'en'
                ? { convention, photo: false, page: 'Letter', formatDate: 'mois AAAA' }
                : { convention, page: 'A4', formatDate: 'MM/AAAA' },
            )
          }
        />
        <Choix<FormatCv['page']>
          nom="page"
          label={t('fmt.page')}
          value={f.page}
          options={[
            { valeur: 'A4', libelle: 'A4 (210 × 297 mm)' },
            { valeur: 'Letter', libelle: 'Letter (8,5 × 11 in)' },
          ]}
          onChange={(page) => m({ page })}
        />
        <Choix<FormatCv['formatDate']>
          nom="formatDate"
          label={t('fmt.formatDate')}
          value={f.formatDate}
          options={[
            { valeur: 'MM/AAAA', libelle: t('fmt.dates.numerique') },
            { valeur: 'mois AAAA', libelle: t('fmt.dates.mois') },
            { valeur: 'AAAA', libelle: t('fmt.dates.annee') },
          ]}
          aide={t('fmt.formatDateAide')}
          onChange={(formatDate) => m({ formatDate })}
        />
      </div>

      <Curseur
        nom="taillePolice"
        label={t('fmt.taille')}
        value={f.taillePolice}
        min={10}
        max={12}
        pas={0.5}
        unite="pt"
        onChange={(taillePolice) => m({ taillePolice })}
      />
      <Curseur
        nom="marges"
        label={t('fmt.marges')}
        value={f.marges}
        min={10}
        max={30}
        pas={1}
        unite="mm"
        onChange={(marges) => m({ marges })}
      />
      <Curseur
        nom="interligne"
        label={t('fmt.interligne')}
        value={f.interligne}
        min={1}
        max={1.6}
        pas={0.05}
        unite=""
        onChange={(interligne) => m({ interligne })}
      />

      <fieldset id="champ-format-accent" tabIndex={-1}>
        <legend className={etiquette}>{t('fmt.accent')}</legend>
        <div className="flex flex-wrap gap-3">
          {ACCENTS.map((a) => (
            <label key={a.valeur} className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="radio"
                name="accent"
                className="peer sr-only"
                checked={f.accent.toUpperCase() === a.valeur}
                onChange={() => m({ accent: a.valeur })}
              />
              <span
                aria-hidden
                className="h-7 w-7 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-slate-900 peer-focus-visible:outline-2 peer-focus-visible:outline-accent"
                style={{ backgroundColor: a.valeur }}
              />
              {t(`fmt.accents.${a.cle}`)}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-3">
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 accent-accent"
            id="champ-format-unePage"
            checked={f.unePage}
            onChange={(e) => m({ unePage: e.target.checked })}
          />
          <span>
            <span className="block font-medium">{t('fmt.unePage')}</span>
            <span className="block text-sm text-slate-600">{t('fmt.unePageAide')}</span>
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            className="mt-0.5 h-5 w-5 accent-accent"
            id="champ-format-photo"
            checked={f.photo}
            disabled={f.convention === 'en'}
            onChange={(e) => m({ photo: e.target.checked })}
          />
          <span>
            <span className="block font-medium">{t('fmt.photo')}</span>
            <span className="block text-sm text-slate-600">
              {f.convention === 'en' ? t('fmt.photoEn') : t('fmt.photoAide')}
            </span>
          </span>
        </label>
      </div>
    </div>
  );
}
