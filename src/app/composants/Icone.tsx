const traces = {
  calendrier: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',
  etoile: 'm12 2 3.1 6.4 7 1-5.1 5 1.2 7L12 18l-6.2 3.4 1.2-7-5.1-5 7-1Z',
  archive: 'M3 4h18v5H3zM5 9v11h14V9M10 13h4',
  actualiser: 'M20 5v5h-5m5 0a8 8 0 0 0-14-3M4 19v-5h5m-5 0a8 8 0 0 0 14 3',
  recherche: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
  horloge: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 7v5l3 2',
  dialogue:
    'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 3v-3a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM8 9h8M8 13h5',
  documents:
    'M8 3h7l5 5v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM14 3v6h6M10 13h7m-7 4h5M3 7v11',
  reglages: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 4h4v4H8zM14 10h4v4h-4zM6 16h4v4H6z',
  securite: 'M12 2 3.5 5v6c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5L12 2ZM8 12l3 3 5-6',
  contenu: 'm15 5 4 4M4 20l5-1L21 7a2 2 0 0 0 0-3l-1-1a2 2 0 0 0-3 0L5 15Z',
  format: 'M3 8V5h18v3M12 5v15m-4 0h8',
  apercu: 'M2 12Q12 -4 22 12Q12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  analyse: 'M4 3v17h17M9 15V9m5 6V5m5 10v-4',
  plus: 'M12 5v14M5 12h14',
  moins: 'M5 12h14',
  fermer: 'M5 5l14 14M5 19 19 5',
  bas: 'm6 9 6 6 6-6',
  retour: 'M20 12H4m7-7-7 7 7 7',
  suite: 'M4 12h16m-7-7 7 7-7 7',
  telecharger: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  importer: 'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  profil: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2Z',
  ia: 'M10 4q1 8 9 9-8 1-9 9-1-8-9-9 8-1 9-9ZM19 2v6m-3-3h6',
  sections: 'm12 3 10 5-10 5L2 8ZM2 12l10 5 10-5M2 16l10 5 10-5',
  langue: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2Q3 12 12 22 21 12 12 2Z',
  valider: 'M4 12l5 5L20 6',
  stockage: 'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
  offre: 'M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3',
  banque: 'M6 3h12v18l-6-4-6 4Z',
};
export function Icone({
  nom,
  taille = 20,
  className = '',
}: {
  nom: keyof typeof traces;
  taille?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      width={taille}
      height={taille}
      className={`shrink-0 ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={traces[nom]} />
    </svg>
  );
}
