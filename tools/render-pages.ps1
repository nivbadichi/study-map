# Turns chosen pages of a PDF into PNG images with Windows' own PDF renderer (no install needed).
# Used to cut slide figures for a course: figures/<module-id>/<name>.png
#
#   powershell -ExecutionPolicy Bypass -File tools\render-pages.ps1 -Pdf <file.pdf> -Pages 12,15 -OutDir <folder> [-Width 1400] [-Prefix p]
#
# Each page becomes <OutDir>\<Prefix><page>.png (page numbers as in a PDF viewer, starting at 1).
param(
  [Parameter(Mandatory = $true)][string]$Pdf,
  [Parameter(Mandatory = $true)][string[]]$Pages,
  [Parameter(Mandatory = $true)][string]$OutDir,
  [int]$Width = 1400,
  [string]$Prefix = 'p'
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Data.Pdf.PdfDocument, Windows.Data.Pdf, ContentType = WindowsRuntime]
$null = [Windows.Storage.Streams.InMemoryRandomAccessStream, Windows.Storage.Streams, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$type) {
  $task = $asTaskGeneric.MakeGenericMethod($type).Invoke($null, @($op))
  $task.Wait() | Out-Null
  $task.Result
}
function AwaitAction($op) {
  $m = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncAction' } | Select-Object -First 1
  $m.Invoke($null, @($op)).Wait() | Out-Null
}

$full = (Resolve-Path $Pdf).Path
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$outFull = (Resolve-Path $OutDir).Path
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($full)) ([Windows.Storage.StorageFile])
$doc = Await ([Windows.Data.Pdf.PdfDocument]::LoadFromFileAsync($file)) ([Windows.Data.Pdf.PdfDocument])

$nums = @($Pages | ForEach-Object { $_ -split '[,\s]+' } | Where-Object { $_ } | ForEach-Object { [int]$_ })
foreach ($n in $nums) {
  if ($n -lt 1 -or $n -gt $doc.PageCount) { Write-Warning "page $n is outside 1..$($doc.PageCount)"; continue }
  $page = $doc.GetPage([uint32]($n - 1))
  $opts = New-Object Windows.Data.Pdf.PdfPageRenderOptions
  $opts.DestinationWidth = [uint32]$Width
  $stream = New-Object Windows.Storage.Streams.InMemoryRandomAccessStream
  AwaitAction ($page.RenderToStreamAsync($stream, $opts))
  $net = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($stream.GetInputStreamAt(0))
  $target = Join-Path $outFull ("{0}{1}.png" -f $Prefix, $n)
  $fs = [System.IO.File]::Create($target)
  $net.CopyTo($fs); $fs.Close(); $net.Close()
  $page.Dispose()
  Write-Output $target
}
$doc = $null; [GC]::Collect(); [GC]::WaitForPendingFinalizers()
[System.Environment]::Exit(0)
