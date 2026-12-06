$ErrorActionPreference = 'Stop'
$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH
$root = (Get-Location).Path
$python = Join-Path $root 'tools\pdf-ingest\.venv\Scripts\python.exe'
$extractor = Join-Path $root 'tools\pdf-ingest\extract_ufrn.py'
$recover = Join-Path $root 'tools\pdf-ingest\recover_ufrn_gaps.py'
$attach = Join-Path $root 'tools\pdf-ingest\attach_ufrn_images.py'
$cleanup = Join-Path $root 'tools\pdf-ingest\cleanup_exam.py'
$tmp = Join-Path $root 'data\tmp'
$base = 'https://www.comperve.ufrn.br/conteudo/provas/'
$ua = @{'User-Agent'='Mozilla/5.0 (enem-open-api-research/0.1)'}

function Invoke-Pnpm([string]$script) {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & pnpm.cmd $script 2>&1 | Out-String | Write-Output
  $code = $LASTEXITCODE
  $ErrorActionPreference = $previous
  if ($code -ne 0) {
    throw "pnpm $script falhou com codigo $code"
  }
}

$exams = @(
  @{ year = 2011; day = 1; pdf = 'dia1Ingles.pdf'; gab = 'dia1.php'; base = 58; gaps = $true },
  @{ year = 2011; day = 2; pdf = 'dia2.pdf'; gab = 'dia2.php'; base = 43; gaps = $true },
  @{ year = 2012; day = 1; pdf = 'dia1Ingles.pdf'; gab = 'dia1.php'; base = 56; gaps = $true },
  @{ year = 2012; day = 2; pdf = 'dia2.pdf'; gab = 'dia2.php'; base = 44; gaps = $false },
  @{ year = 2013; day = 1; pdf = 'dia1Ingles.pdf'; gab = 'dia1.php'; base = 59; gaps = $true },
  @{ year = 2013; day = 2; pdf = 'dia2.pdf'; gab = 'dia2.php'; base = 44; gaps = $false }
)

foreach ($exam in $exams) {
  $year = $exam.year
  $day = $exam.day
  $pdfPath = Join-Path $tmp "ufrn_${year}_d${day}.pdf"
  $gabPath = Join-Path $tmp "ufrn_${year}_d${day}_gab.html"
  $jsonPath = Join-Path $tmp "ufrn_${year}_d${day}.json"
  $gapsPath = Join-Path $tmp "ufrn_${year}_d${day}_gaps.json"
  $pdfUrl = $base + "$year/" + $exam.pdf
  try {
    Start-Sleep -Seconds 2
    Invoke-WebRequest -Uri $pdfUrl -OutFile $pdfPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
    Start-Sleep -Seconds 2
    Invoke-WebRequest -Uri ($base + "$year/" + $exam.gab) -OutFile $gabPath -UseBasicParsing -TimeoutSec 60 -Headers $ua

    $env:PYTHONIOENCODING = 'utf-8'
    & $python $extractor --pdf $pdfPath --gabarito-html $gabPath --out $jsonPath --year "$year" --day "$day" --url $pdfUrl 2>&1 | Out-String | Write-Output

    $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
    $questions = @($parsed.questions)
    $answers = @($questions | Where-Object { $_.answer })
    if ($questions.Count -ne $exam.base -or $answers.Count -ne $exam.base) {
      throw "Extracao inesperada em ${year} dia ${day}: $($questions.Count) questoes, $($answers.Count) gabaritos; esperado $($exam.base). Nada foi apagado."
    }

    & $python $cleanup --year $year --day $day --source ufrn --confirm 2>&1 | Out-String | Write-Output
    $env:UFRN_YEAR = "$year"
    $env:UFRN_JSON = $jsonPath
    Invoke-Pnpm 'ufrn:import'

    if ($exam.gaps) {
      & $python $recover --pdf $pdfPath --gabarito-html $gabPath --out $gapsPath --year "$year" --day "$day" --url $pdfUrl 2>&1 | Out-String | Write-Output
      $env:UFRN_JSON = $gapsPath
      Invoke-Pnpm 'ufrn:import'
    }

    & $python $attach --pdf $pdfPath --year "$year" --day "$day" 2>&1 | Out-String | Write-Output
  } finally {
    Remove-Item $pdfPath, $gabPath, $jsonPath, $gapsPath -Force -ErrorAction SilentlyContinue
  }
}

& $python (Join-Path $root 'tools\pdf-ingest\report_ufrn.py') 2>&1 | Out-String | Write-Output
& $python (Join-Path $root 'tools\pdf-ingest\review_ufrn.py') 2>&1 | Out-String | Write-Output
Write-Output 'UFRN: atualizacao concluida.'
