param([switch]$DownloadOnly)
$ErrorActionPreference = 'Stop'
# Run using the same Python environment as Flask.
if (!$DownloadOnly) {
    python -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
    if ($LASTEXITCODE -ne 0) { throw 'CPU PyTorch installation failed.' }
    python -m pip install -r "$PSScriptRoot/requirements-local.txt"
    if ($LASTEXITCODE -ne 0) { throw 'Diffusers installation failed.' }
}
python "$PSScriptRoot/download_local_model.py"
if ($LASTEXITCODE -ne 0) {
    Write-Output 'Model setup is incomplete. Follow the download message above, then rerun with -DownloadOnly.'
    exit 1
}
Write-Output 'Local image generator ready. Restart Flask before generating.'
