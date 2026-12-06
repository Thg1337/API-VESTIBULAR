$ErrorActionPreference = 'Continue'
$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH
$root = (Get-Location).Path
$python = Join-Path $root 'tools\pdf-ingest\.venv\Scripts\python.exe'
$ocrScript = Join-Path $root 'tools\pdf-ingest\ocr_pdf.py'
$extractor = Join-Path $root 'tools\pdf-ingest\extract_fuvest.py'
$tmp = Join-Path $root 'data\tmp'
$reportPath = Join-Path $root 'reports\fuvest_ocr.md'
$summary = @()
$ua = @{'User-Agent'='Mozilla/5.0 (enem-open-api-research/0.1)'}

# Anos/dias que ficaram fora por digitalizacao, fonte codificada ou falta de marcadores.
$years = @(1984, 1985, 1987, 1994, 1995, 1996, 1997, 2002, 2018, 2021)

if (-not (Test-Path $python)) { throw "Python venv ausente: $python" }
if (-not (Test-Path $tmp)) { New-Item -ItemType Directory -Path $tmp | Out-Null }

function Get-DocDay([string]$url) {
    if ($url -match '(?:dia|exame)[_-]?([1-9])') { return [int]$Matches[1] }
    return 0
}

function Get-QuestionStats([string]$jsonPath) {
    $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
    $questions = @($parsed.questions)
    $answers = @($questions | Where-Object { $_.answer })
    return @{ total = $questions.Count; answers = $answers.Count }
}

foreach ($year in $years) {
    Start-Sleep -Seconds 2
    try {
        $pageUrl = "https://www.fuvest.br/acervo-vestibular-$year/"
        $page = Invoke-WebRequest -Uri $pageUrl -UseBasicParsing -TimeoutSec 60 -Headers $ua
        $links = [regex]::Matches($page.Content, 'href=["'']([^"'']+\.pdf)["'']') | ForEach-Object { $_.Groups[1].Value }

        $provas = @($links | Where-Object {
            $_ -match 'primeira_fase|primeira|1fase|fase1|exame' -and
            $_ -notmatch 'gab|notas|locais|analise|corte|coment|resol|convoc|manual|indice|discriminacao|resultado'
        } | Sort-Object { Get-DocDay $_ }, { $_ })
        $gabs = @($links | Where-Object {
            $_ -match 'gab' -and $_ -notmatch 'analise|coment|resol|manual'
        } | Sort-Object { Get-DocDay $_ }, { $_ })
        if (@($gabs | Where-Object { $_ -match '_cor' }).Count -gt 0) {
            $gabs = @($gabs | Where-Object { $_ -match '_cor' })
        }

        if ($provas.Count -eq 0) {
            $summary += "| $year | - | sem URL de prova na pagina | 0 |"
            Write-Output "$year SEM_URL"
            continue
        }

        for ($i = 0; $i -lt $provas.Count; $i++) {
            $day = Get-DocDay $provas[$i]
            if ($day -eq 0) {
                $day = if ($provas.Count -eq 1 -and $gabs.Count -eq 1) { Get-DocDay $gabs[0] } else { $i + 1 }
            }
            if ($day -eq 0) { $day = $i + 1 }
            $gb = if ($gabs.Count -eq $provas.Count) { $gabs[$i] } elseif ($gabs.Count -eq 1 -and $provas.Count -eq 1) { $gabs[0] } else { $null }

            $label = "$year dia$day"
            $provaPath = Join-Path $tmp "ocr_${year}_d${day}_prova.pdf"
            $provaOcr = "$provaPath.ocr.pdf"
            $gbPath = Join-Path $tmp "ocr_${year}_d${day}_gabarito.pdf"
            $gbOcr = "$gbPath.ocr.pdf"
            $jsonPath = Join-Path $tmp "ocr_${year}_d${day}.json"

            try {
                Start-Sleep -Seconds 2
                Invoke-WebRequest -Uri $provas[$i] -OutFile $provaPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
                if ($gb) {
                    Start-Sleep -Seconds 2
                    Invoke-WebRequest -Uri $gb -OutFile $gbPath -UseBasicParsing -TimeoutSec 120 -Headers $ua
                }

                $env:PYTHONIOENCODING = 'utf-8'
                $pyArgs = @('--pdf', $provaPath, '--out', $jsonPath, '--year', "$year", '--day', "$day", '--url', $provas[$i])
                if ($gb) { $pyArgs += @('--gabarito', $gbPath) }
                $extractOutput = & $python $extractor @pyArgs 2>&1 | Out-String
                Write-Output $extractOutput

                $usedOcr = $false
                if (Test-Path $jsonPath) {
                    $stats = Get-QuestionStats $jsonPath
                } else {
                    $stats = @{ total = 0; answers = 0 }
                }

                if ($stats.total -eq 0) {
                    Write-Output "$label TEXTO_VAZIO, aplicando OCR na prova"
                    & $python $ocrScript $provaPath $provaOcr 2>&1 | Out-String | Write-Output
                    $usedOcr = $true
                    $pyArgs = @('--pdf', $provaOcr, '--out', $jsonPath, '--year', "$year", '--day', "$day", '--url', $provas[$i], '--sha-pdf', $provaPath)
                    if ($gb) { $pyArgs += @('--gabarito', $gbPath) }
                    $extractOutput = & $python $extractor @pyArgs 2>&1 | Out-String
                    Write-Output $extractOutput
                    if (Test-Path $jsonPath) { $stats = Get-QuestionStats $jsonPath }
                }

                if ($gb -and $stats.total -gt 0 -and $stats.answers -eq 0) {
                    Write-Output "$label GABARITO_NAO_LIDO, aplicando OCR no gabarito"
                    & $python $ocrScript $gbPath $gbOcr 2>&1 | Out-String | Write-Output
                    $pyArgs = @('--pdf', $(if ($usedOcr) { $provaOcr } else { $provaPath }), '--out', $jsonPath, '--year', "$year", '--day', "$day", '--url', $provas[$i], '--gabarito', $gbOcr)
                    if ($usedOcr) { $pyArgs += @('--sha-pdf', $provaPath) }
                    $extractOutput = & $python $extractor @pyArgs 2>&1 | Out-String
                    Write-Output $extractOutput
                    if (Test-Path $jsonPath) { $stats = Get-QuestionStats $jsonPath }
                }

                if ($stats.total -eq 0) {
                    $reason = if ($extractOutput -match 'motivo=([a-z_]+)') { $Matches[1] } else { 'ocr_sem_extracao' }
                    $summary += "| $label | $($provas[$i]) | $reason | 0 | 0 |"
                    Write-Output "$label OCR_SEM_EXTRACAO $reason"
                } else {
                    $env:FUVEST_YEAR = "$year"
                    $env:FUVEST_JSON = $jsonPath
                    & pnpm.cmd fuvest:import 2>&1 | Out-String | Write-Output
                    $mode = if ($usedOcr) { 'OCR' } else { 'texto' }
                    $summary += "| $label | $($provas[$i]) | $mode | $($stats.total) | $($stats.answers) |"
                    Write-Output "$label IMPORT_OK total=$($stats.total) gabarito=$($stats.answers)"
                }
            } catch {
                $message = $_.Exception.Message -replace '\|', '\|'
                $summary += "| $label | $($provas[$i]) | ERRO: $message | 0 | 0 |"
                Write-Output "$label ERRO $message"
            }
            Remove-Item $provaPath, $provaOcr, $gbPath, $gbOcr, $jsonPath -Force -ErrorAction SilentlyContinue
        }
    } catch {
        $message = $_.Exception.Message -replace '\|', '\|'
        $summary += "| $year | - | ERRO: $message | 0 | 0 |"
        Write-Output "$year ERRO $message"
    }
}

$report = @(
    '# Fuvest - anos recuperados com OCR local',
    '',
    'OCR com Tesseract 5.4 (por) aplicado somente quando a extracao de texto falhou.',
    'Um PDF por vez, apagado ao final. Nada foi inventado.',
    '',
    '| ano/dia | arquivo | modo | questoes | com gabarito |',
    '|---|---|---|---|---|'
) + $summary + @('', '')
Set-Content -Path $reportPath -Value $report -Encoding utf8
Write-Output "RELATORIO_OCR $reportPath"
