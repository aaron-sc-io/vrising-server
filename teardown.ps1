#Requires -Version 7.0
<#
.SYNOPSIS
    Tear down V Rising server and all associated AWS resources.
.DESCRIPTION
    Reads deploy-info.json and removes: EC2 instance, Elastic IP, security group.
#>

param(
    [switch]$Force
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$DeployInfoPath = Join-Path $ScriptDir "deploy-info.json"

if (-not (Test-Path $DeployInfoPath)) {
    Write-Host "ERROR: deploy-info.json not found. Nothing to tear down." -ForegroundColor Red
    Write-Host "Expected at: $DeployInfoPath"
    exit 1
}

$Info = Get-Content $DeployInfoPath -Raw | ConvertFrom-Json
$Region = $Info.Region

Write-Host "`n=== Tearing Down V Rising Server ===" -ForegroundColor Red
Write-Host "Instance:  $($Info.InstanceId)"
Write-Host "Elastic IP: $($Info.PublicIP)"
Write-Host "Security Group: $($Info.SecurityGroupId)"
Write-Host ""

if (-not $Force) {
    $Confirm = Read-Host "This will PERMANENTLY destroy the server and save data. Type 'yes' to confirm"
    if ($Confirm -ne "yes") {
        Write-Host "Aborted." -ForegroundColor Yellow
        exit 0
    }
}

# --- Terminate Instance ---
Write-Host "`nTerminating instance $($Info.InstanceId)..." -ForegroundColor Yellow
aws ec2 terminate-instances --region $Region --instance-ids $Info.InstanceId | Out-Null
Write-Host "Waiting for termination..."
aws ec2 wait instance-terminated --region $Region --instance-ids $Info.InstanceId

# --- Release Elastic IP ---
Write-Host "Releasing Elastic IP $($Info.PublicIP)..." -ForegroundColor Yellow
aws ec2 release-address --region $Region --allocation-id $Info.AllocationId | Out-Null

# --- Delete Security Group ---
Write-Host "Deleting security group $($Info.SecurityGroupId)..." -ForegroundColor Yellow
# Small delay - SG deletion can fail if ENI is still detaching
Start-Sleep -Seconds 5
try {
    aws ec2 delete-security-group --region $Region --group-id $Info.SecurityGroupId | Out-Null
} catch {
    Write-Host "  Warning: Could not delete SG immediately (may still be in use)." -ForegroundColor Yellow
    Write-Host "  Retry manually: aws ec2 delete-security-group --region $Region --group-id $($Info.SecurityGroupId)"
}

# --- Cleanup local file ---
Remove-Item -LiteralPath $DeployInfoPath -Force

Write-Host "`n============================================" -ForegroundColor Green
Write-Host "  TEARDOWN COMPLETE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "  All resources removed. No further charges." -ForegroundColor Gray
Write-Host "============================================`n" -ForegroundColor Green
