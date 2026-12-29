#!/bin/sh
# Construit l'archive à envoyer au Chrome Web Store : seulement les fichiers de l'extension
# (pas le README, la politique de confidentialité, ce dossier store/ ni les réglages de Claude Code).
set -e
cd "$(dirname "$0")/.."
VERSION=$(python3 -c "import json; print(json.load(open('manifest.json'))['version'])")
OUT="store/dist/gomme-$VERSION.zip"
mkdir -p store/dist
rm -f "$OUT"
# locales/ : catalogues de traduction, sans les pseudo-langues de test (qps*) ni la source à traduire (_*.json).
zip -q -r -X "$OUT" manifest.json _locales locales icons \
  background.js content.js settings.js i18n.js \
  options.html options.js sidepanel.html sidepanel.js welcome.html welcome.js \
  -x '*.DS_Store' 'locales/qps*' 'locales/_*'
echo "Archive prête : $OUT"
unzip -l "$OUT" | tail -n +4 | sed '$d' | sed '$d'
