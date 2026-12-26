Add-Type -AssemblyName System.Drawing

$src = 'C:\Users\Admin\.gemini\antigravity\brain\d683356e-6820-4c5d-9044-56d3997047ba\.user_uploaded\media_1791522298890.png'
$dest = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-logo.png'
$destRaw = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-logo-full.png'

# Also copy raw version
Copy-Item -Path $src -Destination $destRaw -Force

$img = [System.Drawing.Bitmap]::FromFile($src)
$minX = $img.Width
$maxX = 0
$minY = $img.Height
$maxY = 0

for ($y = 0; $y -lt $img.Height; $y++) {
    for ($x = 0; $x -lt $img.Width; $x++) {
        $c = $img.GetPixel($x, $y)
        if (($c.R -lt 248 -or $c.G -lt 248 -or $c.B -lt 248) -and $c.A -gt 20) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}

Write-Output "Bounds: minX=$minX, maxX=$maxX, minY=$minY, maxY=$maxY"

# Add small 4px padding around logo
$pad = 4
$cropX = [Math]::Max(0, $minX - $pad)
$cropY = [Math]::Max(0, $minY - $pad)
$cropW = [Math]::Min($img.Width - $cropX, ($maxX - $minX) + ($pad * 2))
$cropH = [Math]::Min($img.Height - $cropY, ($maxY - $minY) + ($pad * 2))

Write-Output "Cropping to: $cropX, $cropY, width=$cropW, height=$cropH"

$rect = New-Object System.Drawing.Rectangle($cropX, $cropY, $cropW, $cropH)
$cropped = $img.Clone($rect, $img.PixelFormat)

$img.Dispose()

$cropped.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
$cropped.Dispose()

Write-Output "Successfully saved cropped admin logo to $dest"

