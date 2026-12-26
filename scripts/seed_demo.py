import subprocess
import os

print("Seeding demo data...")
try:
    subprocess.run(["npm", "run", "seed"], cwd="server", check=True)
    print("Seeding successful!")
except subprocess.CalledProcessError as e:
    print(f"Seeding failed: {e}")
