import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { FormatCv } from '../../schema';
import { FAMILLES } from '../pdf/polices';

const MM = 72 / 25.4;

/** Fiche de révision d'entretien, au style du CV. Une question par bloc, jamais coupé. */
export function DocumentEntretien({
  titre,
  texte,
  format,
  langue,
}: {
  titre: string;
  texte: string;
  format: FormatCv;
  langue: 'fr' | 'en';
}) {
  const t = Math.max(format.taillePolice, 10);
  const s = StyleSheet.create({
    page: {
      fontFamily: FAMILLES[format.modele].famille,
      fontSize: t,
      lineHeight: Math.max(format.interligne, 1.25),
      padding: Math.max(format.marges, 18) * MM,
      color: '#1A1A1A',
    },
    titre: { fontSize: t * 1.4, fontWeight: 'bold', marginBottom: 14, color: format.accent },
    bloc: { marginBottom: 12 },
    question: { fontWeight: 'bold', marginBottom: 3 },
  });
  const blocs = texte
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return (
    <Document title={titre} creator="CV ATS" producer="CV ATS" language={langue}>
      <Page size={format.page === 'A4' ? 'A4' : 'LETTER'} style={s.page}>
        <Text style={s.titre}>{titre}</Text>
        {blocs.map((b, i) => {
          const [premiere = '', ...suite] = b.split('\n');
          return (
            <View key={i} style={s.bloc} wrap={false}>
              <Text style={s.question}>{premiere}</Text>
              {suite.map((l, j) => (
                <Text key={j}>{l}</Text>
              ))}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}
