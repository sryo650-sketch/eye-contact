# Lancer pendant scripts/endurance.mjs. On ne mesure que l’arbre de son Chrome de recette.
$ErrorActionPreference = 'Stop'
$runner = @(Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -match 'node.exe"\s+scripts[/\\]endurance\.mjs$' })
if ($runner.Count -ne 1) { throw 'Une seule recette doit être active.' }
$chrome = Get-CimInstance Win32_Process -Filter "Name='chrome.exe' AND ParentProcessId=$($runner[0].ProcessId)"
if (-not $chrome) { throw 'Chrome de recette introuvable.' }
$path = Join-Path $PWD $(if ($env:ENDURANCE_MEMORY) { $env:ENDURANCE_MEMORY } else { 'docs/proofs/E9.3/memoire-processus.json' })
$samples = [Collections.Generic.List[object]]::new()
while (Get-Process -Id $chrome.ProcessId -ErrorAction SilentlyContinue) {
    $children = @(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'")
    $ids = [Collections.Generic.HashSet[int]]::new()
    [void]$ids.Add($chrome.ProcessId)
    do {
        $count = $ids.Count
        foreach ($child in $children) {
            if ($ids.Contains($child.ParentProcessId)) { [void]$ids.Add($child.ProcessId) }
        }
    } while ($count -lt $ids.Count)
    $processes = @(Get-Process -Id @($ids) -ErrorAction SilentlyContinue)
    if (-not $processes.Count) { break }
    $renderIds = @($children | Where-Object { $_.CommandLine -match '--type=renderer' } | ForEach-Object ProcessId)
    $renderers = @($processes | Where-Object { $_.Id -in $renderIds })
    $samples.Add([ordered]@{
        utc = [DateTime]::UtcNow.ToString('o')
        processes = $processes.Count
        privateMiB = [Math]::Round(($processes | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB, 2)
        workingSetMiB = [Math]::Round(($processes | Measure-Object WorkingSet64 -Sum).Sum / 1MB, 2)
        rendererPrivateMiB = [Math]::Round(($renderers | Measure-Object PrivateMemorySize64 -Sum).Sum / 1MB, 2)
    })
    [IO.File]::WriteAllText($path, (ConvertTo-Json -InputObject $samples -Depth 3) + [Environment]::NewLine)
    Start-Sleep -Seconds 55
}
