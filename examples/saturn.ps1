# Run next to saturn.json in the portable folder or under examples in the repository.
param([string]$Workspace,[string]$Workshop,[string]$Report)
$ErrorActionPreference='Stop'
if(!$Workshop){$Workshop=Join-Path $PSScriptRoot 'Workshop.exe'}
if(!$Workspace){$Workspace=Join-Path (Split-Path (Resolve-Path -LiteralPath $Workshop).Path -Parent) 'Workspace'}
if(!(Test-Path -LiteralPath (Join-Path $Workspace 'project.json'))){
    if(Test-Path -LiteralPath (Join-Path $Workspace 'project.json.bak')){throw 'Restore existing project before continuing.'}
    & $Workshop init --workspace $Workspace | Out-Null
    if($LASTEXITCODE -ne 0){throw 'Workshop init failed'}
}
$params=@('saturn','--workspace',$Workspace,'--file',(Join-Path $PSScriptRoot 'saturn.json'))
if($Report){
    if(Test-Path -LiteralPath $Report){throw 'Choose a new report filename.'}
    $params+=@('--out',$Report)
}
& $Workshop @params
if($LASTEXITCODE -ne 0){throw 'Saturn V import failed'}
