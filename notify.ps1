# dsh-steam-sentry card: borderless, topmost, auto-dismissing.
# All user-facing text arrives through environment variables (Unicode-safe);
# this file stays ASCII so PowerShell 5.1 parses it identically everywhere.
$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$title = [string]$env:SS_TITLE
if ([string]::IsNullOrWhiteSpace($title)) { $title = 'Steam Workshop' }
$body = [string]$env:SS_BODY
$folder = [string]$env:SS_FOLDER
$ms = 12000
$parsed = 0
if ([int]::TryParse([string]$env:SS_MS, [ref]$parsed) -and $parsed -ge 1000) { $ms = $parsed }
$soundOn = [string]$env:SS_SOUND -ne '0'
$accentHex = [string]$env:SS_ACCENT
if ($accentHex -notmatch '^#[0-9a-fA-F]{6}$') { $accentHex = '#d79227' }

$bg = '#1d1f24'
$fg = '#f2f3f5'
$sub = '#b6bcc6'

$bgColor = [System.Drawing.ColorTranslator]::FromHtml($bg)
$fgColor = [System.Drawing.ColorTranslator]::FromHtml($fg)
$subColor = [System.Drawing.ColorTranslator]::FromHtml($sub)
$accentColor = [System.Drawing.ColorTranslator]::FromHtml($accentHex)

[System.Windows.Forms.Application]::EnableVisualStyles()

$width = 470
$padX = 22
$contentWidth = $width - $padX * 2

$titleFont = New-Object System.Drawing.Font('Segoe UI', 11.5, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Point)
$bodyFont = New-Object System.Drawing.Font('Segoe UI', 9.5, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Point)

$probe = New-Object System.Drawing.Bitmap(8, 8)
$graphics = [System.Drawing.Graphics]::FromImage($probe)
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::ClearTypeGridFit
$titleSize = $graphics.MeasureString($title, $titleFont, $contentWidth)
$bodySize = New-Object System.Drawing.SizeF(0, 0)
if (-not [string]::IsNullOrEmpty($body)) {
  $bodySize = $graphics.MeasureString($body, $bodyFont, $contentWidth)
}
$graphics.Dispose()
$probe.Dispose()

$titleHeight = [int][Math]::Ceiling($titleSize.Height)
$bodyHeight = [int][Math]::Ceiling($bodySize.Height)
if ($bodyHeight -gt 380) { $bodyHeight = 380 }
$height = 16 + $titleHeight + 10 + $bodyHeight + 16

$form = New-Object System.Windows.Forms.Form
$form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::None
$form.ShowInTaskbar = $false
$form.TopMost = $true
$form.StartPosition = [System.Windows.Forms.FormStartPosition]::Manual
$form.BackColor = $bgColor
$form.ForeColor = $fgColor
$form.Size = New-Object System.Drawing.Size($width, $height)
$form.AutoScaleMode = [System.Windows.Forms.AutoScaleMode]::None
$form.KeyPreview = $true
$form.Padding = New-Object System.Windows.Forms.Padding(0)

$accent = New-Object System.Windows.Forms.Panel
$accent.BackColor = $accentColor
$accent.Location = New-Object System.Drawing.Point(0, 0)
$accent.Size = New-Object System.Drawing.Size(5, $height)

$titleLabel = New-Object System.Windows.Forms.Label
$titleLabel.Text = $title
$titleLabel.Font = $titleFont
$titleLabel.ForeColor = $fgColor
$titleLabel.BackColor = [System.Drawing.Color]::Transparent
$titleLabel.AutoSize = $false
$titleLabel.Location = New-Object System.Drawing.Point($padX, 14)
$titleLabel.Size = New-Object System.Drawing.Size(($contentWidth - 26), ($titleHeight + 2))

$closeLabel = New-Object System.Windows.Forms.Label
$closeLabel.Text = 'x'
$closeLabel.Font = $bodyFont
$closeLabel.ForeColor = $subColor
$closeLabel.BackColor = [System.Drawing.Color]::Transparent
$closeLabel.AutoSize = $false
$closeLabel.TextAlign = [System.Drawing.ContentAlignment]::MiddleCenter
$closeLabel.Location = New-Object System.Drawing.Point(($width - 36), 12)
$closeLabel.Size = New-Object System.Drawing.Size(24, 24)

$bodyLabel = New-Object System.Windows.Forms.Label
$bodyLabel.Text = $body
$bodyLabel.Font = $bodyFont
$bodyLabel.ForeColor = $subColor
$bodyLabel.BackColor = [System.Drawing.Color]::Transparent
$bodyLabel.AutoSize = $false
$bodyLabel.Location = New-Object System.Drawing.Point($padX, (16 + $titleHeight + 10))
$bodyLabel.Size = New-Object System.Drawing.Size($contentWidth, $bodyHeight)

$form.Controls.Add($accent)
$form.Controls.Add($titleLabel)
$form.Controls.Add($closeLabel)
$form.Controls.Add($bodyLabel)

$area = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$form.Location = New-Object System.Drawing.Point(
  ($area.Right - $width - 18),
  ($area.Bottom - $height - 18)
)

$openFolder = {
  if (-not [string]::IsNullOrEmpty($folder)) {
    try {
      if (Test-Path -LiteralPath $folder) {
        Start-Process -FilePath 'explorer.exe' -ArgumentList ('"' + $folder + '"')
      }
    } catch {}
  }
  $form.Close()
}

$form.Add_Click($openFolder)
$titleLabel.Add_Click($openFolder)
$bodyLabel.Add_Click($openFolder)
$closeLabel.Add_Click({ $form.Close() })
$form.Add_KeyDown({ if ($_.KeyCode -eq [System.Windows.Forms.Keys]::Escape) { $form.Close() } })

$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = $ms
$timer.Add_Tick({
  $timer.Stop()
  $form.Close()
})
$timer.Start()

if ($soundOn) {
  try { [System.Media.SystemSounds]::Exclamation.Play() } catch {}
}

try {
  [System.Windows.Forms.Application]::Run($form)
} finally {
  $timer.Dispose()
  $titleFont.Dispose()
  $bodyFont.Dispose()
}

