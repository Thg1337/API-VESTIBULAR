# Prepara o OCR local da Fuvest: Tesseract 5 + portugues, sem admin.
$ErrorActionPreference = 'Stop'
$tessdata = Join-Path $PSScriptRoot 'tessdata'
$installDir = 'C:\Program Files\Tesseract-OCR'

if (-not (Test-Path (Join-Path $installDir 'tesseract.exe'))) {
    Write-Output 'Tesseract ausente; instalando via winget...'
    winget install --id UB-Mannheim.TesseractOCR -e --silent --accept-package-agreements --accept-source-agreements
}

New-Item -ItemType Directory -Force $tessdata | Out-Null
foreach ($file in @('eng.traineddata', 'osd.traineddata', 'pdf.ttf')) {
    Copy-Item (Join-Path $installDir "tessdata\$file") (Join-Path $tessdata $file) -Force
}
Copy-Item (Join-Path $installDir 'tessdata\configs') (Join-Path $tessdata 'configs') -Recurse -Force

$por = Join-Path $tessdata 'por.traineddata'
if (-not (Test-Path $por)) {
    Write-Output 'Baixando por.traineddata...'
    Invoke-WebRequest -Uri 'https://github.com/tesseract-ocr/tessdata/raw/main/por.traineddata' -OutFile $por -UseBasicParsing -TimeoutSec 300
}

$env:TESSDATA_PREFIX = $tessdata
& (Join-Path $installDir 'tesseract.exe') --list-langs
Write-Output "OCR pronto em $tessdata"
