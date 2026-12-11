# Gera as versões da logo usadas no site a partir do arquivo original (fundo marfim).
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File scripts/preparar-logo.ps1 [-Previa]
# Roda num processo novo de propósito: o Add-Type não recarrega a classe numa sessão já aberta.
param(
  [string]$Origem = 'public/images/logo-conecta-mt-india.jpeg',
  [string]$Destino = 'public/brand',
  [switch]$Previa
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
Add-Type -AssemblyName System.Drawing
Add-Type -Path "$PSScriptRoot/logo-tools.cs" -ReferencedAssemblies System.Drawing

$navy = [System.Drawing.Color]::FromArgb(11, 27, 51)    # --navy
$ivory = [System.Drawing.Color]::FromArgb(247, 244, 236) # --ivory
$png = [System.Drawing.Imaging.ImageFormat]::Png
function Rect($x, $y, $w, $h) { [System.Drawing.Rectangle]::new($x, $y, $w, $h) }
function Save($bmp, $name) { $bmp.Save((Join-Path $Destino $name), $png); $bmp.Dispose() }

New-Item -ItemType Directory -Force $Destino | Out-Null
$src = [System.Drawing.Bitmap]::new((Resolve-Path $Origem).Path)

# 1. Fundo marfim -> transparente (cor do fundo medida na borda da imagem)
$bg = [LogoTools]::BorderColor($src, 120)
Write-Host "fundo: $($bg[0]),$($bg[1]),$($bg[2])"
$claro = [LogoTools]::RemoveBackground($src, $bg[0], $bg[1], $bg[2], 0.07, 0.45)
$src.Dispose()

# Recorta no conteúdo, com uma margem pequena
$b = [LogoTools]::Bounds($claro, 12)
Write-Host "conteudo: $b"
$tmp = [LogoTools]::SquareCrop($claro, $b, 0.03); $claro.Dispose(); $claro = $tmp
$escuro = [LogoTools]::ForDarkBackground($claro, $ivory.R, $ivory.G, $ivory.B)
$lado = $claro.Width
Write-Host "lado do emblema: $lado"

# 2. Monograma: só as letras "MTI" (claras) dentro de um anel dourado.
#    O retângulo das letras está em fração do emblema recortado (medido com uma régua sobre a prévia).
$box = Rect ([int]($lado * 0.245)) ([int]($lado * 0.33)) ([int]($lado * 0.51)) ([int]($lado * 0.33))
$tmp = [LogoTools]::KeepLight($escuro, $box, 60)
# Restos de moléculas e do contorno da engrenagem são pequenos; as letras são as formas grandes.
$tmp2 = [LogoTools]::KeepLargeShapes($tmp, 60, 0.03); $tmp.Dispose()
$letras = [LogoTools]::AddSandwichedGold($tmp2, $escuro, $box, [int]($lado * 0.012), 40); $tmp2.Dispose()
$lb = [LogoTools]::Bounds($letras, 40)
Write-Host "letras: $lb"
$gold = [System.Drawing.Color]::FromArgb(201, 162, 39) # --gold
$mono = @{
  escuro = [LogoTools]::Ringed($letras, $lb, 0.2, $gold, 0.04) # cabeçalho
  icone  = [LogoTools]::Ringed($letras, $lb, 0.06, $gold, 0)   # ícones: sem anel, letras maiores
}
$letras.Dispose()

if ($Previa) {
  $o = "$env:TEMP/logo-previa"; New-Item -ItemType Directory -Force $o | Out-Null
  foreach ($p in @(@('emblema-claro', $claro, $ivory), @('emblema-escuro', $escuro, $navy))) {
    $s = [LogoTools]::Resize($p[1], 900, 900)
    $f = [LogoTools]::OnBackground(900, 900, $p[2], $s, (Rect 0 0 900 900), 0); $f.Save("$o/$($p[0]).png", $png); $f.Dispose(); $s.Dispose()
  }
  # zoom 1:1 numa borda dourada sobre o marinho, para procurar halo claro
  $z = [LogoTools]::Crop($escuro, (Rect ([int]($lado * 0.55)) ([int]($lado * 0.6)) 700 450))
  $f = [LogoTools]::OnBackground(700, 450, $navy, $z, (Rect 0 0 700 450), 0); $f.Save("$o/zoom-borda.png", $png); $f.Dispose(); $z.Dispose()
  # monograma no tamanho real do cabeçalho (44 px) e ampliado
  $f = [System.Drawing.Bitmap]::new(600, 300)
  $g = [System.Drawing.Graphics]::FromImage($f); $g.Clear($navy)
  $g.InterpolationMode = 'HighQualityBicubic'
  $g.DrawImage($mono['escuro'], 20, 20, 260, 260)
  $x = 320
  foreach ($sz in 56, 44, 32, 16) { $s = [LogoTools]::Resize($mono['escuro'], $sz, $sz); $g.DrawImage($s, $x, 40, $sz, $sz); $x += $sz + 16; $s.Dispose() }
  $g.Dispose(); $f.Save("$o/monograma.png", $png); $f.Dispose()
  Write-Host "previa em $o"
  exit 0
}

# 3. Arquivos finais (tamanho 2x do maior uso na tela)
Save ([LogoTools]::Resize($escuro, 360, 360)) 'emblema-escuro.png'       # rodapé (180 px na tela)
Save ([LogoTools]::Resize($mono['escuro'], 128, 128)) 'monograma-escuro.png' # cabeçalho (44 px na tela)
Save ([LogoTools]::Resize($claro, 1600, 1600)) 'logo-conecta-mt-india-transparente.png' # para imprensa/download

# Ícones: letras sobre quadrado marinho (cantos arredondados; o iOS arredonda o apple-touch sozinho)
foreach ($i in @(@(32, 'favicon-32.png', 6), @(180, 'apple-touch-icon.png', 0), @(512, 'icon-512.png', 96))) {
  $sz = $i[0]; $pad = [int]($sz * 0.04)
  $s = [LogoTools]::Resize($mono['icone'], $sz - 2 * $pad, $sz - 2 * $pad)
  $f = [LogoTools]::OnBackground($sz, $sz, $navy, $s, (Rect $pad $pad ($sz - 2 * $pad) ($sz - 2 * $pad)), $i[2])
  $s.Dispose(); Save $f $i[1]
}

# Imagem de compartilhamento (1200x630): emblema claro centralizado sobre marfim
$s = [LogoTools]::Resize($claro, 540, 540)
$og = [LogoTools]::OnBackground(1200, 630, $ivory, $s, (Rect 330 45 540 540), 0)
[LogoTools]::SaveJpeg($og, (Join-Path $Destino 'og-image.jpg'), 88); $og.Dispose(); $s.Dispose()

$claro.Dispose(); $escuro.Dispose(); $mono['escuro'].Dispose(); $mono['icone'].Dispose()
Get-ChildItem $Destino | ForEach-Object { "{0,-42} {1,6} KB" -f $_.Name, [math]::Round($_.Length / 1KB) }
