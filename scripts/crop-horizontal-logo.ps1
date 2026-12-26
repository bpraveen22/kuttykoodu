Add-Type -AssemblyName System.Drawing

$src = 'C:\Users\Admin\.gemini\antigravity\brain\d683356e-6820-4c5d-9044-56d3997047ba\.user_uploaded\media_1791523497445.png'
$dest = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-horizontal-logo.png'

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
        # Check non-white, non-transparent
        if (($c.R -lt 245 -or $c.G -lt 245 -or $c.B -lt 245) -and $c.A -gt 20) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

Write-Host "Bounds: minX=$minX, maxX=$maxX, minY=$minY, maxY=$maxY"
Write-Host "Width=$($maxX - $minX), Height=$($maxY - $minY)"

# Add 6px margin
$pad = 6
$cropX = [Math]::Max(0, $minX - $pad)
$cropY = [Math]::Max(0, $minY - $pad)
$cropW = [Math]::Min($img.Width - $cropX, ($maxX - $minX) + ($pad * 2))
$cropH = [Math]::Min($img.Height - $cropY, ($maxY - $minY) + ($pad * 2))

$rect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
$cropped = $img.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)

$cropped.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
$cropped.Dispose()
$img.Dispose()
$ms.Dispose()

Write-Host "Saved tightly cropped horizontal logo ($cropW x $cropH) to $dest"

