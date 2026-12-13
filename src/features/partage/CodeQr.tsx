import { encode } from 'uqr';

/**
 * Au-delà, le QR code devient trop dense pour être lu de façon fiable par l'appareil photo
 * d'un téléphone. Seuil mesuré : voir docs/verification-phase-4.md.
 */
export const QR_MAX = 1500;

/** QR code en SVG, dessiné à partir de la matrice : aucune chaîne HTML injectée. */
export function CodeQr({ texte, titre }: { texte: string; titre: string }) {
  const { data, size } = encode(texte, { ecc: 'L', border: 4 });
  let d = '';
  data.forEach((ligne, y) =>
    ligne.forEach((noir, x) => {
      if (noir) d += `M${x} ${y}h1v1h-1z`;
    }),
  );
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={titre}
      className="mx-auto aspect-square w-full max-w-sm bg-white"
      shapeRendering="crispEdges"
      data-testid="qr"
    >
      <path d={d} fill="#000" />
    </svg>
  );
}
