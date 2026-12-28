#!/bin/bash
# Deploy web So Kho Pyjama tu Mac: chep moi file .html/.js trong sokho-luong-moi/ sang repo so-kho-pyjama roi push.
# Dung credential cua repo chinh (chi doi ten repo trong dia chi remote, khong in token). Ban PC: deploy-sokho.ps1.
# Dung: bash scripts/deploy-sokho.sh ["noi dung commit"]
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"; cd "$REPO"
git pull --rebase -q origin main
# 28/12/2026: co file chua commit trong sokho-luong-moi/ (phien khac dang sua do) thi dung, khong day len web
if [ -n "$(git status --porcelain -- sokho-luong-moi)" ]; then echo "[DUNG] sokho-luong-moi/ co file chua commit:"; git status --short -- sokho-luong-moi; exit 1; fi
TMP="$(mktemp -d)"
git clone -q --depth 1 https://github.com/nguyentheminh0610-ai/so-kho-pyjama.git "$TMP"
# chep MOI file .html/.js (23/12/2026: tung quen tra-cuu.js vi liet ke cung 4 file -> web live goi file 404)
cp sokho-luong-moi/*.html sokho-luong-moi/*.js sokho-luong-moi/*.pdf "$TMP/"
# 28/12/2026: tai lieu dao tao NV kho can anh minh hoa
[ -d sokho-luong-moi/huong-dan-anh ] && cp -r sokho-luong-moi/huong-dan-anh "$TMP/"
cd "$TMP"
git -c core.autocrlf=false add -A
git diff --cached --stat
if git diff --cached --quiet; then echo "Ban live da giong het, khong co gi de deploy."; rm -rf "$TMP"; exit 0; fi
git -c user.name=nguyentheminh0610-ai -c user.email=nguyentheminh0610@gmail.com commit -q -m "${1:-Deploy So Kho tu so-van-hanh-pwa $(date '+%d/%m/%Y %H:%M')}"
git remote set-url origin "$(git -C "$REPO" remote get-url origin | sed 's#so-van-hanh-pwa.git#so-kho-pyjama.git#')"
git push -q origin HEAD:main 2>&1 | sed -E 's#https://[^@]+@#https://***@#'
echo "DA DEPLOY. Cho ~30 giay roi tai lai So Kho."
rm -rf "$TMP"
