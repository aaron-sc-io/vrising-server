# V Rising Server - Setup and Management Guide

A one-command deployment for a V Rising multiplayer server on AWS, with a web-based admin panel for managing settings.

---

## Quick Reference

| Item | Value |
|------|-------|
| Game connect | `<YOUR-SERVER-IP>:27015` |
| Game password | printed by `deploy.ps1` (also in `deploy-info.json`) / `.env` locally |
| Admin panel | `http://<YOUR-SERVER-IP>:8080` |
| Admin login | `admin` / printed by `deploy.ps1` |
| SSH access | `ssh -i <your-key>.pem ec2-user@<YOUR-SERVER-IP>` |
| Monthly cost | ~$55-60 USD |
| Deploy | `./deploy.ps1` |
| Tear down | `./teardown.ps1` |
| Check setup progress | `ssh in, then: tail -f /var/log/vrising-setup.log` |
| Check game logs | `ssh in, then: docker logs -f vrising` |

---

## Local Docker Setup

If you want to run the V Rising server on your own machine instead of AWS, you can use Docker Compose directly.

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- At least 8 GB of RAM available for the containers

### Running locally

1. Clone or download this repository
2. Open a terminal in the project root
3. Create your secrets file: `cp .env.example .env`, then edit `.env` and set real values. It is gitignored; never commit it.
4. Start the services:
   ```bash
   docker compose up -d
   ```
5. Wait for the V Rising server to download game files on first boot (~10-15 minutes). Monitor progress:
   ```bash
   docker logs -f vrising
   ```
6. Connect in V Rising via Direct Connect: `localhost:27015` (password: your `VR_PASSWORD` from `.env`)
7. Access the admin panel at `http://localhost:8080` (login: `admin` / your `ADMIN_PASS` from `.env`)

### Stopping

```bash
docker compose down
```

Add `-v` to also remove volumes (deletes server data):
```bash
docker compose down -v
```

### Configuration

Edit `docker-compose.yml` environment variables to customize the server before starting:

| Variable | Default | Description |
|----------|---------|-------------|
| `SERVERNAME` | `monsoon-vr` | Server name |
| `GAMEPORT` | `27015` | Game connection port |
| `HOST_SETTINGS_MaxConnectedUsers` | `8` | Max players |
| `VR_PASSWORD` (`.env`) | (required) | Game password |
| `GAME_SETTINGS_GameModeType` | `PvE` | `PvE` or `PvP` |
| `ADMIN_USER` | `admin` | Admin panel username |
| `ADMIN_PASS` (`.env`) | (required) | Admin panel password |

Server data persists in `./server` and `./persistentdata` on your host machine.

---

## AWS Deployment

The sections below cover deploying to AWS for a always-on server accessible to friends.

---

## Before You Start (Prerequisites)

You need two things installed on your Windows PC:

### 1. AWS CLI

This is Amazon's command-line tool that lets you create cloud servers.

1. Download the installer: https://aws.amazon.com/cli/
2. Run the installer (accept all defaults)
3. Open PowerShell and verify it works:
   ```powershell
   aws --version
   ```
   You should see something like `aws-cli/2.x.x ...`

4. Configure it with your AWS credentials:
   ```powershell
   aws configure
   ```
   It will ask for:
   - **AWS Access Key ID** - get this from your AWS account (IAM > Users > Security Credentials)
   - **AWS Secret Access Key** - shown once when you create the access key
   - **Default region** - type `us-east-1`
   - **Default output format** - type `json`

   If you don't have an AWS account yet, create one at https://aws.amazon.com/ (requires a credit card).

### 2. PowerShell 7+

Your Windows PC likely already has this. Check by opening PowerShell and running:
```powershell
$PSVersionTable.PSVersion
```
If the Major version is 7 or higher, you're good. If not, install from: https://github.com/PowerShell/PowerShell/releases

### 3. EC2 Key Pair

A key pair is like a password file that lets you SSH (remote-connect) into your server. If you don't have one:

```powershell
aws ec2 create-key-pair --key-name vrising-key --region us-east-1 --query KeyMaterial --output text > vrising-key.pem
```

This creates a file called `vrising-key.pem` - keep it safe, you'll need it for SSH access.

---

## Step-by-Step: Deploying Your Server

### Step 1: Open PowerShell and navigate to this folder

```powershell
cd path\to\vrising-server
```

### Step 2: Run the deploy script

```powershell
./deploy.ps1
```

### Step 3: Enter your key pair name when prompted

The script will show you available key pairs. Type the name of yours (e.g., `vrising-key`) and press Enter.

### Step 4: Wait for deployment (~3 minutes)

The script will:
- Create firewall rules (security group)
- Launch a server in AWS
- Assign a permanent IP address

When finished, you'll see output like:
```
============================================
  V RISING SERVER DEPLOYED SUCCESSFULLY
============================================

  Server IP:     203.0.113.45
  Game connect:  203.0.113.45:27015
  Password:      <random, generated per deploy>
  Admin panel:   http://203.0.113.45:8080
  Admin login:   admin / <random, generated per deploy>
```

Write down your Server IP - you'll need it to connect.

### Step 5: Wait for first boot (~25 minutes)

**IMPORTANT**: After the server is created, it needs about 25 minutes to download and install V Rising server files. This only happens the first time.

You can monitor progress by SSH-ing in:
```powershell
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
tail -f /var/log/vrising-setup.log
```

When you see "V Rising Setup Complete" in the logs, the admin panel is ready. The game server itself takes another few minutes after that to fully initialize.

### Step 6: Connect in V Rising

1. Open V Rising
2. Click "Play" > "Online Play"
3. Click "Direct Connect" (at the bottom)
4. Enter: `<YOUR-SERVER-IP>:27015`
5. Enter the game password printed by `deploy.ps1`
6. Done - you're in.

Tell your friends to do the same.

---

## Using the Admin Panel

The admin panel lets you change server settings from your browser without needing to SSH or edit files manually.

### Accessing the panel

1. Open your browser
2. Go to `http://<YOUR-SERVER-IP>:8080`
3. Login with username `admin` and the admin password printed by `deploy.ps1`

### Changing settings

The panel has two tabs:

- **Host Settings** - Server name, max players, passwords, ports, visibility on server lists
- **Game Settings** - Game mode (PvE/PvP), resource rates, day/night cycle, clan size, castle limits

To make changes:

1. Click the tab you want to edit
2. Edit the JSON in the text box (change values, don't break the structure)
3. Click "Save Host Settings" or "Save Game Settings"
4. Click "Restart Server" (players will be disconnected temporarily)
5. Wait 2-3 minutes for the server to restart

### Common settings to tweak

In **Host Settings**:
```json
"Name": "monsoon-vr",           // Server name shown in browser
"MaxConnectedUsers": 8,          // Max players (can increase to 10, 12, etc.)
"Password": "<game password>"    // Change game password
```

In **Game Settings**:
```json
"GameModeType": "PvE",                        // PvE or PvP
"ClanSize": 4,                                // Max players per clan
"MaterialYieldModifier_Global": 1.0,          // Resource gathering rate (2.0 = double)
"DayDurationInSeconds": 1080,                 // How long a day lasts
"BloodEssenceYieldModifier": 1.0              // Blood essence drop rate
```

### Config Forge (offline editor)

`config-editor/` is a static webapp for importing, editing, and exporting `ServerGameSettings.json` / `ServerHostSettings.json` with labeled fields instead of raw JSON:

```powershell
cd config-editor
pnpm install
pnpm dev        # or: pnpm build -> static files in dist/
```

Import a file (button or drag-and-drop), edit, then **Download** and drop it into `persistentdata/Settings/` (or paste it into the admin panel) and restart. Unknown keys are preserved on export.

**Note:** keys set via `GAME_SETTINGS_*` / `HOST_SETTINGS_*` in `docker-compose.yml` are re-applied on every container start and override the file.

### Teleporting with any items

This server sets `GAME_SETTINGS_TeleportBoundItems=false` in `docker-compose.yml`, so players can use waygates while carrying ores, ingots, stone, etc. Applies after a restart (`docker compose up -d` to pick up compose changes). Also keep `GameSettingsPreset` empty in host settings, or the preset overrides game settings.

---

## Common Operations

### Restarting the server

**From the admin panel**: Click the red "Restart Server" button.

**From SSH** (if admin panel isn't working):
```bash
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
cd /opt/vrising
docker restart vrising
```

### Checking if the server is running

```bash
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
docker ps
```

You should see two containers: `vrising` and `vrising-admin`. If `vrising` shows "Up", the game server is running.

### Viewing server logs

```bash
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
docker logs --tail 50 vrising
```

This shows the last 50 lines of server output. Add `-f` to follow live:
```bash
docker logs -f vrising
```

Press Ctrl+C to stop following.

### Stopping the server (without destroying it)

If you want to temporarily stop the server to save money (you still pay for storage, but not compute):

```bash
# From your local PowerShell:
aws ec2 stop-instances --instance-ids <your-instance-id> --region us-east-1
```

Your instance ID is saved in `deploy-info.json` after deployment.

To start it again:
```bash
aws ec2 start-instances --instance-ids <your-instance-id> --region us-east-1
```

Note: Your IP address stays the same (Elastic IP).

---

## Backups

Backups happen automatically every day. They save your world data (player progress, castles, everything).

- **Location on server**: `/opt/vrising/backups/`
- **Retention**: 7 days (older backups are automatically deleted)
- **Format**: Compressed tar archives named `vrising-save-YYYYMMDD-HHMMSS.tar.gz`

### Downloading a backup to your PC

```powershell
scp -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>:/opt/vrising/backups/vrising-save-*.tar.gz ./
```

### Restoring from a backup

```bash
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
cd /opt/vrising

# Stop the server
docker stop vrising

# Replace current save with backup
tar -xzf backups/vrising-save-20260802-030000.tar.gz -C ./ --strip-components=0

# Start the server
docker start vrising
```

---

## Tearing Down (Deleting Everything)

When you're done with the server permanently:

```powershell
cd path\to\vrising-server
./teardown.ps1
```

Type `yes` when prompted. This will:
- Terminate the EC2 instance (server is gone)
- Release the IP address
- Delete the firewall rules

After teardown, **no further charges** will be incurred.

**WARNING**: This deletes all server data including world saves. Download backups first if you want to keep them.

---

## Cost Management

| Component | Monthly Cost |
|-----------|-------------|
| EC2 t3.large (running 24/7) | ~$61 |
| Storage (80 GB) | ~$6.40 |
| Data transfer (small group) | ~$0 (under free tier) |
| Elastic IP (while attached) | $0 |
| **Total** | **~$55-60/month** |

### Tips to reduce costs

- **Stop when not playing**: If your group only plays on weekends, stop the instance on weekdays. A stopped instance only costs ~$6/month (storage only).
- **Savings Plan**: If you commit to running for 1 year, AWS offers ~35% off (drops to ~$40/month).

---

## Troubleshooting

### "I can't connect to the game server"

1. **Is the 25-minute first boot done?** SSH in and check: `tail -f /var/log/vrising-setup.log`
2. **Is the container running?** SSH in and run `docker ps` - look for `vrising` with status "Up"
3. **Are you using the right IP and port?** Direct connect to `<IP>:27015`
4. **Did you enter the password?** See `deploy-info.json`
5. **Check Docker logs**: `docker logs --tail 100 vrising` - look for errors

### "Server doesn't show up in the Steam server browser"

This is expected with the default setup. Use **Direct Connect** instead (it's more reliable). The Steam server browser requires ports in the 27015-27050 range AND both `ListOnSteam` and `ListOnEOS` set to true - which they are. If it still doesn't show, it can take 5-10 minutes to appear after startup.

### "Admin panel won't load"

1. Make sure you're using `http://` not `https://`
2. The panel is locked to your IP. If your home IP changed (common with residential internet), update the security group:
   ```powershell
   # Find your current IP
   Invoke-RestMethod https://checkip.amazonaws.com

   # Update the security group rule (get SG ID from deploy-info.json)
   aws ec2 authorize-security-group-ingress --group-id <sg-id> --protocol tcp --port 8080 --cidr "<your-new-ip>/32" --region us-east-1
   ```

### "Server crashed or won't start"

```bash
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
cd /opt/vrising

# Check what happened
docker logs --tail 200 vrising

# Force restart
docker compose down
docker compose up -d
```

### "I forgot the admin panel password"

Check `deploy-info.json` on your PC, or SSH in and run:
```bash
grep ADMIN_PASS /opt/vrising/.env
```

### "Server is lagging"

With 4-8 players on a t3.large, lag is unusual. Common causes:
- Many castles with lots of servants (each consumes memory)
- Server has been running for weeks without restart (memory creep)

Fix: Restart the server from the admin panel, or schedule weekly restarts.

### "How do I update V Rising server to the latest version?"

The server auto-updates via SteamCMD on container restart. Simply restart the container:
```bash
ssh -i vrising-key.pem ec2-user@<YOUR-SERVER-IP>
docker restart vrising
```

Allow 5-10 minutes if an update is downloading.

---

## File Layout (on the EC2 server)

```
/opt/vrising/
├── docker-compose.yml          # Service definitions
├── server/                     # V Rising server binaries (auto-managed, don't edit)
├── persistentdata/             # YOUR DATA - saves, settings
│   ├── Settings/
│   │   ├── ServerHostSettings.json
│   │   └── ServerGameSettings.json
│   └── Saves/                  # World save files
├── admin-panel/                # Web admin panel source
└── backups/                    # Daily automatic backups
```

**Never edit files in `server/`** - they get overwritten on updates. Your settings and saves live in `persistentdata/`.

---

## Security Notes

- Game ports (27015-27016) are open to the public (required for players to connect)
- SSH (22), admin panel (8080), and RCON (25575) are locked to the IP you had when deploying
- If your home IP changes, you'll need to update the security group rules (see troubleshooting above)
- Change the default admin panel password after first login by editing /opt/vrising/.env on the server and running `docker compose up -d`

---

## Sharing With Friends

Send your friends this info:

```
V Rising Server: monsoon-vr
How to connect:
1. Open V Rising > Play > Online Play
2. Click "Direct Connect" at the bottom
3. Enter: <YOUR-SERVER-IP>:27015
4. Password: <game password>
```
