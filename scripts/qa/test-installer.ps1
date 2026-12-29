param([Parameter(Mandatory=$true)][string]$Root)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath $Root).ProviderPath
$token = Get-Content -LiteralPath (Join-Path $root 'qa-marker.txt') -Raw
$name = 'PLIUM-QA-' + $token
if ($token -notmatch '^[a-f0-9]{32}$' -or (Split-Path -Leaf $root) -cne $name -or
    (Split-Path -Parent $root) -ine (Resolve-Path -LiteralPath $env:TEMP).ProviderPath -or
    ((Get-Item -LiteralPath $root -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'QA root guard failed' }
$meta = Get-Content -LiteralPath (Join-Path $root 'installer-build.json') -Raw | ConvertFrom-Json
if ($meta.root -ine $root -or $meta.name -cne $name -or $meta.token -cne $token) { throw 'QA build receipt invalid' }
$install = Join-Path $root 'installed'
$exe = Join-Path $install "$name.exe"
$uninstaller = Join-Path $install "Uninstall $name.exe"
$repo = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).ProviderPath
$env:QA_ID = "com.ardss.plium.qa.$token"
$guid = & node -e "const {UUID}=require(require('path').join(process.argv[1],'node_modules','builder-util-runtime')); console.log(UUID.v5(process.env.QA_ID,UUID.parse('50e065bc-3134-11e6-9bab-38c9862bdaf3')))" $repo
if ($LASTEXITCODE -ne 0 -or $guid -notmatch '^[a-f0-9-]{36}$') { throw 'registry identity failed' }
$reg = "HKCU:\Software\$guid"
$unreg = "HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\$guid"
if ((Test-Path -LiteralPath $reg) -or (Test-Path -LiteralPath $unreg) -or (Test-Path -LiteralPath $install) -or (Test-Path -LiteralPath (Join-Path $root 'profile'))) { throw 'fresh QA target must be absent; do not reuse' }
$z = 'C:\Program Files\7-Zip\7z.exe'
if (-not (Test-Path -LiteralPath $z)) { throw '7-Zip required for static archive verification' }
$artifacts = @{}
$results = [Collections.Generic.List[object]]::new()
function Hash($p) { (Get-FileHash -LiteralPath $p -Algorithm SHA256).Hash }
function Assert-QAPath($p) {
  $resolved=(Resolve-Path -LiteralPath $p).ProviderPath
  if (-not $resolved.StartsWith($root+'\',[StringComparison]::OrdinalIgnoreCase) -or
      ((Get-Item -LiteralPath $resolved -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'QA path boundary failed' }
}
function Assert-NoQAProcess {
  if (Get-Process -Name $name -ErrorAction SilentlyContinue) { throw 'QA app still running; will not stop any process' }
}
# Preflight both archives before any installer runs. No arbitrary installer
# argument or registry path can be supplied by callers.
foreach ($version in @('1.0.0','1.0.1')) {
  $configPath = Join-Path $root "config-$version.json"
  $config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
  $record = @($meta.artifacts | Where-Object version -eq $version)
  if ($record.Count -ne 1 -or $record[0].appId -cne $env:QA_ID -or
      $config.appId -cne $env:QA_ID -or $config.productName -cne $name -or $config.executableName -cne $name -or
      -not $config.nsis.oneClick -or $config.nsis.perMachine -ne $false -or $config.nsis.allowElevation -ne $false -or
      $config.nsis.runAfterFinish -ne $false -or $config.nsis.createDesktopShortcut -ne $false -or $config.nsis.createStartMenuShortcut -ne $false -or
      $config.nsis.deleteAppDataOnUninstall -ne $false -or $config.nsis.include -or $config.nsis.script) { throw 'unsafe QA config' }
  $artifact = Join-Path $root "dist-$version\$name-$version.exe"
  $unpacked = Join-Path $root "dist-$version\win-unpacked"
  Assert-QAPath $artifact; Assert-QAPath $unpacked
  if ($record[0].installer -ine $artifact -or $record[0].unpacked -ine $unpacked -or
      (Get-Item -LiteralPath $artifact).VersionInfo.ProductName -cne $name) { throw 'QA artifact identity invalid' }
  $audit = Join-Path $root "audit-$version"
  New-Item -ItemType Directory -Path $audit | Out-Null
  # Extract only nested payload, then verify the two actual application files.
  & $z x $artifact "-o$audit" -y '$PLUGINSDIR\app-64.7z' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'NSIS unpack failed' }
  $nested = Join-Path $audit '$PLUGINSDIR\app-64.7z'
  Assert-QAPath $nested
  $out = Join-Path $audit 'payload'
  & $z x $nested "-o$out" -y "$name.exe" 'resources\app.asar' | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'application payload unpack failed' }
  $appHash = Hash (Join-Path $out "$name.exe")
  $asarHash = Hash (Join-Path $out 'resources\app.asar')
  if ($appHash -ne (Hash (Join-Path $unpacked "$name.exe")) -or $asarHash -ne (Hash (Join-Path $unpacked 'resources\app.asar'))) { throw 'embedded payload hash mismatch' }
  $artifacts[$version] = @{ Path=$artifact; Hash=(Hash $artifact); AppHash=$appHash; AsarHash=$asarHash }
}
function ProfileManifest {
  $profile = Join-Path $root 'profile'
  if (-not (Test-Path -LiteralPath $profile)) { return @() }
  Assert-QAPath $profile
  $rows=@()
  foreach($relative in @('items.json','settings.json','payloads','images')) {
    $f=Join-Path $profile $relative
    if(Test-Path -LiteralPath $f) {
      Assert-QAPath $f
      $fi=Get-Item -LiteralPath $f
      foreach($x in $(if($fi.PSIsContainer){Get-ChildItem -LiteralPath $f -File -Recurse -Force}else{$fi})) {
        Assert-QAPath $x.FullName
        $rows += [pscustomobject]@{path=$x.FullName.Substring($profile.Length);hash=(Hash $x.FullName)}
      }
    }
  }
  @($rows | Sort-Object path)
}
function Run-Installer($version) {
  Assert-NoQAProcess
  $a=$artifacts[$version]
  if ((Hash $a.Path) -ne $a.Hash) { throw 'QA installer modified after static audit' }
  $before=ConvertTo-Json -InputObject @(ProfileManifest) -Compress
  if (Test-Path -LiteralPath $install) { Assert-QAPath $install }
  $proc=Start-Process -FilePath $a.Path -ArgumentList @('/S','/currentuser',"/D=$install") -WindowStyle Hidden -Wait -PassThru
  if ($proc.ExitCode -ne 0) { throw "QA installer exit $($proc.ExitCode)" }
  Assert-QAPath $install; Assert-QAPath $exe; Assert-QAPath $uninstaller
  Assert-NoQAProcess
  if ((Hash $exe) -ne $a.AppHash -or (Hash (Join-Path $install 'resources\app.asar')) -ne $a.AsarHash) { throw 'installed binaries mismatch' }
  $location=(Get-ItemProperty -LiteralPath $reg).InstallLocation
  $uninstallEntry=Get-ItemProperty -LiteralPath $unreg
  if ($location -ine $install -or $uninstallEntry.DisplayName -notlike "$name*" -or $uninstallEntry.DisplayVersion -ne $version -or $uninstallEntry.UninstallString -notlike "*$uninstaller*") { throw 'QA installer registry mismatch' }
  $after=ConvertTo-Json -InputObject @(ProfileManifest) -Compress
  if ($before -cne $after) { throw 'installer changed synthetic profile before launch' }
  $results.Add([pscustomobject]@{step='install';version=$version;sha=$a.Hash;appSha=$a.AppHash;asarSha=$a.AsarHash;exit=0;profileUnchanged=$true})
}
function Run-App($phase,$version) {
  Assert-NoQAProcess; Assert-QAPath $exe
  $env:PLIUM_QA_ROOT=$root;$env:PLIUM_QA_TOKEN=$token;$env:PLIUM_QA_PHASE=$phase
  $receipt=Join-Path $root "$phase-receipt.json"
  if (Test-Path -LiteralPath $receipt) { Assert-QAPath $receipt; Remove-Item -LiteralPath $receipt }
  $proc=Start-Process -FilePath $exe -WindowStyle Hidden -Wait -PassThru
  Assert-NoQAProcess
  if ($proc.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $receipt)) { throw "QA app exit $($proc.ExitCode)" }
  $r=Get-Content -LiteralPath $receipt -Raw | ConvertFrom-Json
  if (-not $r.ok -or $r.appVersion -ne $version -or $r.phase -ne $phase) { throw 'QA app receipt mismatch' }
  $results.Add([pscustomobject]@{step='app';version=$version;phase=$phase;receipt=$r})
}
try {
  Run-Installer '1.0.0'; Run-App 'write' '1.0.0'
  Run-Installer '1.0.1'; Run-App 'verify' '1.0.1'
  Run-Installer '1.0.0'; Run-App 'verify' '1.0.0'
  Assert-NoQAProcess; Assert-QAPath $uninstaller
  $uninstallHash=Hash $uninstaller
  $before=ConvertTo-Json -InputObject @(ProfileManifest) -Compress
  $proc=Start-Process -FilePath $uninstaller -ArgumentList '/S' -WindowStyle Hidden -Wait -PassThru
  if($proc.ExitCode -ne 0) { throw "QA uninstaller exit $($proc.ExitCode)" }
  $after=ConvertTo-Json -InputObject @(ProfileManifest) -Compress
  if($before -cne $after -or (Test-Path -LiteralPath $reg) -or (Test-Path -LiteralPath $unreg) -or (Test-Path -LiteralPath $exe)) { throw 'uninstall did not preserve profile/clean own registration' }
  $results.Add([pscustomobject]@{step='uninstall';sha=$uninstallHash;exit=0;profileUnchanged=$true;removedOwnRegistry=$true})
  'PASS QA-only NSIS fresh, upgrade, rollback, uninstall.'
} finally {
  $results | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath (Join-Path $root 'installer-lifecycle.json') -Encoding utf8NoBOM
}
