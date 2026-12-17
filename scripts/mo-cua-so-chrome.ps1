# Mo lai cua so Chrome dang bi thu nho (khong cuop chuot/ban phim). Cua so thu nho thi Claude
# khong chup man hinh, khong bam duoc. Dung boi task tai-ads-shopee-hang-thang (17/12/2026).
Add-Type @"
using System; using System.Text; using System.Runtime.InteropServices;
public class CuaSo {
  public delegate bool P(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(P p, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
}
"@
$script:n = 0
[void][CuaSo]::EnumWindows({ param($h, $l)
  if ([CuaSo]::IsWindowVisible($h) -and [CuaSo]::IsIconic($h)) {
    $s = New-Object Text.StringBuilder 300; [void][CuaSo]::GetWindowText($h, $s, 300)
    if ($s.ToString() -like '*Google Chrome*') { [void][CuaSo]::ShowWindow($h, 4); $script:n++ }
  }
  return $true }, [IntPtr]::Zero)
"Da mo lai $script:n cua so Chrome."
