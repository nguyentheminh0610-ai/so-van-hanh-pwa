#!/bin/bash
# Deploy web So Kho Pyjama tu Mac: chep 4 file sokho-luong-moi/ sang repo so-kho-pyjama roi push.
# Dung credential cua repo chinh (chi doi ten repo trong dia chi remote, khong in token). Ban PC: deploy-sokho.ps1.
# Dung: bash scripts/deploy-sokho.sh ["noi dung commit"]
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"; cd "$REPO"
git pull --rebase -q origin main
TMP="$(mktemp -d)"
git clone -q --depth 1 https://github.com/nguyentheminh0610-ai/so-kho-pyjama.git "$TMP"
for f in index.html don-ton.js nhap-hang.js quy-trinh-kho.html; do [ -f "sokho-luong-moi/$f" ] && cp "sokho-luong-moi/$f" "$TMP/$f"; done
cd "$TMP"
git -c core.autocrlf=false add -A
git diff --cached --stat
if git diff --cached --quiet; then echo "Ban live da giong het, khong co gi de deploy."; rm -rf "$TMP"; exit 0; fi
git -c user.name=nguyentheminh0610-ai -c user.email=nguyentheminh0610@gmail.com commit -q -m "${1:-Deploy So Kho tu so-van-hanh-pwa $(date '+%d/%m/%Y %H:%M')}"
git remote set-url origin "$(git -C "$REPO" remote get-url origin | sed 's#so-van-hanh-pwa.git#so-kho-pyjama.git#')"
git push -q origin HEAD:main 2>&1 | sed -E 's#https://[^@]+@#https://***@#'
echo "DA DEPLOY. Cho ~30 giay roi tai lai So Kho."
rm -rf "$TMP"
