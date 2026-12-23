param($dir,$out,[int]$max=290,$script='scripts/mesure_couverture.mjs')
$p=Start-Process node -ArgumentList $script -WorkingDirectory $dir -NoNewWindow -PassThru -RedirectStandardOutput $out -RedirectStandardError "$out.err"; $p.PriorityClass='BelowNormal'
if(-not $p.WaitForExit($max*1000)){ Stop-Process -Id $p.Id; "TEMPS DEPASSE" }
[Console]::OutputEncoding=[Text.Encoding]::UTF8
Get-Content $out -Encoding utf8; Get-Content "$out.err" -Encoding utf8 | select -first 8
