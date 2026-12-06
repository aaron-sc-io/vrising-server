#!/bin/bash
set -euo pipefail

# V Rising Server - EC2 User Data Bootstrap
# This runs once on first boot to set up Docker and the game server.

LOG="/var/log/vrising-setup.log"
exec > >(tee -a "$LOG") 2>&1
echo "=== V Rising Setup Started: $(date) ==="

# --- Install Docker ---
dnf update -y
dnf install -y docker git
systemctl enable docker
systemctl start docker

# Install Docker Compose plugin
mkdir -p /usr/local/lib/docker/cli-plugins
curl -SL "https://github.com/docker/compose/releases/latest/download/docker-compose-linux-$(uname -m)" \
  -o /usr/local/lib/docker/cli-plugins/docker-compose
chmod +x /usr/local/lib/docker/cli-plugins/docker-compose

# Add ec2-user to docker group
usermod -aG docker ec2-user

# --- Create directory structure ---
VRISING_HOME="/opt/vrising"
mkdir -p "$VRISING_HOME"/{server,persistentdata,admin-panel/templates}

# --- Write docker-compose.yml ---
cat > "$VRISING_HOME/docker-compose.yml" << 'COMPOSE'
services:
  vrising:
    image: trueosiris/vrising
    container_name: vrising
    entrypoint: ["/bin/bash", "-c", "sed -i 's/\\r//g' /start.sh && exec /bin/bash /start.sh"]
    environment:
      - TZ=America/New_York
      - SERVERNAME=monsoon-vr
      - GAMEPORT=27015
      - QUERYPORT=27016
      - WINEDEBUG=fixme-all
      - HOST_SETTINGS_ListOnSteam=true
      - HOST_SETTINGS_ListOnEOS=true
      - HOST_SETTINGS_Rcon__Enabled=true
      - HOST_SETTINGS_Rcon__Password=${RCON_PASSWORD:?set RCON_PASSWORD in .env}
      - HOST_SETTINGS_MaxConnectedUsers=8
      - HOST_SETTINGS_MaxConnectedAdmins=2
      - HOST_SETTINGS_Password=${VR_PASSWORD:?set VR_PASSWORD in .env}
      - GAME_SETTINGS_GameModeType=PvE
      - GAME_SETTINGS_TeleportBoundItems=false
    volumes:
      - ./server:/mnt/vrising/server
      - ./persistentdata:/mnt/vrising/persistentdata
    ports:
      - "27015:27015/udp"
      - "27016:27016/udp"
      - "25575:25575/tcp"
    restart: unless-stopped
    networks:
      - vrising-net

  admin-panel:
    build: ./admin-panel
    container_name: vrising-admin
    environment:
      - ADMIN_USER=admin
      - ADMIN_PASS=${ADMIN_PASS:?set ADMIN_PASS in .env}
      - SECRET_KEY=${SECRET_KEY:?set SECRET_KEY in .env}
      - VRISING_CONTAINER=vrising
      - CONFIG_PATH=/vrising-data/Settings
    volumes:
      - ./persistentdata:/vrising-data
      - /var/run/docker.sock:/var/run/docker.sock
    ports:
      - "8080:8080"
    restart: unless-stopped
    depends_on:
      - vrising
    networks:
      - vrising-net

networks:
  vrising-net:
    driver: bridge
COMPOSE

# Secrets: deploy.ps1 substitutes the __...__ placeholders with per-deploy random values.
# Fall back to random values if run without deploy.ps1.
gen() { openssl rand -hex "$1"; }
VR_PASSWORD="__VR_PASSWORD__";     [[ "$VR_PASSWORD" == __*__ ]] && VR_PASSWORD=$(gen 6)
RCON_PASSWORD="__RCON_PASSWORD__"; [[ "$RCON_PASSWORD" == __*__ ]] && RCON_PASSWORD=$(gen 16)
ADMIN_PASS="__ADMIN_PASS__";       [[ "$ADMIN_PASS" == __*__ ]] && ADMIN_PASS=$(gen 12)
cat > "$VRISING_HOME/.env" << EOF
VR_PASSWORD=$VR_PASSWORD
RCON_PASSWORD=$RCON_PASSWORD
ADMIN_PASS=$ADMIN_PASS
SECRET_KEY=$(gen 32)
EOF
chmod 600 "$VRISING_HOME/.env"

# --- Write admin panel files ---
cat > "$VRISING_HOME/admin-panel/requirements.txt" << 'EOF'
flask==3.1.*
gunicorn==23.*
docker==7.*
EOF

cat > "$VRISING_HOME/admin-panel/Dockerfile" << 'DOCKERFILE'
FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && \
    apt-get install -y --no-install-recommends curl gnupg && \
    install -m 0755 -d /etc/apt/keyrings && \
    curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc && \
    chmod a+r /etc/apt/keyrings/docker.asc && \
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian bookworm stable" > /etc/apt/sources.list.d/docker.list && \
    apt-get update && \
    apt-get install -y --no-install-recommends docker-ce-cli && \
    apt-get clean && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 8080

CMD ["gunicorn", "--bind", "0.0.0.0:8080", "--workers", "2", "--timeout", "60", "app:app"]
DOCKERFILE

cat > "$VRISING_HOME/admin-panel/app.py" << 'PYTHON'
import os
import json
import subprocess
from functools import wraps

from flask import Flask, render_template, request, redirect, url_for, session, flash

app = Flask(__name__)
app.secret_key = os.environ["SECRET_KEY"]

ADMIN_USER = os.environ.get("ADMIN_USER", "admin")
ADMIN_PASS = os.environ["ADMIN_PASS"]
VRISING_CONTAINER = os.environ.get("VRISING_CONTAINER", "vrising")
CONFIG_PATH = os.environ.get("CONFIG_PATH", "/vrising-data/Settings")

HOST_SETTINGS_FILE = os.path.join(CONFIG_PATH, "ServerHostSettings.json")
GAME_SETTINGS_FILE = os.path.join(CONFIG_PATH, "ServerGameSettings.json")


def login_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get("logged_in"):
            return redirect(url_for("login"))
        return f(*args, **kwargs)
    return decorated


def read_json(filepath):
    try:
        with open(filepath, "r", encoding="utf-8-sig") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def write_json(filepath, data):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def restart_vrising():
    try:
        result = subprocess.run(
            ["docker", "restart", VRISING_CONTAINER],
            capture_output=True, text=True, timeout=30
        )
        return result.returncode == 0, result.stderr or result.stdout
    except subprocess.TimeoutExpired:
        return False, "Restart timed out"
    except Exception as e:
        return False, str(e)


def get_container_status():
    try:
        result = subprocess.run(
            ["docker", "inspect", "--format", "{{.State.Status}}", VRISING_CONTAINER],
            capture_output=True, text=True, timeout=10
        )
        return result.stdout.strip() if result.returncode == 0 else "unknown"
    except Exception:
        return "unknown"


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "")
        password = request.form.get("password", "")
        if username == ADMIN_USER and password == ADMIN_PASS:
            session["logged_in"] = True
            return redirect(url_for("index"))
        flash("Invalid credentials", "error")
    return render_template("login.html")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/")
@login_required
def index():
    host_settings = read_json(HOST_SETTINGS_FILE)
    game_settings = read_json(GAME_SETTINGS_FILE)
    status = get_container_status()
    return render_template(
        "index.html",
        host_settings=host_settings,
        game_settings=game_settings,
        host_json=json.dumps(host_settings, indent=2),
        game_json=json.dumps(game_settings, indent=2),
        status=status,
    )


@app.route("/save/host", methods=["POST"])
@login_required
def save_host():
    try:
        data = json.loads(request.form.get("config", "{}"))
        write_json(HOST_SETTINGS_FILE, data)
        flash("Host settings saved. Restart server to apply.", "success")
    except json.JSONDecodeError as e:
        flash(f"Invalid JSON: {e}", "error")
    return redirect(url_for("index"))


@app.route("/save/game", methods=["POST"])
@login_required
def save_game():
    try:
        data = json.loads(request.form.get("config", "{}"))
        write_json(GAME_SETTINGS_FILE, data)
        flash("Game settings saved. Restart server to apply.", "success")
    except json.JSONDecodeError as e:
        flash(f"Invalid JSON: {e}", "error")
    return redirect(url_for("index"))


@app.route("/restart", methods=["POST"])
@login_required
def restart():
    success, msg = restart_vrising()
    if success:
        flash("Server restarting... allow 2-3 minutes for full startup.", "success")
    else:
        flash(f"Restart failed: {msg}", "error")
    return redirect(url_for("index"))


@app.route("/status")
@login_required
def status():
    return {"status": get_container_status()}


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8080, debug=False)
PYTHON

cat > "$VRISING_HOME/admin-panel/templates/login.html" << 'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login - V Rising Admin</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #eee; min-height: 100vh; display: flex; align-items: center; justify-content: center; }
    .login-box { background: #16213e; padding: 2.5rem; border-radius: 12px; width: 100%; max-width: 380px; border: 1px solid #333; }
    h2 { color: #e94560; margin-bottom: 1.5rem; text-align: center; }
    .field { margin-bottom: 1rem; }
    label { display: block; margin-bottom: 0.3rem; font-size: 0.9rem; color: #aaa; }
    input { width: 100%; padding: 0.7rem; background: #1a1a2e; border: 1px solid #444; border-radius: 6px; color: #eee; font-size: 1rem; }
    input:focus { outline: none; border-color: #e94560; }
    .btn { width: 100%; padding: 0.75rem; background: #e94560; color: #fff; border: none; border-radius: 6px; font-size: 1rem; font-weight: 600; cursor: pointer; margin-top: 0.5rem; }
    .btn:hover { opacity: 0.9; }
    .flash { padding: 0.6rem; background: #b71c1c; border: 1px solid #f44336; border-radius: 6px; margin-bottom: 1rem; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="login-box">
    <h2>V Rising Admin</h2>
    {% with messages = get_flashed_messages() %}
    {% for message in messages %}
    <div class="flash">{{ message }}</div>
    {% endfor %}
    {% endwith %}
    <form method="POST" action="/login">
      <div class="field">
        <label for="username">Username</label>
        <input type="text" id="username" name="username" required autofocus>
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input type="password" id="password" name="password" required>
      </div>
      <button type="submit" class="btn">Login</button>
    </form>
  </div>
</body>
</html>
HTML

cat > "$VRISING_HOME/admin-panel/templates/index.html" << 'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>V Rising Server Admin</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #1a1a2e; color: #eee; min-height: 100vh; }
    .container { max-width: 900px; margin: 0 auto; padding: 2rem 1rem; }
    h1 { color: #e94560; margin-bottom: 0.5rem; }
    .status-bar { display: flex; align-items: center; gap: 1rem; margin-bottom: 2rem; padding: 1rem; background: #16213e; border-radius: 8px; }
    .status-dot { width: 12px; height: 12px; border-radius: 50%; }
    .status-dot.running { background: #4caf50; }
    .status-dot.stopped { background: #f44336; }
    .status-dot.unknown { background: #ff9800; }
    .flash { padding: 0.75rem 1rem; border-radius: 6px; margin-bottom: 1rem; }
    .flash.success { background: #1b5e20; border: 1px solid #4caf50; }
    .flash.error { background: #b71c1c; border: 1px solid #f44336; }
    .tabs { display: flex; gap: 0; margin-bottom: 0; }
    .tab { padding: 0.75rem 1.5rem; background: #16213e; border: 1px solid #333; border-bottom: none; border-radius: 8px 8px 0 0; cursor: pointer; color: #aaa; }
    .tab.active { background: #0f3460; color: #fff; border-color: #e94560; }
    .editor-panel { background: #0f3460; border: 1px solid #333; border-radius: 0 8px 8px 8px; padding: 1.5rem; margin-bottom: 1.5rem; }
    textarea { width: 100%; min-height: 400px; background: #1a1a2e; color: #eee; border: 1px solid #444; border-radius: 6px; padding: 1rem; font-family: 'Fira Code', 'Consolas', monospace; font-size: 0.9rem; resize: vertical; line-height: 1.5; }
    textarea:focus { outline: none; border-color: #e94560; }
    .btn { padding: 0.6rem 1.5rem; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; font-weight: 600; transition: opacity 0.2s; }
    .btn:hover { opacity: 0.85; }
    .btn-save { background: #4caf50; color: #fff; }
    .btn-restart { background: #e94560; color: #fff; }
    .btn-logout { background: #555; color: #fff; }
    .actions { display: flex; gap: 0.75rem; margin-top: 1rem; align-items: center; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="container">
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
      <h1>monsoon-vr Admin</h1>
      <a href="/logout" class="btn btn-logout">Logout</a>
    </div>
    <div class="status-bar">
      <span class="status-dot {{ status }}"></span>
      <span>Server: <strong>{{ status }}</strong></span>
      <span style="flex:1;"></span>
      <form method="POST" action="/restart" style="margin:0;">
        <button type="submit" class="btn btn-restart" onclick="return confirm('Restart the server? Players will be disconnected.')">Restart Server</button>
      </form>
    </div>
    {% with messages = get_flashed_messages(with_categories=true) %}
    {% for category, message in messages %}
    <div class="flash {{ category }}">{{ message }}</div>
    {% endfor %}
    {% endwith %}
    <div class="tabs">
      <div class="tab active" onclick="switchTab('host')">Host Settings</div>
      <div class="tab" onclick="switchTab('game')">Game Settings</div>
    </div>
    <div id="panel-host" class="editor-panel">
      <form method="POST" action="/save/host">
        <textarea name="config" id="host-editor" spellcheck="false">{{ host_json }}</textarea>
        <div class="actions">
          <button type="submit" class="btn btn-save">Save Host Settings</button>
          <span style="color:#aaa; font-size:0.85rem;">Requires server restart to take effect</span>
        </div>
      </form>
    </div>
    <div id="panel-game" class="editor-panel hidden">
      <form method="POST" action="/save/game">
        <textarea name="config" id="game-editor" spellcheck="false">{{ game_json }}</textarea>
        <div class="actions">
          <button type="submit" class="btn btn-save">Save Game Settings</button>
          <span style="color:#aaa; font-size:0.85rem;">Requires server restart to take effect</span>
        </div>
      </form>
    </div>
  </div>
  <script>
    function switchTab(tab) {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.editor-panel').forEach(p => p.classList.add('hidden'));
      if (tab === 'host') {
        document.querySelectorAll('.tab')[0].classList.add('active');
        document.getElementById('panel-host').classList.remove('hidden');
      } else {
        document.querySelectorAll('.tab')[1].classList.add('active');
        document.getElementById('panel-game').classList.remove('hidden');
      }
    }
  </script>
</body>
</html>
HTML

# --- Set up daily backup cron ---
cat > /etc/cron.daily/vrising-backup << 'CRON'
#!/bin/bash
BACKUP_DIR="/opt/vrising/backups"
mkdir -p "$BACKUP_DIR"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
tar -czf "$BACKUP_DIR/vrising-save-$TIMESTAMP.tar.gz" -C /opt/vrising persistentdata/
# Keep only last 7 days of backups
find "$BACKUP_DIR" -name "vrising-save-*.tar.gz" -mtime +7 -delete
CRON
chmod +x /etc/cron.daily/vrising-backup

# --- Start services ---
cd "$VRISING_HOME"
docker compose up -d --build

echo "=== V Rising Setup Complete: $(date) ==="
echo "Game server will be ready in ~25 minutes (first boot SteamCMD download)"
echo "Admin panel available at http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4):8080"
