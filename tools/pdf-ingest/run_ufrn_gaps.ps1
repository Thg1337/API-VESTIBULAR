# Recupera apenas as lacunas de extracao (questoes com alternativas visuais ou
# equacoes/fracoes) nos seis exames processados. E um fallback: o pipeline
# completo (extracao + importacao + imagens) fica em run_ufrn_all.ps1.
$ErrorActionPreference = 'Stop'
$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH
$root = (Get-Location).Path
$python = Join-Path $root 'tools\pdf-ingest\.venv\Scripts\python.exe'
$recover = Join-Path $root 'tools\pdf-ingest\recover_ufrn_gaps.py'
$tmp = Join-Path $root 'data\tmp'
$base = 'https://www.comperve.ufrn.br/conteudo/provas/'
$ua = @{'User-Agent'='Mozilla/5.0 (enem-open-api-research/0.1)'}

$exams = @(
  @{ year = 2011; day = 1; pdf = 'dia1Ingles.pdf'; gab = 'dia1.php' },
  @{ year = 2011; day = 2; pdf = 'dia2.pdf'; gab = 'dia2.php' },
  @{ year = 2012; day = 1; pdf = 'dia1Ingles.pdf'; gab = 'dia1.php' },
  @{ year = 2012; day = 2; pdf = 'dia2.pdf'; gab = 'dia2.php' },
  @{ year = 2013; day = 1; pdf = 'dia1Ingles.pdf'; gab = 'dia1.php' },
  @{ year = 2013; day = 2; pdf = 'dia2.pdf'; gab = 'dia2.php' }
)

foreach ($exam in $exams) {
  $year = $exam.year
  $day = $exam.day
  $pdfPath = Join-Path $tmp "ufrn_${year}_d${day}_gaps.pdf"
  $gabPath = Join-Path $tmp "ufrn_${year}_d${day}_gaps_gab.html"
  $jsonPath = Join-Path $tmp "ufrn_${year}_d${day}_gaps.json"
  $pdfUrl = $base + "$year/" + $exam.pdf
  try {
    Start-Sleep -Seconds 2
    Invoke-WebRequest -Uri $pdfUrl -OutFile $pdfPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
    Start-Sleep -Seconds 2
    Invoke-WebRequest -Uri ($base + "$year/" + $exam.gab) -OutFile $gabPath -UseBasicParsing -TimeoutSec 60 -Headers $ua

    $env:PYTHONIOENCODING = 'utf-8'
    & $python $recover --pdf $pdfPath --gabarito-html $gabPath --out $jsonPath --year "$year" --day "$day" --url $pdfUrl 2>&1 | Out-String | Write-Output

    $env:UFRN_YEAR = "$year"
    $env:UFRN_JSON = $jsonPath
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & pnpm.cmd ufrn:import 2>&1 | Out-String | Write-Output
    $importCode = $LASTEXITCODE
    $ErrorActionPreference = $previous
    if ($importCode -ne 0) {
      throw "Importacao UFRN falhou para $year dia $day (codigo $importCode)."
    }
  } finally {
    Remove-Item $pdfPath, $gabPath, $jsonPath -Force -ErrorAction SilentlyContinue
  }
}
