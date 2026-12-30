# Avvia l'app dal menu Start e controlla che il messaggio su WebView2 mancante si legga davvero. La usa prova-app.ps1.
param([string]$Famiglia, [string]$Foto)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
Start-Process explorer.exe "shell:AppsFolder\$Famiglia!App"
$testo = ''
for ($i = 0; $i -lt 60 -and $testo -notmatch 'WebView2'; $i++) {
  Start-Sleep -Milliseconds 500
  foreach ($p in @(Get-Process InTurno -ErrorAction SilentlyContinue)) {
    $cond = New-Object System.Windows.Automation.PropertyCondition ([System.Windows.Automation.AutomationElement]::ProcessIdProperty), $p.Id
    $testo = (@([System.Windows.Automation.AutomationElement]::RootElement.FindAll('Descendants', $cond)) | ForEach-Object { $_.Current.Name }) -join ' | '
  }
}
$b = [Windows.Forms.SystemInformation]::VirtualScreen
$img = New-Object Drawing.Bitmap $b.Width, $b.Height
[Drawing.Graphics]::FromImage($img).CopyFromScreen($b.Location, [Drawing.Point]::Empty, $b.Size)
$img.Save("$Foto\7-senza-webview2.png")
Get-Process InTurno -ErrorAction SilentlyContinue | Stop-Process -Force
if ($testo -notmatch 'WebView2') { Write-Output "Messaggio non trovato. Testo: $testo"; exit 1 }
Write-Output "OK  senza WebView2 compare il messaggio: $testo"
