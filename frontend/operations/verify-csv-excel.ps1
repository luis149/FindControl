param(
    [Parameter(Mandatory=$true)][string]$Id,
    [switch]$ConfirmSyntheticExcelReview
)
$ErrorActionPreference = 'Stop'
if (-not $ConfirmSyntheticExcelReview -or $Id -notmatch '^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$') {
    throw 'EXPLICIT_SYNTHETIC_EXCEL_REVIEW_REQUIRED'
}
$frontend = Split-Path $PSScriptRoot -Parent
$directory = Join-Path $frontend ".tools/csv-sheet-review-$Id"
$csv = Join-Path $directory 'fincontrol-sintetico.csv'
$manifest = Get-Content -Raw -LiteralPath (Join-Path $directory 'manifest.json') -Encoding UTF8 | ConvertFrom-Json
if ($manifest.format -ne 'FINCONTROL_CSV_SHEET_REVIEW_V1' -or $manifest.id -ne $Id -or
    (Get-FileHash -Algorithm SHA256 -LiteralPath $csv).Hash.ToLowerInvariant() -ne $manifest.sha256) {
    throw 'INVALID_SYNTHETIC_FIXTURE'
}
$report = [ordered]@{ id=$Id; phase=9; decision='DEC-065'; status='EN_PROGRESO'; stage='excel-start'
    synthetic_only=$true; real_excel=$false; existing_user_workbooks_accessed=$false
    no_cells_are_formulas=$false; unicode_and_multiline_verified=$false; amount_and_dates_verified=$false
    workbook_closed=$false; own_excel_quit_returned=$false; settings_restored=$false }
$excel = $null; $book = $null; $blank = $null; $owned = $false; $original = $null
$prior = @(Get-Process -Name EXCEL -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id)
function Check([bool]$value, [string]$code) { if (-not $value) { throw $code } }
function SafeText($value) { return ([string]$value).Replace("`r`n","`n") }
try {
    Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class FinControlCsvExcelWindow {
    [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
}
'@
    $excel = New-Object -ComObject Excel.Application
    [uint32]$excelPid = 0
    [FinControlCsvExcelWindow]::GetWindowThreadProcessId([IntPtr]$excel.Hwnd, [ref]$excelPid) | Out-Null
    Check ($excelPid -gt 0 -and $prior -notcontains [int]$excelPid) 'REFUSE_EXISTING_EXCEL_INSTANCE'
    $owned = $true
    $report.own_excel_pid = [int]$excelPid
    $report.excel_version = [string]$excel.Version
    $report.real_excel = $true
    Check ($excel.Workbooks.Count -eq 0) 'REFUSE_PREEXISTING_WORKBOOKS'
    $original = @{ DisplayAlerts=$excel.DisplayAlerts; EnableEvents=$excel.EnableEvents
        AutomationSecurity=$excel.AutomationSecurity; AskToUpdateLinks=$excel.AskToUpdateLinks }
    $excel.DisplayAlerts = $false; $excel.EnableEvents = $false
    $excel.AutomationSecurity = 3; $excel.AskToUpdateLinks = $false
    $blank = $excel.Workbooks.Add()
    $original.Calculation = $excel.Calculation
    $excel.Calculation = -4135 # Manual ANTES de importar; nunca ejecutar fórmulas de la factura/CSV.
    $report.stage = 'csv-import'
    $missing = [Type]::Missing
    # Importación General (no forzar todo como texto), UTF8, coma/doblecomilla y decimalpunto.
    $excel.Workbooks.OpenText($csv,65001,1,1,1,$false,$false,$false,$true,$false,$false,
        $missing,$missing,$missing,'.',',',$true,$false)
    $book = $excel.ActiveWorkbook
    Check ($book.FullName -eq $csv) 'UNEXPECTED_WORKBOOK'
    $sheet = $book.Worksheets.Item(1)
    Check ($sheet.UsedRange.Columns.Count -eq 7 -and $sheet.UsedRange.Rows.Count -eq ($manifest.rows.Count+1)) 'CSV_ROWS_COLUMNS_CHANGED'
    Check ($sheet.Cells.Item(1,4).Value2 -eq ('Categor'+[char]0x00ed+'a') -and
        $sheet.Cells.Item(1,5).Value2 -eq ('Descripci'+[char]0x00f3+'n')) 'UTF8_HEADER_CHANGED'
    $report.stage = 'cells-validation'
    for ($r=1; $r -le $manifest.rows.Count+1; $r++) {
        for ($c=1; $c -le 7; $c++) { Check ($sheet.Cells.Item($r,$c).HasFormula -eq $false) 'CSV_CELL_BECAME_FORMULA' }
    }
    $report.no_cells_are_formulas = $true
    for ($i=0; $i -lt $manifest.rows.Count; $i++) {
        $r = $i+2; $row = $manifest.rows[$i]
        Check ($sheet.Cells.Item($r,1).Value2 -eq $row.id) 'ID_CHANGED'
        Check ($sheet.Cells.Item($r,2).Value2 -eq $row.occurred_at) 'INSTANT_CHANGED'
        Check ($sheet.Cells.Item($r,3).Value2 -eq 'Gasto' -and $sheet.Cells.Item($r,7).Value2 -eq 'USD') 'TYPE_CURRENCY_CHANGED'
        $category = SafeText $sheet.Cells.Item($r,4).Value2
        Check (@((SafeText $row.category_name),("'"+(SafeText $row.category_name))) -ccontains $category) 'CATEGORY_TEXT_CHANGED'
        $description = SafeText $sheet.Cells.Item($r,5).Value2
        Check (@((SafeText $row.description),("'"+(SafeText $row.description))) -ccontains $description) 'DESCRIPTION_TEXT_CHANGED'
        $amount = [Convert]::ToDecimal($sheet.Cells.Item($r,6).Value2,[Globalization.CultureInfo]::InvariantCulture)
        Check ($amount.ToString('0.00',[Globalization.CultureInfo]::InvariantCulture) -eq $row.amount) 'AMOUNT_CHANGED'
    }
    $report.unicode_and_multiline_verified = $true
    $report.amount_and_dates_verified = $true
    $report.rows_verified = $manifest.rows.Count
    $report.status = 'EN_REVISION'; $report.stage = 'completed'
} catch {
    $report.status = 'BLOQUEADA'
    $message = $_.Exception.Message
    $report.failure_code = if ($message -match '^[A-Z0-9_]+$') { $message } else { 'EXCEL_REVIEW_FAILED' }
    $report.hresult = $_.Exception.HResult # Sin mensaje COM/ruta/stack/documentos del propietario.
    $global:LASTEXITCODE = 1
} finally {
    if ($owned -and $null -ne $excel) {
        try {
            if ($null -ne $book) { $book.Close($false); $report.workbook_closed=$true }
            if ($null -ne $original) {
                if ($original.ContainsKey('Calculation')) { $excel.Calculation=$original.Calculation }
                $excel.DisplayAlerts=$original.DisplayAlerts; $excel.EnableEvents=$original.EnableEvents
                $excel.AutomationSecurity=$original.AutomationSecurity; $excel.AskToUpdateLinks=$original.AskToUpdateLinks
                $report.settings_restored=$true
            }
            if ($null -ne $blank) { $blank.Close($false) }
        } catch { $report.cleanup_failed=$true; $report.status='BLOQUEADA'; $global:LASTEXITCODE=1 }
        try { $excel.Quit(); $report.own_excel_quit_returned=$true }
        catch { $report.cleanup_failed=$true; $report.status='BLOQUEADA'; $global:LASTEXITCODE=1 }
    }
    foreach ($item in @($sheet,$book,$blank,$excel)) {
        if ($null -ne $item -and [Runtime.InteropServices.Marshal]::IsComObject($item)) { [Runtime.InteropServices.Marshal]::ReleaseComObject($item) | Out-Null }
    }
    $sheet=$null; $book=$null; $blank=$null; $excel=$null
    [GC]::Collect(); [GC]::WaitForPendingFinalizers()
    $report.checked_at=[DateTime]::UtcNow.ToString('o')
    $destination = Join-Path (Split-Path $frontend -Parent) "docs/test-results/phase-09-csv-excel-$Id.json"
    $stream = [IO.File]::Open($destination,[IO.FileMode]::CreateNew,[IO.FileAccess]::Write,[IO.FileShare]::None)
    try {
        $writer = New-Object IO.StreamWriter($stream,(New-Object Text.UTF8Encoding($false)))
        $writer.WriteLine(($report | ConvertTo-Json -Depth 6)); $writer.Flush()
    } finally { if ($null -ne $writer) { $writer.Dispose() }; $stream.Dispose() }
    Write-Output "Excel CSV: $($report.status); etapa $($report.stage); informe phase-09-csv-excel-$Id.json."
}
if ($report.status -ne 'EN_REVISION') { exit 1 }
