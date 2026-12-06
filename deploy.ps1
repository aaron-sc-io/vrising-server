#Requires -Version 7.0
<#
.SYNOPSIS
    Deploy V Rising server to AWS EC2 (us-east-1, t3.large)
.DESCRIPTION
    Creates security group, launches instance with user-data bootstrap,
    allocates Elastic IP, and outputs connection info.
.NOTES
    Prerequisites: AWS CLI configured (aws configure), a key pair in us-east-1
#>

param(
    [string]$KeyName = "",
    [string]$Region = "us-east-1",
    [string]$InstanceType = "t3.large",
    [string]$TagName = "vrising-monsoon"
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# --- Validation ---
if (-not $KeyName) {
    # List available key pairs
    $keys = aws ec2 describe-key-pairs --region $Region --query "KeyPairs[].KeyName" --output text 2>$null
    if ($keys) {
        Write-Host "`nAvailable key pairs in ${Region}:" -ForegroundColor Cyan
        $keys -split "`t" | ForEach-Object { Write-Host "  - $_" }
        $KeyName = Read-Host "`nEnter key pair name"
    } else {
        Write-Host "No key pairs found in $Region. Create one first:" -ForegroundColor Red
        Write-Host "  aws ec2 create-key-pair --key-name vrising-key --region $Region --query KeyMaterial --output text > vrising-key.pem"
        exit 1
    }
}

Write-Host "`n=== Deploying V Rising Server ===" -ForegroundColor Green
Write-Host "Region: $Region | Instance: $InstanceType | Key: $KeyName`n"

# --- Get caller IP for SSH lockdown ---
Write-Host "Detecting your public IP..." -ForegroundColor Yellow
$MyIP = (Invoke-RestMethod -Uri "https://checkip.amazonaws.com" -TimeoutSec 10).Trim()
Write-Host "Your IP: $MyIP"

# --- Get latest Amazon Linux 2023 AMI ---
Write-Host "Finding latest Amazon Linux 2023 AMI..." -ForegroundColor Yellow
$AmiId = aws ec2 describe-images `
    --region $Region `
    --owners amazon `
    --filters "Name=name,Values=al2023-ami-2023*-x86_64" "Name=state,Values=available" `
    --query "sort_by(Images, &CreationDate)[-1].ImageId" `
    --output text

if (-not $AmiId -or $AmiId -eq "None") {
    Write-Host "ERROR: Could not find Amazon Linux 2023 AMI" -ForegroundColor Red
    exit 1
}
Write-Host "AMI: $AmiId"

# --- Create Security Group ---
Write-Host "`nCreating security group..." -ForegroundColor Yellow

# Check if SG already exists
$ExistingSG = aws ec2 describe-security-groups `
    --region $Region `
    --filters "Name=group-name,Values=vrising-sg" `
    --query "SecurityGroups[0].GroupId" `
    --output text 2>$null

if ($ExistingSG -and $ExistingSG -ne "None") {
    Write-Host "Security group already exists: $ExistingSG (reusing)"
    $SgId = $ExistingSG
} else {
    $SgId = aws ec2 create-security-group `
        --region $Region `
        --group-name "vrising-sg" `
        --description "V Rising game server" `
        --output text

    # Add rules
    # Game port (UDP 27015)
    aws ec2 authorize-security-group-ingress --region $Region --group-id $SgId `
        --protocol udp --port 27015 --cidr "0.0.0.0/0" | Out-Null
    # Query port (UDP 27016)
    aws ec2 authorize-security-group-ingress --region $Region --group-id $SgId `
        --protocol udp --port 27016 --cidr "0.0.0.0/0" | Out-Null
    # SSH (TCP 22) - your IP only
    aws ec2 authorize-security-group-ingress --region $Region --group-id $SgId `
        --protocol tcp --port 22 --cidr "$MyIP/32" | Out-Null
    # Admin panel (TCP 8080) - your IP only
    aws ec2 authorize-security-group-ingress --region $Region --group-id $SgId `
        --protocol tcp --port 8080 --cidr "$MyIP/32" | Out-Null
    # RCON (TCP 25575) - your IP only
    aws ec2 authorize-security-group-ingress --region $Region --group-id $SgId `
        --protocol tcp --port 25575 --cidr "$MyIP/32" | Out-Null

    Write-Host "Created security group: $SgId"
}

# --- Read user-data script ---
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$UserDataPath = Join-Path $ScriptDir "user-data.sh"

if (-not (Test-Path $UserDataPath)) {
    Write-Host "ERROR: user-data.sh not found at $UserDataPath" -ForegroundColor Red
    exit 1
}

# Per-deploy random secrets (never stored in the repo; saved to gitignored deploy-info.json)
function New-Secret([int]$Bytes) { -join ([System.Security.Cryptography.RandomNumberGenerator]::GetBytes($Bytes) | ForEach-Object { $_.ToString("x2") }) }
$GamePassword = New-Secret 6
$RconPassword = New-Secret 16
$AdminPassword = New-Secret 12

$UserData = [System.IO.File]::ReadAllText($UserDataPath).
    Replace('"__VR_PASSWORD__"', "`"$GamePassword`"").
    Replace('"__RCON_PASSWORD__"', "`"$RconPassword`"").
    Replace('"__ADMIN_PASS__"', "`"$AdminPassword`"")
$UserDataB64 = [Convert]::ToBase64String([System.Text.Encoding]::UTF8.GetBytes($UserData))

# --- Launch Instance ---
Write-Host "`nLaunching EC2 instance..." -ForegroundColor Yellow

$InstanceId = aws ec2 run-instances `
    --region $Region `
    --image-id $AmiId `
    --instance-type $InstanceType `
    --key-name $KeyName `
    --security-group-ids $SgId `
    --user-data $UserDataB64 `
    --block-device-mappings '[{"DeviceName":"/dev/xvda","Ebs":{"VolumeSize":80,"VolumeType":"gp3","Iops":3000,"Throughput":125}}]' `
    --tag-specifications "ResourceType=instance,Tags=[{Key=Name,Value=$TagName}]" `
    --query "Instances[0].InstanceId" `
    --output text

Write-Host "Instance launched: $InstanceId"
Write-Host "Waiting for instance to be running..." -ForegroundColor Yellow

aws ec2 wait instance-running --region $Region --instance-ids $InstanceId

# --- Allocate and Associate Elastic IP ---
Write-Host "Allocating Elastic IP..." -ForegroundColor Yellow

$AllocResult = aws ec2 allocate-address `
    --region $Region `
    --domain vpc `
    --tag-specifications "ResourceType=elastic-ip,Tags=[{Key=Name,Value=$TagName-eip}]" `
    --output json | ConvertFrom-Json

$AllocationId = $AllocResult.AllocationId
$PublicIP = $AllocResult.PublicIp

aws ec2 associate-address `
    --region $Region `
    --instance-id $InstanceId `
    --allocation-id $AllocationId | Out-Null

Write-Host "Elastic IP: $PublicIP"

# --- Save deployment info ---
$DeployInfo = @{
    InstanceId = $InstanceId
    SecurityGroupId = $SgId
    AllocationId = $AllocationId
    PublicIP = $PublicIP
    Region = $Region
    KeyName = $KeyName
    GamePassword = $GamePassword
    RconPassword = $RconPassword
    AdminPassword = $AdminPassword
    DeployedAt = (Get-Date -Format "o")
} | ConvertTo-Json -Depth 3

$DeployInfoPath = Join-Path $ScriptDir "deploy-info.json"
$DeployInfo | Set-Content -Path $DeployInfoPath -Encoding UTF8

# --- Output ---
Write-Host "`n" -NoNewline
Write-Host "============================================" -ForegroundColor Green
Write-Host "  V RISING SERVER DEPLOYED SUCCESSFULLY" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Server IP:     $PublicIP" -ForegroundColor Cyan
Write-Host "  Game connect:  $PublicIP`:27015" -ForegroundColor Cyan
Write-Host "  Password:      $GamePassword" -ForegroundColor Cyan
Write-Host "  Admin panel:   http://$PublicIP`:8080" -ForegroundColor Cyan
Write-Host "  Admin login:   admin / $AdminPassword" -ForegroundColor Cyan
Write-Host "  RCON password: $RconPassword" -ForegroundColor Cyan
Write-Host "  SSH:           ssh -i $KeyName.pem ec2-user@$PublicIP" -ForegroundColor Cyan
Write-Host ""
Write-Host "  IMPORTANT: First boot takes ~25 minutes" -ForegroundColor Yellow
Write-Host "  (SteamCMD downloads V Rising server files)" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Monitor setup: ssh in and run:" -ForegroundColor Gray
Write-Host "    tail -f /var/log/vrising-setup.log" -ForegroundColor Gray
Write-Host "    docker logs -f vrising" -ForegroundColor Gray
Write-Host ""
Write-Host "  Deployment info saved to: $DeployInfoPath" -ForegroundColor Gray
Write-Host "  To tear down: ./teardown.ps1" -ForegroundColor Gray
Write-Host "============================================" -ForegroundColor Green
