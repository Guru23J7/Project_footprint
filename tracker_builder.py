import requests
from urllib.parse import urlparse
import os

# Configuration
EASYPRIVACY_URL = "https://easylist.to/easylist/easyprivacy.txt"
TRACKER_DOMAINS_FILE = "tracker_domains.txt"

def build_tracker_domain_set():
    """
    Downloads the EasyPrivacy list, parses it, and extracts only the 
    base tracker domains into a set for fast lookup.
    """
    try:
        print(f"📥 Downloading tracker list from {EASYPRIVACY_URL}...")
        response = requests.get(EASYPRIVACY_URL, timeout=10)
        response.raise_for_status()

        raw_rules = response.text.splitlines()
        tracker_domains = set()

        for rule in raw_rules:
            rule = rule.strip()
            if not rule or rule.startswith('!') or rule.startswith('['):
                continue

            # Extract the base domain from the Adblock Plus syntax: ||domain^
            if rule.startswith("||") and "^" in rule:
                domain_with_suffix = rule[2:].split('^')[0]

                if '/' in domain_with_suffix:
                    parsed_url = urlparse(f"http://{domain_with_suffix}")
                    domain = parsed_url.netloc
                else:
                    domain = domain_with_suffix

                if '.' in domain and len(domain) > 3:
                    tracker_domains.add(domain)

        # Save the pure domain list to a file for checking
        with open(TRACKER_DOMAINS_FILE, 'w') as f:
            for domain in sorted(list(tracker_domains)):
                f.write(domain + '\n')

        print(f" Tracker list processed successfully. {len(tracker_domains)} unique domains extracted.")
        print(f"Domain list saved to: **{TRACKER_DOMAINS_FILE}**")

        return tracker_domains

    except requests.exceptions.RequestException as e:
        print(f" Error downloading tracker list: {e}")
        return set()

if __name__ == "__main__":
    # Running the function directly will create the tracker_domains.txt file
    build_tracker_domain_set()