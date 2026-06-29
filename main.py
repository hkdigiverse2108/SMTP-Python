import os
import subprocess
import time
import sys
import socket

def load_env(env_path):
    """Simple parser to load environment variables from a .env file"""
    env = {}
    if os.path.exists(env_path):
        with open(env_path, 'r', encoding='utf-8') as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith('#'):
                    parts = line.split('=', 1)
                    if len(parts) == 2:
                        env[parts[0].strip()] = parts[1].strip()
    return env

def update_env_file(env_path, updates):
    """Updates key-value pairs in a .env file, preserving other lines"""
    if not os.path.exists(env_path):
        return
    with open(env_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
    
    new_lines = []
    keys_updated = set()
    
    for line in lines:
        stripped = line.strip()
        if stripped and not stripped.startswith('#') and '=' in stripped:
            key, _ = stripped.split('=', 1)
            key = key.strip()
            if key in updates:
                new_lines.append(f"{key}={updates[key]}\n")
                keys_updated.add(key)
                continue
        new_lines.append(line)
        
    # Append any keys that weren't already in the file
    for key, value in updates.items():
        if key not in keys_updated:
            new_lines.append(f"{key}={value}\n")
            
    with open(env_path, 'w', encoding='utf-8') as f:
        f.writelines(new_lines)

def is_port_free(port, host='127.0.0.1'):
    """Checks if a port is free on the host"""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind((host, int(port)))
            return True
        except socket.error:
            return False

def find_free_port(start_port, host='127.0.0.1'):
    """Finds the next available port starting from start_port"""
    port = int(start_port)
    while not is_port_free(port, host):
        print(f"[INFO] Port {port} is busy. Trying next port...")
        port += 1
    return str(port)

def run_command_in_dir(cmd, directory, shell=True):
    """Runs a command and waits for it to complete (like building frontend)"""
    print(f"\n[INFO] Running: {' '.join(cmd) if isinstance(cmd, list) else cmd} in {directory}")
    result = subprocess.run(cmd, cwd=directory, shell=shell)
    if result.returncode != 0:
        print(f"[ERROR] Command failed with exit code {result.returncode}")
        sys.exit(result.returncode)

def kill_process_tree(process):
    """Kills a process and all of its children (Windows specific command)"""
    if process is None:
        return
    try:
        if os.name == 'nt':
            # On Windows, taskkill is the most reliable way to kill process trees
            subprocess.run(['taskkill', '/F', '/T', '/PID', str(process.pid)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            process.terminate()
            process.wait(timeout=2)
    except Exception as e:
        print(f"[WARNING] Error killing process: {e}")

def main():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    frontend_dir = os.path.join(root_dir, "frontend")
    backend_dir = os.path.join(root_dir, "backend")

    # Load environments
    backend_env_path = os.path.join(backend_dir, ".env")
    frontend_env_path = os.path.join(frontend_dir, ".env")
    
    backend_env = load_env(backend_env_path)
    frontend_env = load_env(frontend_env_path)

    backend_host = backend_env.get("BACKEND_HOST", "127.0.0.1")
    initial_backend_port = backend_env.get("BACKEND_PORT", "5555")
    initial_frontend_port = frontend_env.get("PORT", "5003")

    print("\n=== STEP 1: Verifying Ports and Finding Free Ports ===")
    backend_port = find_free_port(initial_backend_port, backend_host)
    frontend_port = find_free_port(initial_frontend_port, "127.0.0.1")

    # If ports changed, update the .env files dynamically
    env_updates_needed = False
    backend_updates = {}
    frontend_updates = {}

    if backend_port != initial_backend_port:
        print(f"[INFO] Updating Backend Port to {backend_port}")
        backend_updates["BACKEND_PORT"] = backend_port
        frontend_updates["VITE_API_URL"] = f"http://127.0.0.1:{backend_port}/api/v1"
        env_updates_needed = True

    if frontend_port != initial_frontend_port:
        print(f"[INFO] Updating Frontend Port to {frontend_port}")
        frontend_updates["PORT"] = frontend_port
        backend_updates["FRONTEND_URL"] = f"http://localhost:{frontend_port}"
        env_updates_needed = True

    if env_updates_needed:
        print("[INFO] Dynamically updating configuration in .env files...")
        if backend_updates:
            update_env_file(backend_env_path, backend_updates)
        if frontend_updates:
            update_env_file(frontend_env_path, frontend_updates)

    # Determine Python executable inside virtual environment
    if os.name == 'nt':
        venv_python = os.path.join(backend_dir, "venv", "Scripts", "python.exe")
    else:
        venv_python = os.path.join(backend_dir, "venv", "bin", "python")

    # Fallback to system python if venv python doesn't exist
    if not os.path.exists(venv_python):
        print(f"[WARNING] Virtual environment python not found at {venv_python}. Using system python.")
        venv_python = sys.executable

    frontend_process = None
    backend_process = None

    try:
        # Step 2: Build the frontend with the correct env configuration
        print("\n=== STEP 2: Building Frontend (npm run build) ===")
        run_command_in_dir("npm run build", frontend_dir)

        # Step 3: Run frontend preview
        print(f"\n=== STEP 3: Running Frontend Preview on Port {frontend_port} ===")
        frontend_cmd = f"npm run preview -- --port {frontend_port}"
        frontend_process = subprocess.Popen(frontend_cmd, cwd=frontend_dir, shell=True)
        # Give Vite preview a moment to start up
        time.sleep(2)

        # Step 4: Run backend
        print(f"\n=== STEP 4: Running Backend Server on {backend_host}:{backend_port} ===")
        backend_cmd = f'"{venv_python}" -m uvicorn app.main:app --host {backend_host} --port {backend_port} --reload'
        backend_process = subprocess.Popen(backend_cmd, cwd=backend_dir, shell=True)

        print("\n=== Both servers are running. Press Ctrl+C to stop both. ===")
        
        # Keep the main process alive
        while True:
            # Check if any process has exited unexpectedly
            frontend_status = frontend_process.poll()
            backend_status = backend_process.poll()
            
            if frontend_status is not None:
                print(f"\n[WARNING] Frontend process stopped with exit code {frontend_status}")
                break
            if backend_status is not None:
                print(f"\n[WARNING] Backend process stopped with exit code {backend_status}")
                break
                
            time.sleep(1)

    except KeyboardInterrupt:
        print("\n[INFO] KeyboardInterrupt received. Shutting down servers...")
    finally:
        # Step 5: Shutdown both processes cleanly
        if frontend_process:
            print("[INFO] Stopping frontend preview...")
            kill_process_tree(frontend_process)
        if backend_process:
            print("[INFO] Stopping backend server...")
            kill_process_tree(backend_process)
        print("[INFO] All servers shutdown successfully.")

if __name__ == "__main__":
    main()

