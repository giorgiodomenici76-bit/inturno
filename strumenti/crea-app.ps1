# Costruisce InTurno per Windows con tutti i file dentro. Serve Windows con .NET SDK e Windows SDK (su GitHub ci sono già).
#   pwsh strumenti/crea-app.ps1 -Uscita uscita
# Crea: InTurno-<versione>.msixbundle (per lo Store, che lo firma) e InTurno-<versione>-prova.zip (si apre senza installare).
param([string]$Uscita = 'uscita')
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$radice = Split-Path $PSScriptRoot
$p = Get-Content "$radice/store/pacchetto.json" -Raw | ConvertFrom-Json
$app = Get-Content "$radice/store/app.json" -Raw | ConvertFrom-Json
$v = $app.versione
$breve = $v -replace '\.0$', '' # 2.9.0 si mostra «2.9», 2.9.1 per intero
if (-not (Select-String -Path "$radice/index.html" -SimpleMatch "versione $breve " -Quiet)) { throw "index.html non mostra la versione $breve" }

New-Item -ItemType Directory -Force $Uscita | Out-Null
$Uscita = (Resolve-Path $Uscita).Path
$lavoro = Join-Path ([IO.Path]::GetTempPath()) "inturno-$([guid]::NewGuid().ToString('N'))"
$exe = "$lavoro/InTurno"; $pk = "$lavoro/pacchetto"; $bundle = "$lavoro/bundle"
New-Item -ItemType Directory $pk, $bundle | Out-Null

dotnet publish "$radice/windows/InTurno.csproj" -c Release -o $exe "-p:Version=$v"
Remove-Item "$exe/*.xml", "$exe/*.Wpf.dll" -ErrorAction SilentlyContinue
foreach ($f in 'InTurno.exe', 'app/index.html', 'app/privacy.html', 'app/privacy-en.html', 'app/inter.woff2', 'runtimes/win-x64/native/WebView2Loader.dll') {
  if (-not (Test-Path "$exe/$f")) { throw "Manca $f" }
}
Compress-Archive $exe "$Uscita/InTurno-$v-prova.zip" -Force

$sdk = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\10.*\x64\makeappx.exe" | Sort-Object { [version]$_.Directory.Parent.Name } | Select-Object -Last 1
$bin = $sdk.DirectoryName
Copy-Item "$exe/*" $pk -Recurse
Copy-Item "$radice/windows/Images" $pk -Recurse
$xml = Get-Content "$radice/windows/AppxManifest.xml" -Raw
$valori = @{ NOME = $p.nome; EDITORE = $p.editore; NOMEAPP = $p.nomeApp; NOMEEDITORE = $p.nomeEditore; VERSIONE = $v }
foreach ($k in $valori.Keys) { $xml = $xml.Replace("@$k@", $valori[$k]) }
Set-Content "$pk/AppxManifest.xml" $xml -Encoding utf8
& "$bin/makepri.exe" createconfig /cf "$lavoro/pri.xml" /dq it-IT /o
# un solo resources.pri: senza questo le icone finirebbero in pacchetti separati
(Get-Content "$lavoro/pri.xml" -Raw) -replace '(?s)<packaging>.*?</packaging>', '' | Set-Content "$lavoro/pri.xml" -Encoding utf8
& "$bin/makepri.exe" new /pr $pk /cf "$lavoro/pri.xml" /mn "$pk/AppxManifest.xml" /of "$pk/resources.pri" /o
& "$bin/makeappx.exe" pack /d $pk /p "$bundle/InTurno-$v.msix" /o
$file = Join-Path $Uscita $app.pacchetto.Replace('{versione}', $v)
& "$bin/makeappx.exe" bundle /d $bundle /p $file /bv "$v.0" /o
Remove-Item $lavoro -Recurse -Force
Get-ChildItem $Uscita | ForEach-Object { "$($_.Name): $([math]::Round($_.Length / 1KB)) KB" }
