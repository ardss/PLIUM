$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'profile-manifest.ps1')
$base = (Get-Item -LiteralPath ([IO.Path]::GetTempPath())).FullName
$root = Join-Path $base ('plium-manifest-test-' + [Guid]::NewGuid())
$profile = Join-Path $root 'profile'
New-Item -ItemType Directory -Path $profile | Out-Null
try {
  foreach ($name in @('items.json','Local State','payloads','images')) {
    $path = Join-Path $profile $name
    if ($name -in @('payloads','images')) {
      New-Item -ItemType Directory -Path $path | Out-Null
      $path = Join-Path $path 'synthetic'
    }
    Set-Content -LiteralPath $path -Value 'synthetic fixture'
  }
  $before = Get-PLIUMProfileManifest $profile
  if ($before.Count -ne 4) { throw 'Expected all four fixtures' }
  Assert-PLIUMProfileManifest $before (Get-PLIUMProfileManifest $profile)
  Set-Content -LiteralPath (Join-Path $profile 'payloads\synthetic') -Value 'modified'
  $rejected = $false
  try { Assert-PLIUMProfileManifest $before (Get-PLIUMProfileManifest $profile) } catch { $rejected = $true }
  if (-not $rejected) { throw 'Changed sidecar accepted' }
  Remove-Item -LiteralPath (Join-Path $profile 'images\synthetic')
  $rejected = $false
  try { Assert-PLIUMProfileManifest $before (Get-PLIUMProfileManifest $profile) } catch { $rejected = $true }
  if (-not $rejected) { throw 'Missing sidecar accepted' }
  $fixture = Join-Path $root 'not-an-installer.exe'
  Set-Content -LiteralPath $fixture -Value 'synthetic fixture, never executed'
  $script = Join-Path $PSScriptRoot 'install-local.ps1'
  $missing = & pwsh -NoProfile -NonInteractive -File $script -Installer $fixture 2>&1
  if ($LASTEXITCODE -eq 0 -or "$missing" -notmatch 'ExpectedSha256') { throw 'Missing checksum was not rejected' }
  $bad = & pwsh -NoProfile -NonInteractive -File $script -Installer $fixture -ExpectedSha256 ('0' * 64) 2>&1
  if ($LASTEXITCODE -eq 0 -or "$bad" -notmatch 'SHA-256 mismatch') { throw 'Mismatched checksum was not rejected' }
  'PASS: checksum refusal and full synthetic profile manifest'
} finally {
  if ((Resolve-Path -LiteralPath $root).ProviderPath -eq $root -and (Split-Path $root -Parent) -eq $base) {
    Remove-Item -LiteralPath $root -Recurse -Force
  }
}
