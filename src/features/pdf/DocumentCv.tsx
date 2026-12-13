import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { FormatCv } from '../../schema';
import type { ContenuCv } from './contenu';
import { SEPARATEUR } from './contenu';
import { FAMILLES } from './polices';
import type { Reglages } from './reglages';

const MM = 72 / 25.4;

interface Props {
  contenu: ContenuCv;
  format: FormatCv;
  reglages: Reglages;
  langue: 'fr' | 'en';
}

/** Variation visuelle des modèles. La structure, donc l'ordre de lecture, est commune. */
const MODELES = {
  classique: { nomEnAccent: false, filet: true, espace: 1, titreSection: 1.25 },
  moderne: { nomEnAccent: true, filet: false, espace: 1, titreSection: 1.3 },
  compact: { nomEnAccent: false, filet: true, espace: 0.75, titreSection: 1.15 },
} as const;

function creerStyles(format: FormatCv, r: Reglages) {
  const m = MODELES[format.modele];
  const t = r.taillePolice;
  const esp = (pt: number) => pt * r.espacement * m.espace;
  return StyleSheet.create({
    page: {
      fontFamily: FAMILLES[format.modele].famille,
      fontSize: t,
      lineHeight: r.interligne,
      padding: format.marges * MM,
      color: '#1A1A1A',
    },
    entete: { flexDirection: 'row', marginBottom: esp(10) },
    enteteTextes: { flexGrow: 1, flexShrink: 1 },
    nom: {
      fontSize: t * 2,
      fontWeight: 'bold',
      lineHeight: 1.15,
      color: m.nomEnAccent ? format.accent : '#111111',
    },
    titre: { fontSize: t * 1.15, marginTop: esp(2) },
    contacts: { marginTop: esp(4) },
    photo: { width: 64, height: 80, objectFit: 'cover', marginLeft: 12 },
    section: { marginTop: esp(10) },
    titreSection: {
      fontSize: t * m.titreSection,
      fontWeight: 'bold',
      color: format.accent,
      paddingBottom: esp(2),
      marginBottom: esp(5),
      ...(m.filet ? { borderBottomWidth: 0.75, borderBottomColor: format.accent } : {}),
    },
    entree: { marginBottom: esp(6) },
    entreeTitre: { fontWeight: 'bold' },
    sousTitre: { color: '#333333' },
    paragraphe: { marginTop: esp(1) },
    puce: { flexDirection: 'row', marginTop: esp(1.5) },
    puceSigne: { width: t * 0.9 },
    puceTexte: { flexGrow: 1, flexShrink: 1 },
    ligne: { marginBottom: esp(2) },
  });
}

/**
 * Document PDF du CV : une colonne, aucun élément fixe (pas d'en-tête ni de pied de page),
 * aucun tableau, aucune icône. Le texte reste sélectionnable.
 */
export function DocumentCv({ contenu, format, reglages, langue }: Props) {
  const s = creerStyles(format, reglages);
  return (
    <Document
      title={[contenu.nom, contenu.titre].filter(Boolean).join(' - ') || 'CV'}
      author={contenu.nom || undefined}
      creator="CV ATS"
      producer="CV ATS"
      language={langue}
    >
      <Page size={format.page === 'Letter' ? 'LETTER' : 'A4'} style={s.page}>
        <View style={s.entete}>
          <View style={s.enteteTextes}>
            {contenu.nom ? <Text style={s.nom}>{contenu.nom}</Text> : null}
            {contenu.titre ? <Text style={s.titre}>{contenu.titre}</Text> : null}
            {contenu.contacts.length ? (
              <Text style={s.contacts}>{contenu.contacts.join(SEPARATEUR)}</Text>
            ) : null}
          </View>
          {contenu.photo ? <Image style={s.photo} src={contenu.photo} /> : null}
        </View>

        {contenu.sections.map((section) => (
          <View key={section.id} style={s.section}>
            <Text style={s.titreSection} minPresenceAhead={40}>
              {section.titre}
            </Text>
            {section.entrees.map((e, i) => (
              <View key={i} style={e.ligne && !e.titre ? s.ligne : s.entree} wrap>
                {e.titre ? <Text style={s.entreeTitre}>{e.titre}</Text> : null}
                {e.sousTitre ? <Text style={s.sousTitre}>{e.sousTitre}</Text> : null}
                {e.paragraphe ? <Text style={s.paragraphe}>{e.paragraphe}</Text> : null}
                {e.puces?.map((p, j) => (
                  <View key={j} style={s.puce}>
                    <Text style={s.puceSigne}>•</Text>
                    <Text style={s.puceTexte}>{p}</Text>
                  </View>
                ))}
                {e.ligne ? <Text>{e.ligne}</Text> : null}
              </View>
            ))}
          </View>
        ))}
      </Page>
    </Document>
  );
}
