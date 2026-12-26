Add-Type -AssemblyName System.Drawing

$src = 'C:\Users\Admin\.gemini\antigravity\brain\d683356e-6820-4c5d-9044-56d3997047ba\.user_uploaded\media_1791522298890.png'
$dest = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-brand-logo.png'

# Read file bytes to avoid file lock
$bytes = [System.IO.File]::ReadAllBytes($src)
$ms = New-Object System.IO.MemoryStream(,$bytes)
$img = [System.Drawing.Bitmap]::FromStream($ms)

$minX = $img.Width
$maxX = 0
$minY = $img.Height
$maxY = 0

for ($y = 0; $y -lt $img.Height; $y++) {
    for ($x = 0; $x -lt $img.Width; $x++) {
        $c = $img.GetPixel($x, $y)
        # Check if colored pixel (not white or transparent)
        if ($c.R -lt 220 -or $c.G -lt 220 -or $c.B -lt 220) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

Write-Host "True logo pixel bounds: X from $minX to $maxX, Y from $minY to $maxY"
Write-Host "Logo actual size: width=$($maxX - $minX) px, height=$($maxY - $minY) px"

# Add 2px border margin
$pad = 2
$cropX = [Math]::Max(0, $minX - $pad)
$cropY = [Math]::Max(0, $minY - $pad)
$cropW = [Math]::Min($img.Width - $cropX, ($maxX - $minX) + ($pad * 2))
$cropH = [Math]::Min($img.Height - $cropY, ($maxY - $minY) + ($pad * 2))

$rect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
$cropped = $img.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

# Save to destination
$cropped.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)

$cropped.Dispose()
$img.Dispose()
$ms.Dispose()

Write-Host "Saved perfect cropped logo ($cropW x $cropH) to $dest"

