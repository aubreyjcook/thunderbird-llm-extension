Add-Type -AssemblyName System.Drawing

function New-Icon {
  param(
    [int]$Size,
    [string]$Path
  )

  $bmp = New-Object System.Drawing.Bitmap $Size, $Size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = "AntiAlias"
  $g.Clear([System.Drawing.Color]::FromArgb(0, 0, 0, 0))

  $bg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 37, 99, 235))
  $fg = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
  $pad = [Math]::Max(1, [int]($Size * 0.08))
  $g.FillEllipse($bg, $pad, $pad, $Size - 2 * $pad, $Size - 2 * $pad)

  $fontSize = [Math]::Max(6, [int]($Size * 0.42))
  $font = New-Object System.Drawing.Font "Segoe UI", $fontSize, ([System.Drawing.FontStyle]::Bold)
  $sf = New-Object System.Drawing.StringFormat
  $sf.Alignment = "Center"
  $sf.LineAlignment = "Center"
  $rect = New-Object System.Drawing.RectangleF 0, 0, $Size, $Size
  $g.DrawString("AI", $font, $fg, $rect, $sf)

  $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)

  $g.Dispose()
  $bmp.Dispose()
  $font.Dispose()
  $bg.Dispose()
  $fg.Dispose()
}

$dir = Join-Path $PSScriptRoot "..\icons"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

foreach ($size in 16, 32, 48, 64, 128) {
  $path = Join-Path $dir ("icon-{0}.png" -f $size)
  New-Icon -Size $size -Path $path
  Write-Output $path
}
