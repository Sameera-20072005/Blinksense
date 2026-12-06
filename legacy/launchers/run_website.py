import subprocess
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
WEBSITE_DIR = PROJECT_ROOT / "website"

if __name__ == "__main__":
    raise SystemExit(subprocess.call([sys.executable, "app.py"], cwd=WEBSITE_DIR))
