// Ferramentas de imagem usadas por scripts/preparar-logo.ps1 (System.Drawing, C# 5 para rodar no PowerShell 5.1).
using System;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;

public static class LogoTools
{
    static byte[] Read(Bitmap b, out int stride)
    {
        var d = b.LockBits(new Rectangle(0, 0, b.Width, b.Height), ImageLockMode.ReadOnly, PixelFormat.Format32bppArgb);
        stride = d.Stride;
        var buf = new byte[stride * b.Height];
        Marshal.Copy(d.Scan0, buf, 0, buf.Length);
        b.UnlockBits(d);
        return buf;
    }

    static Bitmap Write(byte[] buf, int w, int h)
    {
        var b = new Bitmap(w, h, PixelFormat.Format32bppArgb);
        var d = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.WriteOnly, PixelFormat.Format32bppArgb);
        Marshal.Copy(buf, 0, d.Scan0, buf.Length);
        b.UnlockBits(d);
        return b;
    }

    static double Clamp01(double v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    static byte ToByte(double v) { return (byte)(v < 0 ? 0 : v > 255 ? 255 : Math.Round(v)); }

    /// Mediana das cores numa faixa da borda: é a cor do fundo.
    public static int[] BorderColor(Bitmap src, int margin)
    {
        int stride; var buf = Read(src, out stride);
        var rs = new System.Collections.Generic.List<int>();
        var gs = new System.Collections.Generic.List<int>();
        var bs = new System.Collections.Generic.List<int>();
        for (int y = 0; y < src.Height; y += 2)
            for (int x = 0; x < src.Width; x += 2)
            {
                if (x >= margin && y >= margin && x < src.Width - margin && y < src.Height - margin) continue;
                int i = y * stride + x * 4;
                bs.Add(buf[i]); gs.Add(buf[i + 1]); rs.Add(buf[i + 2]);
            }
        rs.Sort(); gs.Sort(); bs.Sort();
        int n = rs.Count;
        return new int[] { rs[n / 2], gs[n / 2], bs[n / 2], rs[0], gs[0], bs[0], rs[n - 1], gs[n - 1], bs[n - 1] };
    }

    /// Remove o fundo por "cor para alfa": separa quanto de cada pixel é fundo e devolve a cor
    /// do desenho sem a mistura com o marfim, para não sobrar halo claro nas bordas.
    /// noise: abaixo disso é ruído do JPEG (vira transparente). full: acima disso fica opaco.
    public static Bitmap RemoveBackground(Bitmap src, int br, int bg, int bb, double noise, double full)
    {
        int stride; var buf = Read(src, out stride);
        int w = src.Width, h = src.Height;
        var B = new double[] { bb, bg, br }; // ordem BGRA
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                int i = y * stride + x * 4;
                double a = 0;
                for (int c = 0; c < 3; c++)
                {
                    double v = buf[i + c], k = B[c];
                    // Tudo no desenho é mais escuro que o marfim; pixels mais claros são ruído do JPEG.
                    double ac = v < k ? (k - v) / k : 0;
                    if (ac > a) a = ac;
                }
                a = Clamp01((a - noise) / (full - noise));
                if (a <= 0) { buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0; continue; }
                for (int c = 0; c < 3; c++)
                    buf[i + c] = ToByte((buf[i + c] - (1 - a) * B[c]) / a);
                buf[i + 3] = ToByte(a * 255);
            }
        return Write(buf, w, h);
    }

    /// Versão para fundo escuro: o azul-marinho vira marfim; o dourado fica como está.
    /// "Calor" (R - B) separa os dois: marinho é negativo, dourado é bem positivo.
    public static Bitmap ForDarkBackground(Bitmap src, int ir, int ig, int ib)
    {
        int stride; var buf = Read(src, out stride);
        var I = new double[] { ib, ig, ir };
        for (int i = 0; i < buf.Length; i += 4)
        {
            if (buf[i + 3] == 0) continue;
            double t = Clamp01((buf[i + 2] - buf[i] - 10) / 70.0); // 0 = marinho, 1 = dourado
            for (int c = 0; c < 3; c++)
                buf[i + c] = ToByte(I[c] + (buf[i + c] - I[c]) * t);
        }
        return Write(buf, src.Width, src.Height);
    }

    /// Mantém só o que está dentro de um círculo (borda suave), para recortar o monograma.
    public static Bitmap CircleMask(Bitmap src, double cx, double cy, double r, double feather)
    {
        int stride; var buf = Read(src, out stride);
        for (int y = 0; y < src.Height; y++)
            for (int x = 0; x < src.Width; x++)
            {
                double d = Math.Sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                double m = Clamp01((r - d) / feather);
                int i = y * stride + x * 4 + 3;
                buf[i] = ToByte(buf[i] * m);
            }
        return Write(buf, src.Width, src.Height);
    }

    /// Mantém só os pixels claros (as letras, na versão para fundo escuro) dentro do retângulo.
    /// O dourado (R - B alto) e tudo fora do retângulo ficam transparentes.
    public static Bitmap KeepLight(Bitmap src, Rectangle r, int maxWarmth)
    {
        int stride; var buf = Read(src, out stride);
        for (int y = 0; y < src.Height; y++)
            for (int x = 0; x < src.Width; x++)
            {
                int i = y * stride + x * 4;
                bool inside = r.Contains(x, y);
                if (!inside || buf[i + 2] - buf[i] > maxWarmth) buf[i + 3] = 0;
            }
        return Write(buf, src.Width, src.Height);
    }

    /// Remove fragmentos: mantém só as formas conectadas com área >= minFraction da maior.
    /// A borda suave (alfa baixo) é mantida até 2 px das formas que ficaram.
    public static Bitmap KeepLargeShapes(Bitmap src, int alphaMin, double minFraction)
    {
        int stride; var buf = Read(src, out stride);
        int w = src.Width, h = src.Height;
        var label = new int[w * h];
        var areas = new System.Collections.Generic.List<int>();
        areas.Add(0);
        var stack = new System.Collections.Generic.Stack<int>();
        for (int p = 0; p < w * h; p++)
        {
            if (label[p] != 0 || buf[(p / w) * stride + (p % w) * 4 + 3] <= alphaMin) continue;
            int id = areas.Count, area = 0;
            label[p] = id; stack.Push(p);
            while (stack.Count > 0)
            {
                int q = stack.Pop(); area++;
                int qx = q % w, qy = q / w;
                for (int k = 0; k < 4; k++)
                {
                    int nx = qx + (k == 0 ? 1 : k == 1 ? -1 : 0), ny = qy + (k == 2 ? 1 : k == 3 ? -1 : 0);
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    int n = ny * w + nx;
                    if (label[n] == 0 && buf[ny * stride + nx * 4 + 3] > alphaMin) { label[n] = id; stack.Push(n); }
                }
            }
            areas.Add(area);
        }
        int max = 0; foreach (var a in areas) if (a > max) max = a;
        var keep = new bool[w * h];
        for (int p = 0; p < w * h; p++) keep[p] = label[p] != 0 && areas[label[p]] >= max * minFraction;
        const int R = 2;
        for (int y = 0; y < h; y++)
            for (int x = 0; x < w; x++)
            {
                bool near = false;
                for (int dy = -R; dy <= R && !near; dy++)
                    for (int dx = -R; dx <= R && !near; dx++)
                    {
                        int nx = x + dx, ny = y + dy;
                        if (nx >= 0 && ny >= 0 && nx < w && ny < h && keep[ny * w + nx]) near = true;
                    }
                if (!near) buf[y * stride + x * 4 + 3] = 0;
            }
        return Write(buf, w, h);
    }

    /// Devolve ao monograma o dourado que está "entre" partes das letras (filete no meio da haste,
    /// seta cruzando o T): pixels quentes com letra a até R px dos dois lados, na horizontal ou na vertical.
    /// As linhas do globo, que ficam fora das letras, não passam no teste.
    public static Bitmap AddSandwichedGold(Bitmap letters, Bitmap full, Rectangle r, int R, int minWarmth)
    {
        int ls; var lb = Read(letters, out ls);
        int fs; var fb = Read(full, out fs);
        int w = letters.Width, h = letters.Height;
        var outb = (byte[])lb.Clone();
        Func<int, int, bool> isLetter = (x, y) => x >= 0 && y >= 0 && x < w && y < h && lb[y * ls + x * 4 + 3] > 100;
        for (int y = r.Top; y < r.Bottom; y++)
            for (int x = r.Left; x < r.Right; x++)
            {
                int i = y * fs + x * 4;
                if (fb[i + 3] < 30 || fb[i + 2] - fb[i] < minWarmth || lb[y * ls + x * 4 + 3] > 100) continue;
                bool left = false, right = false, up = false, down = false;
                for (int d = 1; d <= R; d++)
                {
                    left |= isLetter(x - d, y); right |= isLetter(x + d, y);
                    up |= isLetter(x, y - d); down |= isLetter(x, y + d);
                }
                if ((left && right) || (up && down))
                    for (int c = 0; c < 4; c++) outb[y * ls + x * 4 + c] = fb[i + c];
            }
        return Write(outb, w, h);
    }

    /// Centraliza num quadrado e desenha um anel fino em volta (o monograma do cabeçalho e dos ícones).
    public static Bitmap Ringed(Bitmap letters, Rectangle r, double padding, Color ring, double ringWidth)
    {
        int side = (int)Math.Ceiling(Math.Max(r.Width, r.Height) * (1 + 2 * padding));
        var dst = new Bitmap(side, side, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dst))
        {
            g.Clear(Color.Transparent);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.DrawImage(letters, new Rectangle((side - r.Width) / 2, (side - r.Height) / 2, r.Width, r.Height), r, GraphicsUnit.Pixel);
            if (ringWidth > 0)
            {
                float w = (float)(side * ringWidth);
                using (var pen = new Pen(ring, w))
                    g.DrawEllipse(pen, w / 2, w / 2, side - w, side - w);
            }
        }
        return dst;
    }

    /// Menor retângulo com pixels visíveis.
    public static Rectangle Bounds(Bitmap src, int alphaMin)
    {
        int stride; var buf = Read(src, out stride);
        int x0 = src.Width, y0 = src.Height, x1 = -1, y1 = -1;
        for (int y = 0; y < src.Height; y++)
            for (int x = 0; x < src.Width; x++)
                if (buf[y * stride + x * 4 + 3] > alphaMin)
                {
                    if (x < x0) x0 = x; if (x > x1) x1 = x;
                    if (y < y0) y0 = y; if (y > y1) y1 = y;
                }
        return x1 < 0 ? Rectangle.Empty : Rectangle.FromLTRB(x0, y0, x1 + 1, y1 + 1);
    }

    /// Recorta e centraliza num quadrado transparente com margem (padding em fração do lado).
    public static Bitmap SquareCrop(Bitmap src, Rectangle r, double padding)
    {
        int side = (int)Math.Ceiling(Math.Max(r.Width, r.Height) * (1 + 2 * padding));
        var dst = new Bitmap(side, side, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dst))
        {
            g.Clear(Color.Transparent);
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, new Rectangle((side - r.Width) / 2, (side - r.Height) / 2, r.Width, r.Height), r, GraphicsUnit.Pixel);
        }
        return dst;
    }

    public static Bitmap Crop(Bitmap src, Rectangle r)
    {
        var dst = new Bitmap(r.Width, r.Height, PixelFormat.Format32bppArgb);
        using (var g = Graphics.FromImage(dst))
        {
            g.CompositingMode = CompositingMode.SourceCopy;
            g.DrawImage(src, new Rectangle(0, 0, r.Width, r.Height), r, GraphicsUnit.Pixel);
        }
        return dst;
    }

    /// Redimensiona com qualidade alta. O alvo é pré-multiplicado para não escurecer as bordas transparentes.
    public static Bitmap Resize(Bitmap src, int w, int h)
    {
        var dst = new Bitmap(w, h, PixelFormat.Format32bppPArgb);
        using (var g = Graphics.FromImage(dst))
        using (var attr = new ImageAttributes())
        {
            attr.SetWrapMode(WrapMode.TileFlipXY);
            g.Clear(Color.Transparent);
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.SmoothingMode = SmoothingMode.HighQuality;
            g.CompositingQuality = CompositingQuality.HighQuality;
            g.DrawImage(src, new Rectangle(0, 0, w, h), 0, 0, src.Width, src.Height, GraphicsUnit.Pixel, attr);
        }
        return dst;
    }

    /// Desenha a imagem sobre um fundo sólido (ícones, imagem de compartilhamento, prévias).
    public static Bitmap OnBackground(int w, int h, Color bg, Bitmap fg, Rectangle dest, int radius)
    {
        var dst = new Bitmap(w, h, PixelFormat.Format32bppPArgb);
        using (var g = Graphics.FromImage(dst))
        using (var attr = new ImageAttributes())
        {
            attr.SetWrapMode(WrapMode.TileFlipXY);
            g.Clear(Color.Transparent);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.PixelOffsetMode = PixelOffsetMode.HighQuality;
            g.CompositingQuality = CompositingQuality.HighQuality;
            using (var brush = new SolidBrush(bg))
            {
                if (radius <= 0) g.FillRectangle(brush, 0, 0, w, h);
                else
                {
                    using (var path = new GraphicsPath())
                    {
                        int d = radius * 2;
                        path.AddArc(0, 0, d, d, 180, 90);
                        path.AddArc(w - d, 0, d, d, 270, 90);
                        path.AddArc(w - d, h - d, d, d, 0, 90);
                        path.AddArc(0, h - d, d, d, 90, 90);
                        path.CloseFigure();
                        g.FillPath(brush, path);
                    }
                }
            }
            g.DrawImage(fg, dest, 0, 0, fg.Width, fg.Height, GraphicsUnit.Pixel, attr);
        }
        return dst;
    }

    public static void SaveJpeg(Bitmap b, string path, long quality)
    {
        ImageCodecInfo codec = null;
        foreach (var c in ImageCodecInfo.GetImageEncoders()) if (c.MimeType == "image/jpeg") codec = c;
        using (var p = new EncoderParameters(1))
        {
            p.Param[0] = new EncoderParameter(System.Drawing.Imaging.Encoder.Quality, quality);
            using (var flat = new Bitmap(b.Width, b.Height, PixelFormat.Format24bppRgb))
            {
                using (var g = Graphics.FromImage(flat)) { g.Clear(Color.White); g.DrawImage(b, 0, 0, b.Width, b.Height); }
                flat.Save(path, codec, p);
            }
        }
    }
}
