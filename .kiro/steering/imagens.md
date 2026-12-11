# Imagens no contexto do chat

O chat rejeita a mensagem inteira quando alguma imagem tem mais de 8000 px de largura ou altura. Para evitar isso:

- Antes de abrir uma imagem com `read_file`, confira as dimensões dela. Só leia se os dois lados tiverem até 2000 px.
- Se a imagem for maior, gere uma cópia reduzida em `$env:TEMP` e leia a cópia. Nunca sobrescreva o arquivo original.
- Não leia imagens de `node_modules`, `dist` ou `.wrangler`.
- Prints de página inteira costumam passar de 8000 px de altura. Prefira capturas apenas da área visível.

Conferir e reduzir PNG/JPG no PowerShell:

```powershell
Add-Type -AssemblyName System.Drawing
$src = "caminho\da\imagem.png"
$img = [System.Drawing.Image]::FromFile((Resolve-Path $src).Path)
"$($img.Width)x$($img.Height)"
$max = 2000
# Use 1.0 (não 1): com inteiro o PowerShell escolhe Math.Min(int,int) e a escala vira 0.
$scale = [math]::Min(1.0, $max / [math]::Max($img.Width, $img.Height))
$nw = [int]($img.Width * $scale); $nh = [int]($img.Height * $scale)
$bmp = [System.Drawing.Bitmap]::new($nw, $nh)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.InterpolationMode = 'HighQualityBicubic'
$g.DrawImage($img, 0, 0, $nw, $nh)
$g.Dispose()
$bmp.Save("$env:TEMP\preview.png", [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose(); $img.Dispose()
```

Variáveis do PowerShell não diferenciam maiúsculas de minúsculas: `$w` e `$W` são a mesma variável.

O System.Drawing não abre WebP. Para WebP, leia as dimensões no cabeçalho do arquivo (chunks `VP8 `, `VP8L` ou `VP8X`) antes de decidir abrir.
