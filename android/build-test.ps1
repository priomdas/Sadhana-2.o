param([string]$Gradle="$PSScriptRoot/gradlew.bat",[switch]$Offline)
$ErrorActionPreference='Stop'
if(!(Test-Path "$env:USERPROFILE/.android/debug.keystore")){throw 'Restore the original test keystore first'}
Push-Location $PSScriptRoot
try{
 $base=[int](ConvertFrom-StringData (Get-Content version.properties -Raw)).versionCode
 $next=$base+1
 $demo=Join-Path $PSScriptRoot 'build/demo'
 New-Item -ItemType Directory -Force $demo | Out-Null
 foreach($v in $next,$base){
  $options=@('assembleDebug',"-PtestCode=$v")
  if($v -eq $base){$options+='-PofflineDemo=true'}
  if($Offline){$options+='--offline'}
  try{ $ErrorActionPreference='Continue'; & $Gradle @options }finally{ $ErrorActionPreference='Stop' }
  if($LASTEXITCODE){throw 'Gradle failed'}
  $apk=(Get-ChildItem "$env:TEMP/sadhana-android-400/build/outputs/apk/debug/*.apk"|Select-Object -First 1).FullName
  .\prepare.ps1 -Apk $apk -Notes .\notes-internal.json
  if(!(Test-Path "build/internal-$v.json")){throw 'Unexpected version'}
  if($v -eq $next){
   Copy-Item "build/internal-$next.json" "$demo/internal.json"
   Copy-Item "build/Sadhana-$next.apk" "$demo/internal.apk"
  }
 }
}finally{Pop-Location}