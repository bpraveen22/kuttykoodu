Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile('C:\Users\Admin\.gemini\antigravity\brain\d683356e-6820-4c5d-9044-56d3997047ba\.user_uploaded\media_1791522298890.png')
Write-Host "Top-left: $($img.GetPixel(0,0))"
Write-Host "Top-right: $($img.GetPixel(250,0))"
Write-Host "Bottom-left: $($img.GetPixel(0,116))"
Write-Host "Bottom-right: $($img.GetPixel(250,116))"
Write-Host "Right-mid: $($img.GetPixel(240,50))"
Write-Host "Center: $($img.GetPixel(125,58))"
$img.Dispose()

