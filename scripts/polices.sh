#!/usr/bin/env bash
# Télécharge les polices libres (OFL) depuis leurs dépôts officiels
# et les réduit aux alphabets latins : bash scripts/polices.sh
# Prérequis : pip install fonttools
set -euo pipefail
cd "$(dirname "$0")/../public/fonts"
TMP=$(mktemp -d)
SS=https://raw.githubusercontent.com/adobe-fonts/source-sans/release/TTF
SF=https://raw.githubusercontent.com/adobe-fonts/source-serif/release/TTF
CA=https://raw.githubusercontent.com/google/fonts/main/ofl/carlito
for u in $SS/SourceSans3-Regular.ttf $SS/SourceSans3-Bold.ttf \
  $SF/SourceSerif4-Regular.ttf $SF/SourceSerif4-Bold.ttf \
  $CA/Carlito-Regular.ttf $CA/Carlito-Bold.ttf; do
  curl -sfL -o "$TMP/$(basename "$u")" "$u"
done
# Latin de base, Latin-1, Latin étendu A et B, ponctuation, €, signe moins.
PLAGES="U+0020-007E,U+00A0-024F,U+2010-2027,U+2030-203A,U+20AC,U+2122,U+2212"
for f in "$TMP"/*.ttf; do
  pyftsubset "$f" --unicodes="$PLAGES" --layout-features='*' --name-IDs='*' --no-hinting \
    --output-file="$(basename "$f")"
done
rm -rf "$TMP"
ls -la *.ttf
