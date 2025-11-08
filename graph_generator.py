import pandas as pd
import networkx as nx
import json
import os
from urllib.parse import urlparse

# --- Configuration ---
CLASSIFIED_INPUT_FILE = "classified_data_with_leak_check.csv"
GRAPH_OUTPUT_FILE = "visualization_graph.json"
# ---------------------

def generate_graph_data(input_file: str, output_file: str):
    """
    Reads the classified CSV and converts it into a Node-Link graph 
    structure (JSON) using NetworkX, setting visual attributes.
    """
    if not os.path.exists(input_file):
        print(f"❌ Error: Input file not found at {input_file}.")
        return

    print(f"🔗 Phase 3: Generating graph from {input_file}...")
    
    df = pd.read_csv(input_file)
    G = nx.Graph()
    
    # Extract the main site domain
    main_site_domain = urlparse(df['source_url'].iloc[0]).netloc

    # 3. Add the Main Site Node (Anchor/Start of Flow)
    G.add_node(
        main_site_domain, 
        type="Main Site", 
        color="#3498db", # Bright Blue (Anchor)
        size=30          # Largest size to draw attention
    )

    # 4. Add Third-Party Nodes and Edges with Visual Gradient
    for index, row in df.iterrows():
        source = main_site_domain
        target = row['destination_domain']
        classification = row['classification']
        
        # --- VISUAL GRADIENT LOGIC (The "State Flow" Render) ---
        if "DATA LEAK" in classification:
            color = "#c0392b" # Deep Red (Highest Priority)
            size = 25         # Large, secondary to Main Site
        elif "Tracker" in classification:
            color = "#f39c12" # Orange/Amber (Warning)
            size = 20
        elif "CDN" in classification:
            color = "#27ae60" # Emerald Green (Utility/Safe)
            size = 15
        elif "First-Party" in classification:
             # Skip adding separate nodes for the main site if it's already the anchor
             if target == main_site_domain: continue
             color = "#3498db" # Blue
             size = 20
        else:
            color = "#95a5a6" # Grey (Other/Unknown)
            size = 10
        # -----------------------------------------------------

        # Add the Node
        G.add_node(
            target, 
            type=classification, 
            color=color, 
            size=size
        )
        
        # Add the Edge (connection)
        G.add_edge(
            source, 
            target, 
            relationship=classification, 
            weight=1 # Could be dynamically set by request count if desired
        )

    # 5. Export to D3.js JSON format
    graph_data = nx.node_link_data(G)
    
    with open(output_file, 'w') as f:
        json.dump(graph_data, f, indent=4)

    print("✅ Graph generation complete!")
    print(f"The visualization data is saved to: **{GRAPH_OUTPUT_FILE}**")

if __name__ == "__main__":
    generate_graph_data(CLASSIFIED_INPUT_FILE, GRAPH_OUTPUT_FILE)