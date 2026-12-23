# 一键启动 Label Studio 本地开发环境：后端(8080) + 前端(8010)
# 用法：powershell -ExecutionPolicy Bypass -File .\start-dev.ps1 [-Sync] [-Migrate]
param(
    [switch]$Sync,     # 启动前执行 uv sync 同步依赖
    [switch]$Migrate   # 启动前执行数据库迁移
)

$root = $PSScriptRoot

# SQLite 开发模式环境变量，由子窗口进程继承
$env:DJANGO_DB = "sqlite"
$env:LOG_DIR = "tmp"
$env:DEBUG = "true"
$env:LOG_LEVEL = "DEBUG"
$env:DJANGO_SETTINGS_MODULE = "core.settings.label_studio"
$env:FRONTEND_HMR = "true"
# 数据目录（数据库/媒体/密钥）放 D 盘，避免占用 C 盘
$env:BASE_DATA_DIR = Join-Path $root "data"

if ($Sync) { uv sync --python 3.14 }
if ($Migrate) { uv run python label_studio/manage.py migrate }

# 子窗口跳过 uv 启动时的自动同步，加快启动
$env:UV_NO_SYNC = "1"

# 后端日志落盘目录（控制台 + logs\backend.log 双写）
$logDir = Join-Path $root "logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='LS backend'; Set-Location '$root'; uv run python label_studio/manage.py runserver 2>&1 | Tee-Object -FilePath '$logDir\backend.log' -Append"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$Host.UI.RawUI.WindowTitle='LS frontend'; Set-Location '$root\web'; bun run dev"

Write-Host "后端: http://localhost:8080   前端(HMR): http://localhost:8010"
