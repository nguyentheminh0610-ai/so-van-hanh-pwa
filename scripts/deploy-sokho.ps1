# Deploy web So Kho Pyjama (nhan vien kho dung): chep file tu sokho-luong-moi/ sang repo so-kho-pyjama roi push.
# GitHub Pages build xong sau ~30 giay: https://nguyentheminh0610-ai.github.io/so-kho-pyjama/
# Chay tren PC (git tren PC da co credential GitHub). Dung: powershell -ExecutionPolicy Bypass -File scripts\deploy-sokho.ps1
# Viet 23/12/2026 vi Mac khong push duoc repo so-kho-pyjama (keychain bi GitHub tu choi).
# Chep moi file .html/.js/.pdf + thu muc huong-dan-anh/ (28/12/2026: them tai lieu dao tao NV kho); SQL trong sokho-luong-moi/ la de chay tay tren Supabase, khong deploy.

$ErrorActionPreference = "Stop"
$RepoDir = Split-Path -Parent $PSScriptRoot
$Src = Join-Path $RepoDir "sokho-luong-moi"
$Tmp = Join-Path $env:TEMP ("skpj-" + (Get-Date -Format "yyyyMMdd-HHmmss"))

Write-Host "[1/4] Keo ban moi nhat cua repo chinh..."
Set-Location $RepoDir
git pull --rebase -q origin main
# 28/12/2026: script chep file tu o dia -> ban dang sua do (chua commit) cua phien khac bi day len web. Co file chua commit thi dung.
$dirty = git status --porcelain -- sokho-luong-moi
if ($dirty) { Write-Host "[DUNG] sokho-luong-moi/ co file chua commit (co the phien khac dang sua do):"; Write-Host $dirty; exit 1 }

Write-Host "[2/4] Clone repo so-kho-pyjama (ban dang chay)..."
git clone -q --depth 1 https://github.com/nguyentheminh0610-ai/so-kho-pyjama.git $Tmp
if ($LASTEXITCODE -ne 0) { Write-Host "[LOI] Khong clone duoc."; exit 1 }

Write-Host "[3/4] Chep file va xem khac gi..."
# Lay danh sach SAU khi pull (23/12/2026: liet ke cung -> file moi khong len, web 404)
Get-ChildItem $Src -File | Where-Object { $_.Extension -in ".html", ".js", ".pdf" } | ForEach-Object { Copy-Item $_.FullName (Join-Path $Tmp $_.Name) -Force }
$Img = Join-Path $Src "huong-dan-anh"
if (Test-Path $Img) { Copy-Item $Img $Tmp -Recurse -Force }
Set-Location $Tmp
git -c core.autocrlf=false add -A
git diff --cached --stat
git diff --cached --quiet
if ($LASTEXITCODE -eq 0) { Write-Host "Ban live da giong het, khong co gi de deploy."; Set-Location $RepoDir; Remove-Item -Recurse -Force $Tmp; exit 0 }

Write-Host "[4/4] Commit + push..."
$msg = if ($args.Count -gt 0) { $args -join " " } else { "Deploy So Kho tu so-van-hanh-pwa " + (Get-Date -Format "dd/MM/yyyy HH:mm") }
git -c user.name=nguyentheminh0610-ai -c user.email=nguyentheminh0610@gmail.com commit -q -m $msg
git push -q origin HEAD:main
if ($LASTEXITCODE -ne 0) { Write-Host "[LOI] Push that bai. Thu mo GitHub Desktop / kiem tra credential."; exit 1 }
Write-Host "DA DEPLOY. Cho ~30 giay roi tai lai So Kho (Ctrl+F5)."
Set-Location $RepoDir
Remove-Item -Recurse -Force $Tmp
