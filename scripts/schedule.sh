#!/usr/bin/env bash
# Planification de la veille quotidienne via launchd (macOS).
#
#   ./scripts/schedule.sh install [HH:MM]   installe/replanifie (défaut 07:15)
#   ./scripts/schedule.sh status            état de l'agent
#   ./scripts/schedule.sh run               exécution immédiate (test)
#   ./scripts/schedule.sh uninstall         désinstalle proprement
set -euo pipefail

LABEL="com.jobfinder.daily"
PROJECT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
NODE_BIN="$(command -v node || true)"

# launchd n'hérite pas du PATH du shell : il faut le chemin absolu de Node,
# et une version >= 18 (Vite et le script utilisent du JS moderne).
if [ -z "$NODE_BIN" ] || ! "$NODE_BIN" -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)'; then
  for candidate in "$HOME"/.nvm/versions/node/v2*/bin/node; do
    [ -x "$candidate" ] && NODE_BIN="$candidate"
  done
fi

case "${1:-install}" in
  install)
    TIME="${2:-07:15}"
    HOUR="${TIME%%:*}"; MIN="${TIME##*:}"
    mkdir -p "$HOME/Library/LaunchAgents" "$PROJECT/logs"
    cat > "$PLIST" <<PLISTEOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$NODE_BIN</string>
    <string>$PROJECT/scripts/daily.mjs</string>
  </array>
  <key>WorkingDirectory</key><string>$PROJECT</string>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key><integer>$((10#$HOUR))</integer>
    <key>Minute</key><integer>$((10#$MIN))</integer>
  </dict>
  <!-- Rattrape l'exécution manquée si le Mac était éteint ou en veille. -->
  <key>RunAtLoad</key><false/>
  <key>StandardOutPath</key><string>$PROJECT/logs/daily.log</string>
  <key>StandardErrorPath</key><string>$PROJECT/logs/daily.error.log</string>
</dict>
</plist>
PLISTEOF
    launchctl unload "$PLIST" 2>/dev/null || true
    launchctl load "$PLIST"
    echo "✓ Veille planifiée chaque jour à $TIME"
    echo "  Node    : $NODE_BIN"
    echo "  Journal : $PROJECT/logs/daily.log"
    echo "  Retirer : ./scripts/schedule.sh uninstall"
    ;;
  status)
    if launchctl list | grep -q "$LABEL"; then
      echo "✓ Agent actif :"; launchctl list | grep "$LABEL"
      grep -A1 StartCalendarInterval "$PLIST" >/dev/null && \
        echo "  Heure : $(plutil -extract StartCalendarInterval.Hour raw "$PLIST"):$(printf '%02d' "$(plutil -extract StartCalendarInterval.Minute raw "$PLIST")")"
    else
      echo "✗ Aucun agent chargé (lance : ./scripts/schedule.sh install)"
    fi
    ;;
  run)  launchctl start "$LABEL" && echo "✓ Exécution déclenchée — voir logs/daily.log" ;;
  uninstall)
    launchctl unload "$PLIST" 2>/dev/null || true
    rm -f "$PLIST"
    echo "✓ Planification retirée (le projet et les rapports restent intacts)"
    ;;
  *) echo "Usage: $0 {install [HH:MM]|status|run|uninstall}"; exit 1 ;;
esac
