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
    """Read a JSON config file, return dict or empty dict if missing."""
    try:
        with open(filepath, "r", encoding="utf-8-sig") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def write_json(filepath, data):
    """Write dict to JSON config file with pretty formatting."""
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def restart_vrising():
    """Restart the V Rising container via Docker CLI."""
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
    """Check if V Rising container is running."""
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
