Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile('C:\Users\Admin\.gemini\antigravity\brain\d683356e-6820-4c5d-9044-56d3997047ba\.user_uploaded\media_1791522298890.png')

$minX = $img.Width
$maxX = 0
$minY = $img.Height
$maxY = 0

# The actual logo has colorful / darker pixels (R < 240, or G < 240, or B < 240)
# But exclude borders by skipping the outermost 2 pixels if they are near-white
for ($y = 2; $y -lt ($img.Height - 2); $y++) {
    for ($x = 2; $x -lt ($img.Width - 2); $x++) {
        $c = $img.GetPixel($x, $y)
        # Background is white/offwhite: R > 240 and G > 240 and B > 240
        $isBackground = ($c.R -gt 238 -and $c.G -gt 238 -and $c.B -gt 238)
        if (-not $isBackground) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

Write-Host "Real Logo Bounds: minX=$minX, maxX=$maxX, minY=$minY, maxY=$maxY"
Write-Host "Width=$($maxX - $minX), Height=$($maxY - $minY)"

# Add 2px padding
$pad = 2
$cropX = [Math]::Max(0, $minX - $pad)
$cropY = [Math]::Max(0, $minY - $pad)
$cropW = [Math]::Min($img.Width - $cropX, ($maxX - $minX) + ($pad * 2))
$cropH = [Math]::Min($img.Height - $cropY, ($maxY - $minY) + ($pad * 2))

$rect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
$cropped = $img.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$dest = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-logo.png'
$cropped.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
$cropped.Dispose()
$img.Dispose()

Write-Host "Cropped logo saved to $dest successfully with dimensions $cropW x $cropH"

