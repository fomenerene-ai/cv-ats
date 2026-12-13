import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { FormatCv } from '../../schema';
import { FAMILLES } from '../pdf/polices';
import type { ContenuLettre } from './lettre';

const MM = 72 / 25.4;

/** Lettre au style du CV : même police, même couleur d'accent, mêmes marges. */
export function DocumentLettre({
  l,
  format,
  langue,
}: {
  l: ContenuLettre;
  format: FormatCv;
  langue: 'fr' | 'en';
}) {
  const t = Math.max(format.taillePolice, 10.5);
  const s = StyleSheet.create({
    page: {
      fontFamily: FAMILLES[format.modele].famille,
      fontSize: t,
      lineHeight: Math.max(format.interligne, 1.25),
      padding: Math.max(format.marges, 20) * MM,
      color: '#1A1A1A',
    },
    nom: {
      fontSize: t * 1.6,
      fontWeight: 'bold',
      color: format.modele === 'moderne' ? format.accent : '#111111',
    },
    contacts: { marginTop: 3 },
    lieuDate: { marginTop: 28, textAlign: 'right' },
    objet: { marginTop: 18, fontWeight: 'bold' },
    corps: { marginTop: 18 },
    paragraphe: { marginBottom: 10, textAlign: 'justify' },
    signature: { marginTop: 18 },
  });
  return (
    <Document
      title={l.objet || l.nom}
      author={l.nom || undefined}
      creator="CV ATS"
      producer="CV ATS"
      language={langue}
    >
      <Page size={format.page === 'A4' ? 'A4' : 'LETTER'} style={s.page}>
        {l.nom ? <Text style={s.nom}>{l.nom}</Text> : null}
        {l.contacts.length ? <Text style={s.contacts}>{l.contacts.join(' | ')}</Text> : null}
        <Text style={s.lieuDate}>{l.lieuDate}</Text>
        {l.objet ? <Text style={s.objet}>{l.objet}</Text> : null}
        <View style={s.corps}>
          {l.paragraphes.map((p, i) => (
            <Text key={i} style={s.paragraphe}>
              {p}
            </Text>
          ))}
        </View>
        {l.signature ? <Text style={s.signature}>{l.signature}</Text> : null}
      </Page>
    </Document>
  );
}
