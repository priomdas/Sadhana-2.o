param(
 [Parameter(Mandatory=$true)][string]$Apk,
 [Parameter(Mandatory=$true)][string]$Notes,
 [ValidateSet('stable','internal')][string]$Channel='internal',
 [ValidateSet('optional','recommended','required')][string]$Importance='optional',
 [int]$Floor=1,
 [switch]$VerifyPublished
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$tools=Join-Path $env:ANDROID_HOME 'build-tools/35.0.0'
$apkPath=(Resolve-Path -LiteralPath $Apk).Path
$cert=& "$tools/apksigner.bat" verify --print-certs $apkPath
if($LASTEXITCODE -or !(($cert -join ' ') -match 'certificate SHA-256 digest: ([a-f0-9]{64})')){throw 'APK signature invalid'}
$fingerprint=$Matches[1]
$info=& "$tools/aapt.exe" dump badging $apkPath
if($LASTEXITCODE -or !($info[0] -match "^package: name='app\.sadhana\.practice' versionCode='(\d+)' versionName='(\d+\.\d+\.\d+)'")){throw 'Wrong package or version'}
$code=[int]$Matches[1]
$name=$Matches[2]
if(!(($info -join ' ') -match "sdkVersion:'(\d+)'")){throw 'Missing SDK'}
$sdk=[int]$Matches[1]
$debug=($info -join ' ') -match 'application-debuggable' -or ($cert -join ' ') -match 'Android Debug'
if($Floor -lt 1 -or $Floor -gt $code -or $sdk -lt 26){throw 'Invalid compatibility floor'}
$version=ConvertFrom-StringData (Get-Content "$PSScriptRoot/version.properties" -Raw)
if($Channel -eq 'stable'){
 if($debug -or $fingerprint -ne $env:SADHANA_CERT_SHA256 -or $name -ne $version.versionName -or $code -ne [int]$version.versionCode){throw 'Stable release must match pinned production signer and version.properties'}
 $prior=Get-Content "$root/public/android/stable.json" -Raw | ConvertFrom-Json
 if($prior.versionCode -ge $code){throw 'Increase versionCode'}
}else{
 if(!$debug -or $VerifyPublished){throw 'Internal builds stay local'}
 if($fingerprint -ne '42029541eec13000ff7c654c99b2202e7cbf6be2170989f9c6edc300c15ec4fb'){throw 'Unexpected test certificate'}
}
$changes=Get-Content -LiteralPath $Notes -Raw -Encoding UTF8 | ConvertFrom-Json
foreach($lang in 'en','bn','hi'){
 if($changes.$lang -isnot [array] -or !$changes.$lang.Count -or $changes.$lang.Count -gt 12){throw "Missing notes $lang"}
 foreach($note in $changes.$lang){if($note -isnot [string] -or !$note.Trim() -or $note.Length -gt 500){throw 'Invalid release note'}}
}
$dir=Join-Path $PSScriptRoot 'build'
New-Item -ItemType Directory -Force $dir | Out-Null
$dest=Join-Path $dir "Sadhana-$code.apk"
if($apkPath -ne $dest){Copy-Item -LiteralPath $apkPath -Destination $dest}
$hash=(Get-FileHash $dest -Algorithm SHA256).Hash.ToLowerInvariant()
$url="https://github.com/priomdas/Sadhana-2.o/releases/download/android-$Channel-$code/Sadhana-$code.apk"
$size=(Get-Item $dest).Length
if($size -gt 524288000){throw 'APK too large'}
$metadata=[ordered]@{schema=1;applicationId='app.sadhana.practice';channel=$Channel;versionCode=$code;versionName=$name;minimumVersionCode=$Floor;date=[datetime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ');importance=$Importance;minSdk=$sdk;bytes=$size;sha256=$hash;url=$url;notes=$changes}
if($VerifyPublished){
 $copy=Join-Path $dir "published-$code.apk"
 & curl.exe --fail --location --proto '=https' --proto-redir '=https' --max-redirs 1 --max-filesize $size --output $copy $url
 if($LASTEXITCODE -or (Get-FileHash $copy).Hash -ne $hash){throw 'Published file does not match'}
}
$output=if($Channel -eq 'internal'){"$dir/internal-$code.json"}elseif($VerifyPublished){"$dir/stable.verified.json"}else{"$dir/stable.draft.json"}
$json=ConvertTo-Json $metadata -Depth 6
if([Text.Encoding]::UTF8.GetByteCount($json) -ge 32768){throw 'Shorten notes'}
[IO.File]::WriteAllText($output,$json,[Text.UTF8Encoding]::new($false))
Write-Output "$output $hash signer=$fingerprint"
