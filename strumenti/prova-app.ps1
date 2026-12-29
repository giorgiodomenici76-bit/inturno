# Installa il pacchetto e usa l'app vera, con Internet bloccato (vedi prova-app.mjs). Solo per i computer di GitHub:
# aggiunge un certificato di prova e regole del firewall.
#   pwsh strumenti/prova-app.ps1 -Uscita uscita -Foto foto [-Prima vecchio.msixbundle]
param([string]$Uscita = 'uscita', [string]$Foto = 'foto', [string]$Prima)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
if (-not $env:GITHUB_ACTIONS) { throw 'Da usare solo su GitHub Actions' }
$p = Get-Content "$PSScriptRoot/../store/pacchetto.json" -Raw | ConvertFrom-Json
New-Item -ItemType Directory -Force $Foto | Out-Null
$bin = (Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\signtool.exe" | Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1).FullName
$cert = New-SelfSignedCertificate -Type Custom -Subject $p.editore -KeyUsage DigitalSignature -CertStoreLocation Cert:\CurrentUser\My `
  -TextExtension '2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}'
Export-Certificate -Cert $cert -FilePath "$env:RUNNER_TEMP/prova.cer" | Out-Null
Import-Certificate -FilePath "$env:RUNNER_TEMP/prova.cer" -CertStoreLocation Cert:\LocalMachine\TrustedPeople | Out-Null
Import-Certificate -FilePath "$env:RUNNER_TEMP/prova.cer" -CertStoreLocation Cert:\LocalMachine\Root | Out-Null
function Installa($file) {
  $copia = "$env:RUNNER_TEMP/$([guid]::NewGuid().ToString('N')).msixbundle"
  Copy-Item $file $copia
  & $bin sign /fd SHA256 /sha1 $cert.Thumbprint $copia | Out-Host
  powershell -NoProfile -Command "`$ErrorActionPreference='Stop'; Add-AppxPackage '$copia'; Get-AppxPackage $($p.nome) | Format-List Name,Version,PackageFamilyName,Status" | Out-Host
}
if ($Prima) { Installa $Prima }
Installa (Get-ChildItem "$Uscita/*.msixbundle").FullName

# porta di controllo per la prova, solo per questo programma
$chiave = 'HKCU:\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments'
New-Item $chiave -Force | Out-Null
Set-ItemProperty $chiave 'InTurno.exe' '--remote-debugging-port=9222'
# niente Internet per WebView2 e per l'app
Get-ChildItem "${env:ProgramFiles(x86)}\Microsoft\EdgeWebView\Application\*\msedgewebview2.exe" | ForEach-Object {
  New-NetFirewallRule -DisplayName "prova $($_.Directory.Name)" -Direction Outbound -Program $_.FullName -Action Block | Out-Null }
$env:FAMIGLIA = powershell -NoProfile -Command "(Get-AppxPackage $($p.nome)).PackageFamilyName"
$env:FOTO = (Resolve-Path $Foto).Path
node "$PSScriptRoot/prova-app.mjs"
