import { Icone } from '../../app/composants/Icone';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { nouvelId, type Cv, type Section } from '../../schema';
import { useCvStore } from '../../store/cvStore';
import { useNavigationStore } from '../../store/navigationStore';
import { boutonIcone, boutonSecondaire, champ, etiquette } from './champs/styles';
import { FormSection } from './formulaires/FormSection';
import {
  ajouterSectionPerso,
  deplacerSection,
  majSection,
  sectionsTriees,
  supprimerSection,
  titreNonStandard,
} from './operations';

export function PanneauSections({ cv }: { cv: Cv }) {
  const { t } = useTranslation();
  const modifier = useCvStore((s) => s.modifier);
  const sections = sectionsTriees(cv);
  // Le rapport d'analyse demande un champ : sa section s'ouvre, au montage (mobile : l'onglet
  // Contenu vient d'apparaître) ou pendant le rendu quand une nouvelle demande arrive.
  const { cible, jeton } = useNavigationStore();
  const [ouvertes, setOuvertes] = useState<Set<string>>(
    () => new Set(cible?.type === 'section' ? [cible.sectionId] : []),
  );
  const [jetonVu, setJetonVu] = useState(jeton);
  if (jeton !== jetonVu) {
    setJetonVu(jeton);
    if (cible?.type === 'section' && !ouvertes.has(cible.sectionId))
      setOuvertes((o) => new Set(o).add(cible.sectionId));
  }
  const capteurs = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      scrollBehavior: 'auto',
    }),
  );
  const titreDe = (id: unknown) => sections.find((s) => s.id === id)?.titre ?? '';
  const position = (id: unknown) => sections.findIndex((s) => s.id === id) + 1;

  const finGlisser = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const de = sections.findIndex((s) => s.id === active.id);
    const vers = sections.findIndex((s) => s.id === over.id);
    modifier((x) => deplacerSection(x, de, vers));
  };

  const basculer = (id: string) =>
    setOuvertes((o) => {
      const n = new Set(o);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="space-y-3">
      <DndContext
        sensors={capteurs}
        collisionDetection={closestCenter}
        onDragEnd={finGlisser}
        accessibility={{
          screenReaderInstructions: { draggable: t('ed.dndInstructions') },
          announcements: {
            onDragStart: ({ active }) => t('ed.dndDebut', { titre: titreDe(active.id) }),
            onDragOver: ({ active, over }) =>
              over
                ? t('ed.dndSur', { titre: titreDe(active.id), position: position(over.id) })
                : '',
            onDragEnd: ({ active, over }) =>
              over
                ? t('ed.dndFin', { titre: titreDe(active.id), position: position(over.id) })
                : '',
            onDragCancel: ({ active }) => t('ed.dndAnnule', { titre: titreDe(active.id) }),
          },
        }}
      >
        <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <ol className="space-y-3">
            {sections.map((s, i) => (
              <CarteSection
                key={s.id}
                cv={cv}
                section={s}
                index={i}
                total={sections.length}
                ouverte={ouvertes.has(s.id)}
                onBasculer={() => basculer(s.id)}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
      <button
        type="button"
        className={boutonSecondaire}
        onClick={() => {
          const titre = window.prompt(t('ed.nomSectionPerso'), t('ed.sectionPersoDefaut'));
          if (!titre?.trim()) return;
          const id = nouvelId('s');
          modifier((x) => ajouterSectionPerso(x, titre.trim().slice(0, 100), id));
          setOuvertes((o) => new Set(o).add(id));
        }}
      >
        {t('ed.ajouterSection')}
      </button>
    </div>
  );
}

interface CarteProps {
  cv: Cv;
  section: Section;
  index: number;
  total: number;
  ouverte: boolean;
  onBasculer: () => void;
}

function CarteSection({ cv, section, index, total, ouverte, onBasculer }: CarteProps) {
  const { t } = useTranslation();
  const modifier = useCvStore((s) => s.modifier);
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });
  const standard = titreNonStandard(section, cv.langue);
  const idCorps = `corps-${section.id}`;
  const nbItems = section.items.length;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`surface ${ouverte ? 'ring-2 ring-blue-200' : ''} ${isDragging ? 'relative z-10 shadow-lg' : ''} ${
        section.visible ? '' : 'border-dashed bg-slate-50'
      }`}
      data-testid="section"
    >
      <div className="flex flex-wrap items-center gap-1 p-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className={`${boutonIcone} cursor-grab touch-none text-lg`}
          aria-label={t('ed.deplacerSection', { titre: section.titre })}
          {...attributes}
          {...listeners}
        >
          ⠿
        </button>
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-2 pr-2 text-left font-semibold hover:bg-slate-50"
          aria-expanded={ouverte}
          aria-controls={idCorps}
          onClick={onBasculer}
        >
          <span className="min-w-0 flex-1">{section.titre || t('ed.sansTitre')}</span>
          <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600">
            {section.visible ? `(${nbItems})` : t('ed.masquee')}
          </span>
          <Icone nom="bas" className={ouverte ? 'rotate-180 text-accent' : 'text-slate-600'} />
        </button>
        <div className="flex w-full items-center gap-1 border-t border-slate-100 pt-1 sm:w-auto sm:border-none sm:pt-0">
          <button
            type="button"
            className={boutonIcone}
            disabled={index === 0}
            aria-label={t('ed.monter', { nom: section.titre })}
            onClick={() => modifier((x) => deplacerSection(x, index, index - 1))}
          >
            ↑
          </button>
          <button
            type="button"
            className={boutonIcone}
            disabled={index === total - 1}
            aria-label={t('ed.descendre', { nom: section.titre })}
            onClick={() => modifier((x) => deplacerSection(x, index, index + 1))}
          >
            ↓
          </button>
          <label className="ml-auto flex items-center justify-center gap-2 px-2 text-sm font-medium text-slate-700">
            <input
              id={`champ-${section.id}-section-visible`}
              type="checkbox"
              className="h-5 w-5 accent-accent"
              checked={section.visible}
              aria-label={t('ed.afficherSection', { titre: section.titre })}
              onChange={(e) =>
                modifier((x) =>
                  majSection(x, section.id, (s) => ({ ...s, visible: e.target.checked })),
                )
              }
            />
            <span>{t('ed.afficher')}</span>
          </label>
        </div>
      </div>
      {ouverte && (
        <div id={idCorps} className="space-y-4 border-t border-slate-200 p-4">
          <div>
            <label htmlFor={`champ-${section.id}-section-titre`} className={etiquette}>
              {t('ed.titreSection')}
            </label>
            <input
              id={`champ-${section.id}-section-titre`}
              className={champ}
              value={section.titre}
              maxLength={100}
              aria-describedby={standard ? `alerte-${section.id}` : undefined}
              onChange={(e) =>
                modifier((x) => majSection(x, section.id, (s) => ({ ...s, titre: e.target.value })))
              }
            />
            {standard && (
              <p id={`alerte-${section.id}`} className="mt-1 text-sm text-amber-800">
                {t('ed.titreNonStandard', { standard })}{' '}
                <button
                  type="button"
                  className="font-semibold underline"
                  onClick={() =>
                    modifier((x) => majSection(x, section.id, (s) => ({ ...s, titre: standard })))
                  }
                >
                  {t('ed.retablir')}
                </button>
              </p>
            )}
          </div>
          <FormSection section={section} />
          {section.type === 'custom' && (
            <button
              type="button"
              className={`${boutonSecondaire} text-red-700`}
              onClick={() => {
                if (window.confirm(t('ed.confirmerSuppression', { nom: section.titre })))
                  modifier((x) => supprimerSection(x, section.id));
              }}
            >
              {t('ed.supprimerSection')}
            </button>
          )}
        </div>
      )}
    </li>
  );
}
