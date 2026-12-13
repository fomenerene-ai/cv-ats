import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './fr.json';
import en from './en.json';
import { lireParametre, ecrireParametre } from '../db/parametres';
import type { Langue } from '../schema';

export const CLE_LANGUE = 'langueInterface';

export function langueNavigateur(): Langue {
  return navigator.language?.toLowerCase().startsWith('en') ? 'en' : 'fr';
}

/** Initialise i18next avec la langue mémorisée, sinon celle du navigateur, sinon le français. */
export async function initI18n(): Promise<typeof i18n> {
  const memorisee = await lireParametre<Langue>(CLE_LANGUE).catch(() => undefined);
  await i18n.use(initReactI18next).init({
    resources: { fr: { translation: fr }, en: { translation: en } },
    lng: memorisee ?? langueNavigateur(),
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    interpolation: { escapeValue: false },
  });
  document.documentElement.lang = i18n.language;
  return i18n;
}

export async function changerLangue(langue: Langue): Promise<void> {
  await i18n.changeLanguage(langue);
  document.documentElement.lang = langue;
  await ecrireParametre(CLE_LANGUE, langue);
}

export default i18n;
