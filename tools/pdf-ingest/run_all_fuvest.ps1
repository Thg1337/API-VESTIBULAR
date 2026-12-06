$ErrorActionPreference = 'Continue'
$env:PATH = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:PATH
$root = (Get-Location).Path
$python = Join-Path $root 'tools\pdf-ingest\.venv\Scripts\python.exe'
$extractor = Join-Path $root 'tools\pdf-ingest\extract_fuvest.py'
$tmp = Join-Path $root 'data\tmp'
# Relatorio consolidado completo x relatorio de um segundo passe parcial.
$reportPath = if ($args.Count -gt 0) { Join-Path $root 'reports\fuvest_pendentes.md' } else { Join-Path $root 'reports\fuvest_todos_anos.md' }
$summary = @()
# Anos ja processados e validados separadamente (nao reprocessar).
$skip = @(2020, 2022, 2023, 2024, 2025, 2026)
$ua = @{'User-Agent'='Mozilla/5.0 (enem-open-api-research/0.1)'}

if (-not (Test-Path $python)) { throw "Python venv ausente: $python" }
if (-not (Test-Path $tmp)) { New-Item -ItemType Directory -Path $tmp | Out-Null }

function Get-DocIndex([string]$url) {
    if ($url -match '(?:dia|exame|gab)[_-]?([1-9])') { return [int]$Matches[1] }
    return 1
}

# Uso: ./run_all_fuvest.ps1 [ano ...] - sem argumentos processa 1977..2021.
$years = if ($args.Count -gt 0) { @($args | ForEach-Object { [int]$_ }) } else { @(1977..2021) }
foreach ($year in $years) {
    if ($skip -contains $year) { continue }
    Start-Sleep -Seconds 2
    try {
        $pageUrl = "https://www.fuvest.br/acervo-vestibular-$year/"
        $page = Invoke-WebRequest -Uri $pageUrl -UseBasicParsing -TimeoutSec 60 -Headers $ua
        $links = [regex]::Matches($page.Content, 'href=["'']([^"'']+\.pdf)["'']') | ForEach-Object { $_.Groups[1].Value }

        # Nomes reais observados: fuvest_1985_prova_primeira_fase.pdf,
        # fuvest1977-fase1-prova-exame1.pdf, fuvest_2019_primeira_fase.pdf,
        # fuvest_2021_primeira_fase.pdf, fuvest_2006_1fase_prova_V.pdf.
        $provas = @($links | Where-Object {
            $_ -match 'primeira_fase|primeira|1fase|fase1|exame' -and
            $_ -notmatch 'gab|notas|locais|analise|corte|coment|resol|convoc|manual|indice|discriminacao|resultado'
        } | Sort-Object { Get-DocIndex $_ })
        # Gabaritos tambem aparecem como fuv2019.gabarito.oficial.pdf (sem "fase").
        $gabs = @($links | Where-Object {
            $_ -match 'gab' -and $_ -notmatch 'analise|coment|resol|manual'
        } | Sort-Object { Get-DocIndex $_ })
        # Quando ha gabarito original e retificado, usar o retificado (_cor).
        if (@($gabs | Where-Object { $_ -match '_cor' }).Count -gt 0) {
            $gabs = @($gabs | Where-Object { $_ -match '_cor' })
        }

        if ($provas.Count -eq 0) {
            $summary += "| $year | sem URL de prova na pagina | 0 |"
            Write-Output "$year SEM_URL"
            continue
        }

        $anoTotal = 0
        for ($i = 0; $i -lt $provas.Count; $i++) {
            $day = $i + 1
            if ($gabs.Count -eq $provas.Count) { $gb = $gabs[$i] }
            elseif ($gabs.Count -eq 1 -and $provas.Count -eq 1) { $gb = $gabs[0] }
            else { $gb = $null }

            $provaPath = Join-Path $tmp "fuvest_${year}_dia${day}_prova.pdf"
            $gbPath = Join-Path $tmp "fuvest_${year}_dia${day}_gabarito.pdf"
            $jsonPath = Join-Path $tmp "fuvest_${year}_dia${day}_f1.json"

            Start-Sleep -Seconds 2
            Invoke-WebRequest -Uri $provas[$i] -OutFile $provaPath -UseBasicParsing -TimeoutSec 90 -Headers $ua
            if ($gb) {
                Start-Sleep -Seconds 2
                Invoke-WebRequest -Uri $gb -OutFile $gbPath -UseBasicParsing -TimeoutSec 90 -Headers $ua
            }

            $env:PYTHONIOENCODING = 'utf-8'
            $pyArgs = @('--pdf', $provaPath, '--out', $jsonPath, '--year', "$year", '--url', $provas[$i], '--day', "$day")
            if ($gb) { $pyArgs += @('--gabarito', $gbPath) }
            $extractOutput = & $python $extractor @pyArgs 2>&1 | Out-String
            Write-Output $extractOutput
            $parsed = Get-Content $jsonPath -Raw -Encoding utf8 | ConvertFrom-Json
            $count = @($parsed.questions).Count
            if ($count -eq 0) {
                $reason = if ($extractOutput -match 'motivo=([a-z_]+)') { $Matches[1] } else { 'formato_nao_extraido' }
                $summary += "| $year (dia $day) | $reason | 0 |"
                Write-Output "$year dia$day SEM_EXTRACAO $reason"
            } else {
                $env:FUVEST_YEAR = "$year"
                $env:FUVEST_JSON = $jsonPath
                & pnpm.cmd fuvest:import 2>&1 | Out-String | Write-Output
                $anoTotal += $count
                $gbLabel = if ($gb) { 'com gabarito' } else { 'sem gabarito publicado' }
                $summary += "| $year (dia $day) | $($provas[$i]) - $gbLabel | $count |"
                Write-Output "$year dia$day OK $count ($gbLabel)"
            }
            Remove-Item $provaPath, $gbPath, $jsonPath -Force -ErrorAction SilentlyContinue
        }
        if ($anoTotal -gt 0) { Write-Output "ANO $year TOTAL $anoTotal" }
    } catch {
        $message = $_.Exception.Message -replace '\|', '\|'
        $summary += "| $year | ERRO: $message | 0 |"
        Write-Output "$year ERRO $message"
        Get-ChildItem (Join-Path $tmp "fuvest_${year}_*") -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue
    }
}

$report = @(
    '# Fuvest - escala de anos (execucao local)',
    '',
    'Todos os PDFs processados um por vez em data/tmp e apagados. Nada publicado: institutions.publish = 0.',
    '',
    '| ano | URL da prova / motivo | questoes extraidas |',
    '|---|---|---|'
) + $summary + @('', 'Anos 2020 e 2022-2026 ja processados separadamente.', '')
Set-Content -Path $reportPath -Value $report -Encoding utf8
Write-Output "RELATORIO_FINAL $reportPath"
