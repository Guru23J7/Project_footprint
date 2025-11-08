import os
import sys
import time
from pathlib import Path

# --- Configuration ---
# Set the current directory as the working directory for all commands
SCRIPT_DIR = Path(__file__).parent.resolve()
PYTHON_EXECUTABLE = sys.executable or "python"

def run_step(step_number, script_name, description):
    """Utility function to execute a Python script and check its return code."""
    print(f"\n--- {step_number}/3: Running {description} ---")
    command = f"{PYTHON_EXECUTABLE} {SCRIPT_DIR / script_name}"
    
    # We use os.system for the simplest execution method
    result = os.system(command)
    
    if result != 0:
        print(f"❌ ERROR: {script_name} failed with exit code {result}. Stopping pipeline.")
        sys.exit(1)
    print(f"✅ {description} finished successfully.")

def main():
    print("Starting simplified Digital Footprint Analysis Pipeline...")
    
    # 1. Tracker Builder (Prepares the domain list)
    run_step(1, "tracker_builder.py", "Tracker Builder (Update Domain List)")

    # 2. Data Classifier (Launches browser, attempts login, generates CSV)
    # The user must interact with the browser when it opens.
    run_step(2, "data_classifier.py", "Data Classifier (Automated Login & Capture)")

    # 3. Graph Generator (Creates the visualization_graph.json)
    run_step(3, "graph_generator.py", "Graph Generator (Create JSON)")

    
    # --- Manual Step: Start the Web Server ---
    print("\n\n####################################################################")
    print("✅ PIPELINE COMPLETE. Data is ready for visualization.")
    print("####################################################################")
    print("\n--- MANUAL STEP 4: START VISUALIZATION SERVER ---")
    print(f"1. Navigate to your project directory.")
    print(f"2. In your terminal, run the server command:")
    print(f"   {PYTHON_EXECUTABLE} -m http.server 8000")
    print(f"3. Open your browser to: http://localhost:8000/index.html")
    print("\n(Press Ctrl+C in the terminal to stop the server when done.)")

if __name__ == "__main__":
    main()