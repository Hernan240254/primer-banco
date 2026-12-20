$repo = "C:\Proyectos\primer-banco"
$downloads = Join-Path $env:USERPROFILE "Downloads"
$files = Get-ChildItem -Path $downloads -Filter "google*.html" -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
if (-not $files) { Write-Host "No hay google*.html en Descargas."; exit 1 }
Copy-Item -LiteralPath $files[0].FullName -Destination (Join-Path $repo $files[0].Name) -Force
Set-Location $repo
git add -- $files[0].Name
git status -sb