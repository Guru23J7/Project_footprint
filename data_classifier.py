from playwright.sync_api import sync_playwright
import json
from urllib.parse import urlparse
import pandas as pd
import re
import os
import time
import random
# --- PII PATTERN DEFINITION (CONSOLIDATED & COMPREHENSIVE) ---
PII_REGEX = re.compile(
    r'(passw(or)?d|token|auth|session|credential|key|'            
    r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|'            
    r'[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*)',     
    re.IGNORECASE 
)
# -----------------------------------------------------------------

# --- Multi-Service Configuration ---

SERVICE_CONFIGS = {
    "google": {
        "url": "https://accounts.google.com/servicelogin",
        "main_domain": "google.com",
        "login_steps": [
            {'action': 'fill', 'selector': 'input[type="email"]', 'value': 'TEST_EMAIL'},
            {'action': 'click', 'selector': '#identifierNext'},
            {'action': 'fill', 'selector': 'input[type="password"]', 'value': 'TEST_PASSWORD'},
            {'action': 'click', 'selector': '#passwordNext'}
        ]
    },
    "youtube": {
        "url": "https://www.youtube.com/signin",
        "main_domain": "youtube.com",
        "login_steps": [
             # Google step 1: YouTube redirects to Google sign-in
            {'action': 'fill', 'selector': 'input[type="email"]', 'value': 'TEST_EMAIL'},
            {'action': 'click', 'selector': '#identifierNext'},
            {'action': 'fill', 'selector': 'input[type="password"]', 'value': 'TEST_PASSWORD'},
            {'action': 'click', 'selector': '#passwordNext'}
        ]
    },
    "spotify": {
        # Using a reliable test sign-in endpoint (simplified for this example)
        "url": "https://accounts.spotify.com/en/login",
        "main_domain": "spotify.com",
        "login_steps": [
            {'action': 'fill', 'selector': '#login-username', 'value': 'TEST_EMAIL'},
            {'action': 'fill', 'selector': '#login-password', 'value': 'TEST_PASSWORD'},
            {'action': 'click', 'selector': '#login-button'}
        ]
    },
    "amazon": {
        "url": "https://www.amazon.com/ap/signin",
        "main_domain": "amazon.com",
        "login_steps": [
            {'action': 'fill', 'selector': '#ap_email', 'value': 'TEST_EMAIL'},
            {'action': 'fill', 'selector': '#ap_password', 'value': 'TEST_PASSWORD'},
            {'action': 'click', 'selector': '#signInSubmit'}
        ]
    }
}

# --- User Input for Service Selection and Credentials ---
def get_user_selection():
    print("\n=== Digital Footprint Analyzer ===")
    print("Available websites to analyze:")
    for idx, name in enumerate(SERVICE_CONFIGS.keys(), 1):
        print(f"{idx}. {name.title()}")
    
    while True:
        try:
            choice = int(input("\nEnter the number of the website to analyze (1-4): "))
            if 1 <= choice <= len(SERVICE_CONFIGS):
                service_name = list(SERVICE_CONFIGS.keys())[choice - 1]
                email = input(f"\nEnter email for {service_name} (or press Enter for test@example.com): ").strip()
                password = input("Enter password (or press Enter for test123): ").strip()
                
                return (
                    service_name,
                    email if email else "test@example.com",
                    password if password else "test123"
                )
            else:
                print("❌ Invalid choice. Please select a number from the list.")
        except ValueError:
            print("❌ Please enter a valid number.")

# Get user's choice and credentials
DEFAULT_SERVICE_NAME, TEST_EMAIL, TEST_PASSWORD = get_user_selection()
SELECTED_SERVICE = SERVICE_CONFIGS[DEFAULT_SERVICE_NAME]
print(f"\n✅ Selected service: {DEFAULT_SERVICE_NAME}")

# --- Output Files ---
RAW_LOG_FILE = "raw_network_log.json"
TRACKER_DOMAINS_FILE = "tracker_domains.txt"
CLASSIFIED_OUTPUT_FILE = "classified_data_with_leak_check.csv"
# ---------------------

def capture_network_requests(service_config: dict, output_file: str):
    """PHASE 1: Captures network requests during automated login and saves data."""
    
    url = service_config['url']
    request_log = []
    
    def log_request(request):
        # ... (log_request function body remains the same) ...
        try:
            if request.method in ["GET", "POST", "PUT"]:
                destination_url = request.url
                destination_domain = urlparse(destination_url).netloc
                
                post_data = None
                if request.method in ["POST", "PUT"]:
                    try:
                        post_data = request.post_data
                    except Exception as e:
                        print(f"Warning: Could not get postData for {destination_domain}: {e}")
                        
                log_entry = {
                    "source_url": url,
                    "destination_url": destination_url,
                    "destination_domain": destination_domain,
                    "method": request.method,
                    "resource_type": request.resource_type,
                    "post_data": post_data,
                }
                request_log.append(log_entry)
        except Exception as e:
            print(f"Error logging request: {e}")

    # 2. Run the Playwright browser simulation
    print(f"🚀 Phase 1: Capturing network traffic for {service_config['main_domain']}...")
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=False) 
            page = browser.new_page()

            page.on("request", log_request)
            page.goto(url, wait_until="domcontentloaded") 
            
            # --- START GENERIC AUTOMATED LOGIN ---
            print(f"🤖 Starting automated login sequence...")
            try:
                for step in service_config['login_steps']:
                    # Replace placeholder credentials with actual test data
                    value = step['value'].replace("TEST_EMAIL", TEST_EMAIL).replace("TEST_PASSWORD", TEST_PASSWORD)
                    
                    # Wait for the selector to ensure the page is ready before acting
                    page.wait_for_selector(step['selector'], timeout=15000) 
                    
                    if step['action'] == 'fill':
                        page.fill(step['selector'], value)
                    elif step['action'] == 'click':
                        page.click(step['selector'])

                    time.sleep(1) # Brief wait after action

                print("✅ Credentials submitted. Waiting briefly to capture POST data...")
                page.wait_for_timeout(3000) # Wait to capture the critical POST data

            except Exception as e:
                print(f"❌ Login automation failed for {service_config['main_domain']}. Error: {e}")
                
            browser.close()

        with open(output_file, 'w') as f:
            json.dump(request_log, f, indent=4)
        print(f"✅ Capture complete. Log saved to: {output_file}")
        return request_log
    except Exception as e:
        print(f"❌ Playwright Capture Error: {e}")
        return []

# ----------------------------------------------------
# ⬇️ DEFINITION FOR load_tracker_list ⬇️
def load_tracker_list(file_path: str) -> set:
    """Loads the tracker domains set generated by tracker_builder.py."""
    if not os.path.exists(file_path):
        print(f"❌ Error: Tracker domain file not found at {file_path}. Run tracker_builder.py first.")
        return set()
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            tracker_domains = {line.strip() for line in f if line.strip()}
        print(f"Loaded {len(tracker_domains)} known tracker domains.")
        return tracker_domains
    except Exception as e:
        print(f"Warning: failed to read tracker list: {e}")
        return set()


# ----------------------------------------------------
# ⬇️ DEFINITION FOR check_for_leak ⬇️
def check_for_leak(domain: str, post_data: str | None, main_domain: str) -> str:
    """Checks post_data against PII patterns when sending to a third-party."""

    # Treat subdomains of main_domain as first‑party
    def is_first_party(d: str, root: str) -> bool:
        return d == root or d.endswith('.' + root)

    KNOWN_SECURE = {main_domain, 'google.com', 'gstatic.com'}
    is_third_party = (domain not in KNOWN_SECURE) and not any(is_first_party(domain, d) for d in KNOWN_SECURE)

    if is_third_party:
        if post_data and PII_REGEX.search(str(post_data)):
            return "🚨 REAL-TIME DATA LEAK (PII/Creds Detected) 🚨"
    return ""


# ----------------------------------------------------
# ⬇️ DEFINITION FOR classify_data ⬇️
def classify_data(raw_data: list, tracker_set: set, main_domain: str) -> pd.DataFrame:
    """Classifies each network request and applies the leak check."""
    if not raw_data:
        print("No raw data to classify.")
        return pd.DataFrame()

    df = pd.DataFrame(raw_data)

    def get_classification_and_leak_status(row):
        domain = row.get('destination_domain', '')

        # Priority 1: leak check
        leak_status = check_for_leak(domain, row.get('post_data'), main_domain)
        if leak_status:
            return leak_status

        # Priority 2: standard classification
        if domain and (domain == main_domain or domain.endswith('.' + main_domain)):
            return "First-Party"
        elif domain in tracker_set:
            return "Ad/Analytics Tracker (High Risk)"
        elif 'cdn' in domain or 'jsdelivr' in domain:
            return "Content Delivery Network (CDN)"
        else:
            return "Other Third-Party Service"

    df['classification'] = df.apply(get_classification_and_leak_status, axis=1)
    print("✅ Classification and Leak Check complete.")
    return df


# ----------------------------------------------------
# ⬇️ MAIN EXECUTION BLOCK ⬇️
# ----------------------------------------------------
if __name__ == "__main__":
    # --- Step A: Run Capture (Phase 1) ---
    raw_data = capture_network_requests(SELECTED_SERVICE, RAW_LOG_FILE)

    if raw_data:
        # --- Step B: Load Tracker List ---
        tracker_set = load_tracker_list(TRACKER_DOMAINS_FILE)
        
        # --- Step C: Run Classification and Leak Check (Phase 2) ---
        # Pass the main_domain from the selected configuration
        classified_df = classify_data(raw_data, tracker_set, SELECTED_SERVICE['main_domain'])

        # --- Step D: Save the Classified Data ---
        if not classified_df.empty:
            final_df = classified_df[[
                'source_url', 
                'destination_domain', 
                'classification',
                'post_data' 
            ]].drop_duplicates()
            
            final_df.to_csv(CLASSIFIED_OUTPUT_FILE, index=False)
            print(f"\n📊 Final classified data saved to: **{CLASSIFIED_OUTPUT_FILE}**")