Add-Type -AssemblyName System.Drawing
$img = [System.Drawing.Bitmap]::FromFile('C:\Users\Admin\.gemini\antigravity\brain\d683356e-6820-4c5d-9044-56d3997047ba\.user_uploaded\media_1791522298890.png')

for ($x = 0; $x -lt $img.Width; $x += 10) {
    $coloredCount = 0
    for ($y = 0; $y -lt $img.Height; $y++) {
        $c = $img.GetPixel($x, $y)
        # Check if significantly non-white
        if ($c.R -lt 220 -or $c.G -lt 220 -or $c.B -lt 220) {
            $coloredCount++
        }
    }
    Write-Host "X=$x has $coloredCount colored pixels"
}
$img.Dispose()

