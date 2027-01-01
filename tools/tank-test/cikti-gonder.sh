#!/bin/bash
# cikti/<ad> klasörünü claude/arena-gercekci-tank-cikti dalına koyar (indirme bağlantısı için). Kaynak dala dokunmaz.
AD=$1; SRC=$PWD/cikti/$AD; [ -d "$SRC" ] || { echo "cikti yok"; exit 0; }
DAL=claude/arena-gercekci-tank-326-cikti; W=/tmp/cikti-$AD; rm -rf "$W"; mkdir -p "$W"; cd "$W"
git init -q; git config user.name "github-actions[bot]"; git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git remote add origin "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
for i in 1 2 3 4 5; do
  if git fetch -q --depth 1 origin $DAL 2>/dev/null; then git checkout -q -B $DAL FETCH_HEAD; else git checkout -q --orphan $DAL; git rm -rqf . 2>/dev/null; fi
  rm -rf "$AD"; mkdir -p "$AD"; cp -r "$SRC"/. "$AD"/
  git add -A; git commit -qm "Tank testi çıktısı: $AD (${GITHUB_SHA::7}, koşu ${GITHUB_RUN_ID})" || exit 0
  git push -q origin HEAD:$DAL && exit 0; sleep $((i*3))
done
exit 1
