Add-Type -AssemblyName System.Drawing

$src = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-brand-logo.png'
$dest2x = 'C:\Users\Admin\Desktop\PRAVEEN WEBSITE\KuttyKoodu_ReactJS\public\images\admin-brand-logo-hd.png'

$bytes = [System.IO.File]::ReadAllBytes($src)
$ms = New-Object System.IO.MemoryStream(,$bytes)
$srcImg = [System.Drawing.Bitmap]::FromStream($ms)

$targetW = $srcImg.Width * 3
$targetH = $srcImg.Height * 3

$destImg = New-Object System.Drawing.Bitmap($targetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($destImg)
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
$g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
$g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality

$g.DrawImage($srcImg, 0, 0, $targetW, $targetH)
$g.Dispose()

$destImg.Save($dest2x, [System.Drawing.Imaging.ImageFormat]::Png)
$destImg.Dispose()
$srcImg.Dispose()
$ms.Dispose()

Write-Host "Created HD logo ($targetW x $targetH) at $dest2x"

