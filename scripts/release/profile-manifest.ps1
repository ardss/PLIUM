function Get-PLIUMProfileManifest([string]$Root) {
  $manifest = [System.Collections.Generic.Dictionary[string,string]]::new([StringComparer]::Ordinal)
  if (-not (Test-Path -LiteralPath $Root)) { return ,$manifest }
  $base = (Get-Item -LiteralPath $Root -Force -ErrorAction Stop)
  if (-not $base.PSIsContainer -or ($base.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw 'Profile root is not a regular directory.'
  }
  $pending = [System.Collections.Generic.Stack[string]]::new()
  $pending.Push($base.FullName)
  while ($pending.Count) {
    foreach ($item in Get-ChildItem -LiteralPath ($pending.Pop()) -Force -ErrorAction Stop) {
      if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Profile contains a linked path; refusing to follow it.' }
      if ($item.PSIsContainer) { $pending.Push($item.FullName); continue }
      $relative = $item.FullName.Substring($base.FullName.Length + 1)
      $manifest.Add($relative, (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256 -ErrorAction Stop).Hash)
    }
  }
  return ,$manifest
}

function Assert-PLIUMProfileManifest($Expected, $Actual) {
  if ($Expected.Count -ne $Actual.Count) { throw 'Profile file count changed.' }
  foreach ($path in $Expected.Keys) {
    if (-not $Actual.ContainsKey($path) -or $Actual[$path] -cne $Expected[$path]) {
      throw 'Profile snapshot is missing an original file or its content changed.'
    }
  }
}
