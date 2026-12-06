$ErrorActionPreference = 'Continue'
$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH
$root = (Get-Location).Path
$python = Join-Path $root 'tools\pdf-ingest\.venv\Scripts\python.exe'
$extractor = Join-Path $root 'tools\pdf-ingest\extract_ufrn.py'
$cleanup = Join-Path $root 'tools\pdf-ingest\cleanup_exam.py'
$tmp = Join-Path $root 'data\tmp'
$base = 'https://www.comperve.ufrn.br/conteudo/provas/'
$ua = @{'User-Agent'='Mozilla/5.0 (enem-open-api-research/0.1)'}
$summary = @{ 1 = @(); 2 = @() }

foreach ($year in @(2011, 2012, 2013)) {
  foreach ($day in @(1, 2)) {
    $pdfName = if ($day -eq 1) { 'dia1Ingles.pdf' } else { 'dia2.pdf' }
    $gabName = if ($day -eq 1) { 'dia1.php' } else { 'dia2.php' }
    $pdfPath = Join-Path $tmp "ufrn_${year}_d${day}.pdf"
    $gabPath = Join-Path $tmp "ufrn_${year}_d${day}_gab.html"
    $jsonPath = Join-Path $tmp "ufrn_${year}_d${day}.json"
    $pdfUrl = $base + "$year/" + $pdfName
    try {
      Start-Sleep -Seconds 2
      Invoke-WebRequest -Uri $pdfUrl -OutFile $pdfPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
      Start-Sleep -Seconds 2
      Invoke-WebRequest -Uri ($base + "$year/" + $gabName) -OutFile $gabPath -UseBasicParsing -TimeoutSec 60 -Headers $ua

      $env:PYTHONIOENCODING = 'utf-8'
      & $python $extractor --pdf $pdfPath --gabarito-html $gabPath --out $jsonPath --year "$year" --day "$day" --url $pdfUrl 2>&1 | Out-String | Write-Output

      $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
      $questions = @($parsed.questions)
      if ($questions.Count -eq 0) {
        $summary[$day] += "| $year | $pdfName | 0 | 0 | todos |"
        continue
      }
      $answers = @($questions | Where-Object { $_.answer })
      $areas = ($questions | Group-Object area | Sort-Object Name | ForEach-Object { "$($_.Name)=$($_.Count)" }) -join ', '
      $expected = if ($day -eq 1) { 60 } else { 44 }
      $numbers = @($questions | ForEach-Object { [int]$_.number })
      $missing = @(1..$expected | Where-Object { $_ -notin $numbers })
      $missingText = if ($missing.Count -eq 0) { 'nenhuma' } else { $missing -join ', ' }

      & $python $cleanup --year $year --day $day --source ufrn --confirm 2>&1 | Out-String | Write-Output
      $env:UFRN_YEAR = "$year"
      $env:UFRN_JSON = $jsonPath
      & pnpm.cmd ufrn:import 2>&1 | Out-String | Write-Output

      $summary[$day] += "| $year | $pdfName | $($questions.Count) | $($answers.Count) | $areas | $missingText |"
    } catch {
      $summary[$day] += "| $year | $pdfName | ERRO: $($_.Exception.Message) | 0 | - | - |"
    } finally {
      Remove-Item $pdfPath, $gabPath, $jsonPath -Force -ErrorAction SilentlyContinue
    }
  }
}

$header = @(
  '| ano | arquivo | questoes | com gabarito | areas | numeros ausentes |',
  '|---|---|---|---|---|---|'
)
foreach ($day in @(1, 2)) {
  $title = if ($day -eq 1) { '# UFRN - dia 1 (variante Ingles)' } else { '# UFRN - dia 2' }
  $note = 'Prova + gabarito oficiais da COMPERVE. Um PDF por vez, apagado ao final. Nada publicado.'
  $reportPath = Join-Path $root "reports\ufrn_dia$day.md"
  Set-Content -Path $reportPath -Value (@($title, '', $note, '') + $header + $summary[$day] + @('', '')) -Encoding utf8
  Write-Output "RELATORIO $reportPath"
}
