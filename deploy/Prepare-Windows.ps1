# Windows PowerShell 5.1. All changes stay beside this script.
# Dot sourcing only defines functions. It never prompts, downloads or launches.
function Get-LivingArtifacts {
    param([ValidateSet('Runtime','Full','Office')][string] $Mode)
    if ($Mode -ne 'Office') {
        [pscustomobject]@{
            Group='runtime'; Name='Python 3.14.11 Windows embeddable (AMD64)'
            File='python-3.14.11-embed-amd64.zip'; Size=12663205
            Url='https://www.python.org/ftp/python/3.14.11/python-3.14.11-embed-amd64.zip'
            License='https://docs.python.org/3.14/license.html'
            SHA256='52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964'
        }
    }
    if ($Mode -ne 'Runtime') {
        [pscustomobject]@{
            Group='office'; Name='lxml 6.2.1'
            File='lxml-6.2.1-cp314-cp314-win_amd64.whl'; Size=4143787
            Url='https://files.pythonhosted.org/packages/48/35/d901dff630dee146b0c3efeb4d1038c46bb30654bcb021d6f0f797bb4acc/lxml-6.2.1-cp314-cp314-win_amd64.whl'
            License='https://lxml.de/intro.html#license'
            SHA256='4507e3c6e0586c7d26aae76afe0c397a438f428ec8b9924ed60b2a482b6c24c7'
        }
        [pscustomobject]@{
            Group='office'; Name='pypdf 7.4.2'
            File='pypdf-7.4.2-py3-none-any.whl'; Size=441183
            Url='https://files.pythonhosted.org/packages/22/9e/d1dfa9f3fe72390050fff365c34137aab93f9d46771046fdd33ba0281ada/pypdf-7.4.2-py3-none-any.whl'
            License='https://github.com/py-pdf/pypdf/blob/main/LICENSE'
            SHA256='50c057d2928b337757944aff50d9da4f72666381f9f94f3684f490f1380bd3f7'
        }
        [pscustomobject]@{
            Group='office'; Name='python-docx 1.2.0'
            File='python_docx-1.2.0-py3-none-any.whl'; Size=252987
            Url='https://files.pythonhosted.org/packages/d0/00/1e03a4989fa5795da308cd774f05b704ace555a70f9bf9d3be057b680bcf/python_docx-1.2.0-py3-none-any.whl'
            License='https://github.com/python-openxml/python-docx/blob/master/LICENSE'
            SHA256='3fd478f3250fbbbfd3b94fe1e985955737c145627498896a8a6bf81f4baf66c7'
        }
        [pscustomobject]@{
            Group='office'; Name='typing_extensions 4.16.0'
            File='typing_extensions-4.16.0-py3-none-any.whl'; Size=45571
            Url='https://files.pythonhosted.org/packages/49/d3/b8441a820a491ddfc024b0b0cf0393375b75ea13866d9c66727e54c2fc80/typing_extensions-4.16.0-py3-none-any.whl'
            License='https://github.com/python/typing_extensions/blob/main/LICENSE'
            SHA256='481caa481374e813c1b176ada14e97f1f67a4539ce9cfeb3f350d78d6370c2e8'
        }
    }
}

# Windows PowerShell may inherit PowerShell 7 module paths. Hash locally without
# importing Microsoft.PowerShell.Utility or trusting the parent's module order.
function Get-LivingSha256 {
    param([string] $File)
    $hash = [Security.Cryptography.SHA256]::Create()
    try {
        $stream = [IO.File]::OpenRead($File)
        try { [BitConverter]::ToString($hash.ComputeHash($stream)).Replace('-', '') }
        finally { $stream.Dispose() }
    } finally { $hash.Dispose() }
}

function Assert-LivingWritable {
    param([string] $Root)
    $probe = [IO.Path]::Combine($Root, '.jl-write-' + [guid]::NewGuid().ToString('N'))
    try {
        $file = [IO.FileStream]::new($probe, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write,
            [IO.FileShare]::None, 1, [IO.FileOptions]::DeleteOnClose)
        try { $file.WriteByte(1) } finally { $file.Dispose() }
    } catch {
        throw '工作台目录无法写入。请重新解压到您有写入权限的本地短路径，例如 D:\Jiuliu，再双击 Start.cmd。'
    }
}

function Assert-LivingRuntime {
    param([string] $Folder)
    $pins = @{
        'python.exe'='FC50E7DA042C5AFDF66DE615DDEB8AEEA12BBFE098EDD81B82340DBD9D8D0DA6'
        'python314.dll'='B197419FE856549A3615D2040DE386ACA089B8C4A76905079DD2FED2BAD528B4'
        'python314.zip'='D0290F279047BEB72B5FA10DF41D20C7EA375BF0028BDD19454DEF713F9A2FD9'
        'python314._pth'='2ED7CCDA80E9E28AB5877902A9A325586C8A7B7B3E6731D944565BEE082E216C'
    }
    $errorText = '运行目录不完整或版本不符。请在全新解压的工作台目录选择 1 或 2。'
    if (-not [IO.Directory]::Exists($Folder) -or
        ([IO.File]::GetAttributes($Folder) -band [IO.FileAttributes]::ReparsePoint)) { throw $errorText }
    foreach ($entry in $pins.GetEnumerator()) {
        $path = [IO.Path]::Combine($Folder, $entry.Key)
        if (-not [IO.File]::Exists($path) -or
            ([IO.File]::GetAttributes($path) -band [IO.FileAttributes]::ReparsePoint) -or
            (Get-LivingSha256 $path) -ne $entry.Value) { throw $errorText }
    }
}

function Assert-LivingDestination {
    param([string] $Root, [ValidateSet('Runtime','Full','Office')][string] $Mode)
    if (-not [Environment]::Is64BitOperatingSystem) { throw '此版本仅适用 64 位 Windows x64。' }
    foreach ($path in @('launch.py','Start.cmd','app\jiuliu_agent_flow\studio\index.html','app\jiuliu_knowledge\__init__.py')) {
        if (-not [IO.File]::Exists([IO.Path]::Combine($Root,$path))) {
            throw '未找到完整的工作台。请把整份轻量包解压后再运行本工具。'
        }
    }
    Assert-LivingWritable $Root
    $runtime = [IO.Path]::Combine($Root,'runtime')
    $office = [IO.Path]::Combine($Root,'office')
    if (Test-Path -LiteralPath $office) {
        throw '已存在 office，未覆盖。请使用新的解压目录，不要混合版本。'
    }
    if ($Mode -eq 'Office') {
        Assert-LivingRuntime $runtime
    } elseif (Test-Path -LiteralPath $runtime) {
        throw '已存在 runtime，未覆盖。已有本版运行环境时可选择 3 补充解析组件。'
    }
}

function Install-LivingArchives {
    # Accept only the exact bytes described by the built-in manifest.
    param([string] $Root, [ValidateSet('Runtime','Full','Office')][string] $Mode, [hashtable] $Archives)
    $ErrorActionPreference = 'Stop'
    $Root = [IO.Path]::GetFullPath($Root)
    Assert-LivingDestination $Root $Mode
    $entries = @(Get-LivingArtifacts $Mode)
    $hasher = [Security.Cryptography.SHA256]::Create()
    try {
        foreach ($entry in $entries) {
            $bytes = $Archives[$entry.File]
            if ($bytes -isnot [byte[]] -or $bytes.Length -ne $entry.Size -or
                [BitConverter]::ToString($hasher.ComputeHash($bytes)).Replace('-','') -ne $entry.SHA256) {
                throw ('文件长度或 SHA-256 校验失败，停止准备。' + $entry.File)
            }
        }
    } finally { $hasher.Dispose() }

    Add-Type -AssemblyName System.IO.Compression
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $stage = [IO.Path]::Combine($Root, ('.jl-prep-' + [guid]::NewGuid().ToString('N').Substring(0,12)))
    if (Test-Path -LiteralPath $stage) { throw '临时目录已存在，停止准备。' }
    [void][IO.Directory]::CreateDirectory($stage)
    try {
        foreach ($entry in $entries) {
            $stream = [IO.MemoryStream]::new($Archives[$entry.File], $false)
            try {
                $zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Read)
                try {
                    [IO.Compression.ZipFileExtensions]::ExtractToDirectory(
                        $zip, [IO.Path]::Combine($stage, $entry.Group))
                } finally { $zip.Dispose() }
            } finally { $stream.Dispose() }
        }
        if ($Mode -ne 'Office') { Assert-LivingRuntime ([IO.Path]::Combine($stage,'runtime')) }
        if ($Mode -ne 'Runtime') {
            foreach ($name in @('docx\__init__.py','pypdf\__init__.py','typing_extensions.py','lxml\etree.cp314-win_amd64.pyd')) {
                if (-not [IO.File]::Exists([IO.Path]::Combine($stage,'office',$name))) {
                    throw '解析组件解压不完整，停止准备。'
                }
            }
        }
        Assert-LivingDestination $Root $Mode
        if ($Mode -ne 'Office') {
            [IO.Directory]::Move([IO.Path]::Combine($stage,'runtime'), [IO.Path]::Combine($Root,'runtime'))
        }
        if ($Mode -ne 'Runtime') {
            [IO.Directory]::Move([IO.Path]::Combine($stage,'office'), [IO.Path]::Combine($Root,'office'))
        }
    } finally {
        # Remove only this invocation's private staging directory, never a target or older stage.
        $dir = [IO.DirectoryInfo]::new($stage)
        if ($dir.Exists -and $dir.Parent.FullName -eq [IO.DirectoryInfo]::new($Root).FullName -and
            $dir.Name -match '^\.jl-prep-[0-9a-f]{12}$' -and
            -not ($dir.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            Remove-Item -LiteralPath $stage -Recurse -Force
        }
    }
}

function Start-LivingPreparation {
    param([string] $Root)
    $ErrorActionPreference = 'Stop'
    Write-Host '玖陆AI · 本地工作台 Windows x64 可选准备工具'
    Write-Host '仅写入本目录，不安装系统软件，不修改 PATH，不启动工作台。'
    Write-Host '1  仅准备 Python 运行环境'
    Write-Host '2  准备 Python 和 PDF、DOCX 解析组件'
    Write-Host '3  已有本版运行环境，单独补充 PDF、DOCX 解析组件'
    $choice = Read-Host '输入 1、2 或 3，直接回车取消'
    $mode = @{'1'='Runtime';'2'='Full';'3'='Office'}[$choice]
    if (-not $mode) { Write-Host '已取消。'; return }
    Assert-LivingDestination $Root $mode
    $entries = @(Get-LivingArtifacts $mode)
    Write-Host ('准备位置 ' + $Root)
    foreach ($entry in $entries) {
        Write-Host ''
        Write-Host $entry.Name
        Write-Host ('  下载 ' + $entry.Url)
        Write-Host ('  许可 ' + $entry.License)
        Write-Host ('  SHA-256 ' + $entry.SHA256)
    }
    Write-Host ''
    Write-Host '请自行查阅适用许可，确认允许从上述来源下载和在本机使用。'
    Write-Host '工具不代您接受条款。未确认则不联网。'
    if ((Read-Host '同意本次下载与本地解压请输入 DOWNLOAD，其他输入取消') -cne 'DOWNLOAD') {
        Write-Host '已取消，没有下载。'
        return
    }
    Add-Type -AssemblyName System.Net.Http
    $handler = [Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $handler.UseCookies = $false
    $handler.UseProxy = $false
    $handler.UseDefaultCredentials = $false
    if ($handler.PSObject.Properties['SslProtocols']) {
        $handler.SslProtocols = [Security.Authentication.SslProtocols]::Tls12
    }
    $client = [Net.Http.HttpClient]::new($handler)
    try {
        $client.Timeout = [TimeSpan]::FromMinutes(3)
        $client.MaxResponseContentBufferSize = 16MB
        $archives = @{}
        foreach ($entry in $entries) {
            Write-Host ('正在下载 ' + $entry.Name)
            $response = $client.GetAsync([uri]$entry.Url).GetAwaiter().GetResult()
            try {
                if ([int]$response.StatusCode -ne 200) {
                    throw ('下载未成功，HTTP ' + [int]$response.StatusCode + '。未跟随重定向。')
                }
                $archives[$entry.File] = $response.Content.ReadAsByteArrayAsync().GetAwaiter().GetResult()
            } finally { $response.Dispose() }
        }
    } finally { $client.Dispose() }
    Install-LivingArchives $Root $mode $archives
    Write-Host '本地准备完成。需要使用时，请自行双击 Start.cmd。'
}

if ($MyInvocation.InvocationName -ne '.') {
    try { Start-LivingPreparation $PSScriptRoot }
    catch {
        Write-Host ('准备未完成。' + $_.Exception.Message) -ForegroundColor Red
        Write-Host '若中断后已出现完整 runtime，可选 3 补齐解析组件。网络失败请确认官方源可访问，再双击 Prepare-Windows.cmd。校验失败请核对发行包后解压到新目录，保留原数据。'
        exit 1
    }
}
