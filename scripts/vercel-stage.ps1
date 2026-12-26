# Assemble a minimum deployment tree without .env, signatures, Git metadata or test data.
param([ValidateSet('api','web')][string]$Service)
$ErrorActionPreference='Stop'
$api = $Service -eq 'api'
$src = if($api){'backend'}else{'frontend'}
$project = if($api){'nexus-api-manikant'}else{'nexus-ai-manikant'}
$dest=(Resolve-Path ".venv/release/$project").Path
if((Get-Content -Raw "$dest/.vercel/project.json" |ConvertFrom-Json).projectName -ne $project){throw 'Link the target project first'}
$paths=if($api){@('requirements.txt','index.py','.python-version','vercel.json')}else{@('package.json','package-lock.json','next.config.ts','proxy.ts','postcss.config.mjs','tsconfig.json','vercel.json')}
foreach($name in $paths){Copy-Item -LiteralPath "$src/$name" -Destination "$dest/$name"}
if(-not $api){
  [IO.Directory]::CreateDirectory("$dest/public") | Out-Null
  foreach($asset in @('tour-cover.webp','nexus-tour.mp4')){
    Copy-Item -LiteralPath "$src/public/$asset" -Destination "$dest/public/$asset"
  }
}
$base=(Resolve-Path "$src/app").Path
Get-ChildItem -LiteralPath $base -Recurse -File | Where-Object {$_.Extension -in '.ts','.tsx','.css','.svg','.py','.json','.txt','.woff2','.png','.md','.csv'} | ForEach-Object {
  $rel=[IO.Path]::GetRelativePath($base,$_.FullName)
  $file=Join-Path "$dest/app" $rel
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($file)) | Out-Null
  Copy-Item -LiteralPath $_.FullName -Destination $file
}
@('.env*','*.pem','*.key','*.p12','*.jks','*.pyc','__pycache__') |Set-Content -LiteralPath "$dest/.vercelignore"
Write-Output "$project deployment files staged."
