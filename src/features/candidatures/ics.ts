import type { Candidature } from '../../schema';
import { aRelancer } from './rappels';

/** Échappement des valeurs texte (RFC 5545, 3.3.11). */
const echapper = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Plie les lignes à 75 octets UTF-8 sans couper un caractère (RFC 5545, 3.1). */
function plier(ligne: string): string {
  const enc = new TextEncoder();
  const morceaux: string[] = [];
  let courant = '';
  let taille = 0;
  for (const car of ligne) {
    const n = enc.encode(car).length;
    const limite = morceaux.length ? 74 : 75; // la suite commence par une espace
    if (taille + n > limite) {
      morceaux.push(courant);
      courant = '';
      taille = 0;
    }
    courant += car;
    taille += n;
  }
  morceaux.push(courant);
  return morceaux.join('\r\n ');
}

const dateIcs = (jour: string) => jour.replace(/-/g, '');
const lendemain = (jour: string) => {
  const d = new Date(`${jour}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};
const horodatage = (d: Date) =>
  d
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

/**
 * Calendrier des relances : un événement « journée entière » par candidature en attente,
 * avec un rappel à 9 h le jour même. UID stable : réimporter met à jour au lieu de dupliquer.
 */
export function genererIcs(
  liste: Candidature[],
  langue: 'fr' | 'en',
  maintenant = new Date(),
): string {
  const fr = langue === 'fr';
  const l: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CV ATS//Relances//FR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];
  for (const c of liste.filter(aRelancer)) {
    const jour = c.relanceLe ?? '';
    const quoi = [c.poste, c.entreprise].filter(Boolean).join(', ');
    const resume = `${fr ? 'Relancer' : 'Follow up'} : ${quoi}`;
    const details = [
      c.url,
      [c.contact.nom, c.contact.email, c.contact.tel].filter(Boolean).join(' · '),
    ]
      .filter(Boolean)
      .join('\n');
    l.push(
      'BEGIN:VEVENT',
      `UID:${c.id}-relance@cv-ats`,
      `DTSTAMP:${horodatage(maintenant)}`,
      `DTSTART;VALUE=DATE:${dateIcs(jour)}`,
      `DTEND;VALUE=DATE:${dateIcs(lendemain(jour))}`,
      `SUMMARY:${echapper(resume)}`,
    );
    if (details) l.push(`DESCRIPTION:${echapper(details)}`);
    if (c.url) l.push(`URL:${c.url.replace(/[\r\n]/g, '')}`);
    l.push(
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${echapper(resume)}`,
      'TRIGGER;RELATED=START:PT9H',
      'END:VALARM',
      'END:VEVENT',
    );
  }
  l.push('END:VCALENDAR');
  return l.map(plier).join('\r\n') + '\r\n';
}

export function fichierIcs(liste: Candidature[], langue: 'fr' | 'en', nom: string): File {
  return new File([genererIcs(liste, langue)], nom, { type: 'text/calendar;charset=utf-8' });
}
