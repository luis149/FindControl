# DEC122: solo inspección de APK local. No instala, inicia app ni toca cuentas.
param([Parameter(Mandatory=$true)][string]$Folder)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$evidence=(Resolve-Path (Join-Path $root $Folder)).Path
$pre=Get-Content -LiteralPath (Join-Path $evidence 'preflight.json') -Raw | ConvertFrom-Json
$apk=Join-Path $root 'frontend/android/app/build/outputs/apk/debug/app-debug.apk'
$sdk='C:\Users\Hp\AppData\Local\Android\Sdk\build-tools\36.0.0'
$before=Join-Path $evidence 'installed-before.apk'
$signature=@(& java -jar (Join-Path $sdk 'lib/apksigner.jar') verify --verbose --print-certs $apk)
if($LASTEXITCODE -ne 0){throw 'SIGNATURE_INVALID'}
$match=[regex]::Match(($signature -join "`n"),'certificate SHA-256 digest: ([0-9a-f]+)')
if(-not $match.Success -or $match.Groups[1].Value -ne $pre.certificate_sha256){throw 'CERTIFICATE_CHANGED'}
$permissions=@(& (Join-Path $sdk 'aapt.exe') dump permissions $apk | Sort-Object)
if($LASTEXITCODE -ne 0 -or (($permissions -join "`n") -ne (@($pre.permissions|Sort-Object) -join "`n"))){throw 'PERMISSIONS_CHANGED'}
$beforeManifest=@(& (Join-Path $sdk 'aapt.exe') dump xmltree $before AndroidManifest.xml)
if($LASTEXITCODE -ne 0){throw 'BEFORE_MANIFEST_FAILED'}
$afterManifest=@(& (Join-Path $sdk 'aapt.exe') dump xmltree $apk AndroidManifest.xml)
if($LASTEXITCODE -ne 0 -or ($beforeManifest -join "`n") -ne ($afterManifest -join "`n")){throw 'MANIFEST_CHANGED_REVIEW_REQUIRED'}
$zip=[IO.Compression.ZipFile]::OpenRead($apk)
$previous=[IO.Compression.ZipFile]::OpenRead($before)
$sha=[Security.Cryptography.SHA256]::Create()
function EntryHash($entry){
  $stream=$entry.Open()
  try{return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLower()}finally{$stream.Dispose()}
}
try{
  $www=(Resolve-Path (Join-Path $root 'frontend/www')).Path
  $files=@(Get-ChildItem -LiteralPath $www -Recurse -File)
  $public=@($zip.Entries|Where-Object{$_.FullName.StartsWith('assets/public/') -and -not $_.FullName.EndsWith('/')})
  if($public.Count -ne $files.Count+3){throw 'UNEXPECTED_ASSET_COUNT'}
  $combined=''
  foreach($file in $files){
    $name=$file.FullName.Substring($www.Length+1).Replace('\','/')
    $entry=$zip.GetEntry('assets/public/'+$name)
    if(-not $entry -or (EntryHash $entry) -ne (Get-FileHash -Algorithm SHA256 -LiteralPath $file.FullName).Hash.ToLower()){throw 'WEB_ASSET_MISMATCH'}
    if($name.EndsWith('.js')){
      $reader=New-Object IO.StreamReader($entry.Open())
      try{$combined+=$reader.ReadToEnd()}finally{$reader.Dispose()}
    }
  }
  foreach($extra in @('cordova.js','cordova_plugins.js','planning-fixture.js')){
    $entry=$zip.GetEntry('assets/public/'+$extra);$old=$previous.GetEntry('assets/public/'+$extra)
    if(-not $entry -or -not $old -or (EntryHash $entry) -ne (EntryHash $old)){throw 'EXTRA_ASSET_CHANGED'}
  }
  foreach($asset in @('assets/brand/fincontrol-mark.webp','assets/illustrations/wallet.svg','assets/illustrations/assistant-cat.svg')){
    if(-not $zip.GetEntry('assets/public/'+$asset)){throw 'APPROVED_ARTWORK_MISSING'}
  }
  if($combined -notmatch 'assistant-cat.svg' -or $combined -notmatch 'choice-panel' -or $combined -notmatch 'balance-waves'){throw 'APPROVED_UI_MISSING'}
  if($combined -match '__designReview|demo-category|review-profile@example.test|GEMINI_API_KEY|OPENAI_API_KEY|DB_PASSWORD|BEGIN PRIVATE KEY|AIza[A-Za-z0-9_-]{20,}'){throw 'PRIVATE_OR_REVIEW_CONTENT'}
  if(@($zip.Entries|Where-Object{$_.FullName -match '(^|/)\.env($|\.)|receipt-fixtures|camera-normalizer-fixtures|paddle-ocr-trial|pelusita-concept'}).Count -gt 0){throw 'PRIVATE_OR_TEST_ASSETS'}
  $artifact=Join-Path $root ('FinControl-diseno-mascota-'+$pre.id+'-debug.apk')
  $inputStream=[IO.File]::OpenRead($apk)
  try{
    $outputStream=[IO.File]::Open($artifact,[IO.FileMode]::CreateNew)
    try{$inputStream.CopyTo($outputStream)}finally{$outputStream.Dispose()}
  }finally{$inputStream.Dispose()}
  $report=[ordered]@{run_id=$pre.id;artifact=$artifact;sha256=(Get-FileHash -Algorithm SHA256 -LiteralPath $artifact).Hash.ToLower();bytes=(Get-Item -LiteralPath $artifact).Length;certificate_sha256=$pre.certificate_sha256;signature_verified=$true;permissions_unchanged=$true;manifest_identical=$true;www_assets_verified=$files.Count;public_assets=$public.Count;unchanged_existing_extras=@('cordova.js','cordova_plugins.js','planning-fixture.js');logo_wallet_mascot_present=$true;synthetic_entry_absent=$true;backend_env_not_read=$true}
  $json=$report|ConvertTo-Json -Depth 4
  $outputStream=[IO.File]::Open((Join-Path $evidence 'apk-verified.json'),[IO.FileMode]::CreateNew)
  try{$bytes=[Text.Encoding]::UTF8.GetBytes($json);$outputStream.Write($bytes,0,$bytes.Length)}finally{$outputStream.Dispose()}
  Write-Output $json
}finally{$zip.Dispose();$previous.Dispose();$sha.Dispose()}
