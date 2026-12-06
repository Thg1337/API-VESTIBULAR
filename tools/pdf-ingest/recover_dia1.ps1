$ErrorActionPreference = 'Continue'
$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH
$root = (Get-Location).Path
$python = Join-Path $root 'tools\pdf-ingest\.venv\Scripts\python.exe'
$ocrScript = Join-Path $root 'tools\pdf-ingest\ocr_pdf.py'
$extractor = Join-Path $root 'tools\pdf-ingest\extract_fuvest.py'
$cleanup = Join-Path $root 'tools\pdf-ingest\cleanup_exam.py'
$tmp = Join-Path $root 'data\tmp'
$ua = @{'User-Agent'='Mozilla/5.0 (enem-open-api-research/0.1)'}
$base = 'https://www.fuvest.br/wp-content/uploads/'
$summary = @()

# URLs descobertas nas paginas oficiais do acervo em 2026-12-06.
$targets = @(
  @{year=1998; day=1; prova='fuvest_1998_prova_primeira_fase_dia_1.pdf'; gab=$null},
  @{year=1999; day=1; prova='fuvest_1999_prova_primeira_fase_dia_1.pdf'; gab='fuvest_1999_1fase_gab_1.pdf'},
  @{year=2000; day=1; prova='fuvest_2000_prova_primeira_fase_dia_1.pdf'; gab='fuvest_2000_1fase_gab_1.pdf'}
)

$env:PYTHONIOENCODING = 'utf-8'

foreach ($t in $targets) {
  $provaUrl = $base + $t.prova
  $provaPath = Join-Path $tmp "rec_$($t.year)_d$($t.day)_prova.pdf"
  $provaOcr = "$provaPath.ocr.pdf"
  $gbPath = Join-Path $tmp "rec_$($t.year)_d$($t.day)_gab.pdf"
  $gbOcr = "$gbPath.ocr.pdf"
  $jsonPath = Join-Path $tmp "rec_$($t.year)_d$($t.day).json"
  $label = "$($t.year) dia$($t.day)"
  $inputPdf = $provaPath
  $usedOcr = $false

  try {
    Invoke-WebRequest -Uri $provaUrl -OutFile $provaPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
    Start-Sleep -Seconds 2
    if ($t.gab) {
      Invoke-WebRequest -Uri ($base + $t.gab) -OutFile $gbPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
      Start-Sleep -Seconds 2
    }

    $pyArgs = @('--pdf', $inputPdf, '--out', $jsonPath, '--year', "$($t.year)", '--day', "$($t.day)", '--url', $provaUrl)
    if ($t.gab) { $pyArgs += @('--gabarito', $gbPath) }
    $output = & $python $extractor @pyArgs 2>&1 | Out-String
    Write-Output $output
    $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
    $questions = @($parsed.questions)
    $answers = @($questions | Where-Object { $_.answer })

    if ($questions.Count -eq 0) {
      Write-Output "$label TEXTO_VAZIO, aplicando OCR"
      & $python $ocrScript $provaPath $provaOcr 2>&1 | Out-String | Write-Output
      $usedOcr = $true
      $inputPdf = $provaOcr
      $pyArgs = @('--pdf', $inputPdf, '--out', $jsonPath, '--year', "$($t.year)", '--day', "$($t.day)", '--url', $provaUrl, '--sha-pdf', $provaPath)
      if ($t.gab) { $pyArgs += @('--gabarito', $gbPath) }
      $output = & $python $extractor @pyArgs 2>&1 | Out-String
      Write-Output $output
      $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
      $questions = @($parsed.questions)
      $answers = @($questions | Where-Object { $_.answer })
    }

    if ($t.gab -and $questions.Count -gt 0 -and $answers.Count -eq 0) {
      Write-Output "$label GABARITO_NAO_LIDO, aplicando OCR no gabarito"
      & $python $ocrScript $gbPath $gbOcr 2>&1 | Out-String | Write-Output
      $pyArgs = @('--pdf', $inputPdf, '--out', $jsonPath, '--year', "$($t.year)", '--day', "$($t.day)", '--url', $provaUrl, '--gabarito', $gbOcr)
      if ($usedOcr) { $pyArgs += @('--sha-pdf', $provaPath) }
      $output = & $python $extractor @pyArgs 2>&1 | Out-String
      Write-Output $output
      $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
      $questions = @($parsed.questions)
      $answers = @($questions | Where-Object { $_.answer })
    }

    if ($questions.Count -eq 0) {
      $summary += "| $label | sem extracao | 0 | 0 |"
      Write-Output "$label SEM_EXTRACAO"
      continue
    }

    & $python $cleanup --year $t.year --day $t.day --source fuvest --confirm | Out-String | Write-Output
    $env:FUVEST_YEAR = "$($t.year)"
    $env:FUVEST_JSON = $jsonPath
    & pnpm.cmd fuvest:import 2>&1 | Out-String | Write-Output
    $mode = if ($usedOcr) { 'OCR' } else { 'texto' }
    $summary += "| $label | $mode | $($questions.Count) | $($answers.Count) |"
    Write-Output "$label OK total=$($questions.Count) gabarito=$($answers.Count)"
  } catch {
    $summary += "| $label | ERRO: $($_.Exception.Message) | 0 | 0 |"
    Write-Output "$label ERRO $($_.Exception.Message)"
  } finally {
    Remove-Item $provaPath, $provaOcr, $gbPath, $gbOcr, $jsonPath -Force -ErrorAction SilentlyContinue
  }
}

$reportPath = Join-Path $root 'reports\fuvest_dia1_recuperado.md'
$report = @(
  '# Fuvest - recuperacao dos dias 1 de 1998-2000',
  '',
  'Provas reais que a extracao antiga nao lia; marcador `V.NN` adicionado ao extrator.',
  'Gabaritos usados somente quando publicados na pagina oficial do ano.',
  '',
  '| ano/dia | modo | questoes | com gabarito |',
  '|---|---|---|---|'
) + $summary + @('', '')
Set-Content -Path $reportPath -Value $report -Encoding utf8
Write-Output "RELATORIO $reportPath"
