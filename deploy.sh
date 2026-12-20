#!/usr/bin/env bash
# Publish this site to the box. Caddy there serves /srv/sites/zacharylinorman.com
# (config: /etc/caddy/sites/zacharylinorman.com.caddy).
# Ships the committed files only, so commit first. Usage: ./deploy.sh
set -euo pipefail
HOST="${ZLN_HOST:-root@152.44.36.129}"
KEY="${ZLN_KEY:-${UPCLOUD_SSH_KEY:-$HOME/Downloads/UPCLOUD_SSH_KEY}}"
DEST=/srv/sites/zacharylinorman.com
cd "$(dirname "$0")"

files=$(git ls-files | grep -v -E '^(README\.md|deploy\.sh|CNAME|\.gitignore|\.nojekyll|screenshots/)')
echo "Deploying $(echo "$files" | wc -l | tr -d ' ') files to $HOST:$DEST"
echo "$files" | tar -cf - -T - | ssh -i "$KEY" -o IdentitiesOnly=yes "$HOST" "
  set -e
  rm -rf $DEST.new && mkdir -p $DEST.new
  tar -xf - --no-same-owner -C $DEST.new
  chmod -R a+rX $DEST.new
  rm -rf $DEST.old
  if [ -d $DEST ]; then mv $DEST $DEST.old; fi
  mv $DEST.new $DEST
"
echo "Done: https://zacharylinorman.com/"
