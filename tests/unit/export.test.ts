// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import mammoth from 'mammoth';
import { describe, expect, it } from 'vitest';
import { genererDocx } from '../../src/features/export/docx';
import { cvEnTexteBrut } from '../../src/features/export/texte';
import { versCv } from '../../src/features/import/brut';
import { structurerLocal } from '../../src/features/import/local';
import { lignesDocx } from '../../src/features/import/docxTexte';
import { preparerContenu, texteLineaire } from '../../src/features/pdf/contenu';
import { cvComplet } from '../fixtures/cvs';
import { precision } from './outilsImport';

const plat = (s: string) => s.replace(/•\s*/g, '').replace(/\s+/g, ' ').trim();
const soffice = ['/usr/bin/soffice', '/usr/bin/libreoffice'].find(existsSync);

function ecrire(octets: Uint8Array) {
  const dir = mkdtempSync(join(tmpdir(), 'cvats-'));
  const f = join(dir, 'cv.docx');
  writeFileSync(f, octets);
  return { dir, f };
}

describe('export texte brut', () => {
  it('reprend le contenu du PDF, dans le même ordre', () => {
    const cv = cvComplet('fr');
    const txt = cvEnTexteBrut(cv);
    expect(plat(txt.replace(/^([A-ZÉÈÀ' ]+)$/gm, ''))).toContain('Réduction des délais de clôture');
    const attendu = texteLineaire(preparerContenu(cv)).map(plat);
    const lignes = txt.split('\n').map(plat).filter(Boolean);
    expect(lignes.length).toBe(attendu.length);
    lignes.forEach((l, i) => expect(l.toLowerCase()).toBe(attendu[i]?.toLowerCase()));
  });
});

describe('export DOCX', () => {
  for (const langue of ['fr', 'en'] as const)
    it(`${langue} : texte intégral, dans l'ordre, relu par mammoth`, async () => {
      const cv = cvComplet(langue);
      const octets = await genererDocx(cv);
      const r = await mammoth.extractRawText({ buffer: Buffer.from(octets) });
      const lu = r.value.split('\n').map(plat).filter(Boolean);
      expect(lu).toEqual(texteLineaire(preparerContenu(cv)).map(plat));
    });

  it('structure conforme ATS : ni tableau, ni zone de texte, ni en-tête, ni image ; puces natives', async () => {
    const { f } = ecrire(await genererDocx(cvComplet('fr')));
    const fichiers = execFileSync('unzip', ['-Z1', f]).toString();
    expect(fichiers).not.toMatch(/header|footer|media\//);
    const xml = execFileSync('unzip', ['-p', f, 'word/document.xml']).toString();
    expect(xml).not.toMatch(/<w:tbl>|w:txbxContent|<w:drawing|<w:pict|w:cols w:num="[2-9]"/);
    expect(xml).toContain('<w:numPr>');
    expect(xml).toMatch(/w:pStyle w:val="Heading1"/);
  });

  it('le DOCX exporté se réimporte avec au moins 90 % des champs bien placés', async () => {
    const ref = cvComplet('fr');
    const lignes = await lignesDocx(await genererDocx(ref));
    const p = precision(ref, versCv(structurerLocal(lignes), 'x'));
    expect(p.taux).toBeGreaterThanOrEqual(0.9);
  });

  it.skipIf(!soffice)(
    'LibreOffice ouvre le DOCX et en tire le même texte',
    async () => {
      const cv = cvComplet('fr');
      const { dir, f } = ecrire(await genererDocx(cv));
      execFileSync(
        soffice ?? '',
        ['--headless', '--convert-to', 'txt:Text (encoded):UTF8', '--outdir', dir, f],
        {
          timeout: 60_000,
        },
      );
      const lu = readFileSync(join(dir, 'cv.txt'), 'utf8')
        .replace(/^\uFEFF/, '')
        .split('\n')
        .map((l) => plat(l.replace(/^\s*[-•]\s+/, '')))
        .filter(Boolean);
      expect(lu).toEqual(texteLineaire(preparerContenu(cv)).map(plat));
    },
    90_000,
  );
});
