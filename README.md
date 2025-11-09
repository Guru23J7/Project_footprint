# Digital Footprint Analysis Tool

## Project Overview
This project is a comprehensive digital footprint analysis tool that helps users understand and visualize how their data is being tracked and shared across various websites. The tool performs automated login attempts, captures network traffic, identifies potential data leaks, and creates an interactive visualization of the data flow.

## Features
- 🔍 Automated website login and network traffic capture
- 🛡️ Real-time data leak detection
- 📊 Interactive data visualization (2D and 3D)
- 🎯 Tracker domain identification
- 📈 Network traffic classification
- 🔄 Multiple visualization layouts (Force, Radial, Grid, 3D)

## Components

### 1. Main Project Controller (`main_project.py`)
The main orchestrator that runs the entire analysis pipeline in sequence:
1. Updates tracker domain list
2. Performs automated login and captures network traffic
3. Generates visualization data
4. Starts a local web server for visualization

### 2. Tracker Builder (`tracker_builder.py`)
- Downloads and processes EasyPrivacy list from easylist.to
- Extracts and maintains a clean list of tracker domains
- Saves domains to `tracker_domains.txt` for reference

### 3. Data Classifier (`data_classifier.py`)
Key features:
- Automated login simulation using Playwright
- Network traffic capture and analysis
- PII (Personally Identifiable Information) detection
- Data leak identification
- Traffic classification into categories:
  - First-Party
  - Ad/Analytics Tracker
  - Content Delivery Network
  - Third-Party Service
  - Data Leak Detection

Supported Services:
- Google
- YouTube
- Spotify
- Amazon

### 4. Graph Generator (`graph_generator.py`)
Transforms the classified data into a visualization-ready format:
- Converts CSV data to node-link graph structure
- Assigns visual attributes (colors, sizes)
- Creates hierarchical data relationships
- Outputs `visualization_graph.json`

### 5. Visualization Interface
Components:
- `index.html`: Main visualization interface
- `visualization.js`: Core visualization logic
- `simplified_visualization.js`: Alternative simplified view
- `3d-helpers.js`: 3D visualization utilities
- `helpers.js`: Common helper functions

Features:
- Multiple layout options:
  - Force-directed
  - Radial
  - Grid
  - 3D view
- Interactive controls:
  - Zoom
  - Pan
  - Node dragging
  - Filtering
- Visual indicators:
  - Color-coded nodes
  - Sized by importance
  - Animated data flow
  - Warning indicators for leaks

## Technical Implementation

### Data Flow
1. **Collection Phase**
   ```
   Website Login → Network Capture → Raw JSON Data
   ```

2. **Analysis Phase**
   ```
   Raw Data → Classification → PII Detection → CSV Output
   ```

3. **Visualization Phase**
   ```
   CSV Data → Graph Structure → Interactive Visualization
   ```

### Security Features
- Real-time PII detection
- Data leak alerts
- Third-party tracker identification
- Secure credential handling

### Visualization Features
- Node coloring scheme:
  - Main Site: #3498db (Blue)
  - Trackers: #f39c12 (Orange)
  - Data Leaks: #c0392b (Red)
  - CDN: #27ae60 (Green)
  - Others: #95a5a6 (Grey)
- Interactive elements:
  - Tooltips with detailed information
  - Highlight connected nodes
  - Dynamic filtering
  - Search functionality

## Usage

1. **Setup**
   ```bash
   # Install required Python packages
   pip install requests playwright pandas networkx

   # Install Playwright browsers
   playwright install
   ```

2. **Running the Analysis**
   ```bash
   python main_project.py
   ```

3. **View Results**
   - Start the local server:
     ```bash
     python -m http.server 8000
     ```
   - Open browser to: `http://localhost:8000/index.html`

## Output Files
- `tracker_domains.txt`: List of identified tracker domains
- `raw_network_log.json`: Raw captured network traffic
- `classified_data_with_leak_check.csv`: Analyzed and classified data
- `visualization_graph.json`: Processed data for visualization

## Sample Output
The visualization will show:
- Central node representing the main website
- Connected nodes showing third-party connections
- Color-coded relationships and risk levels
- Interactive data flow animations
- Warning indicators for potential data leaks

## Technical Requirements
- Python 3.6+
- Modern web browser with WebGL support
- Required Python packages:
  - requests
  - playwright
  - pandas
  - networkx
- JavaScript libraries (included):
  - D3.js
  - Three.js
  - Force-Graph

## Best Practices for Usage
1. Use test credentials for initial testing
2. Review the generated CSV data for accuracy
3. Examine highlighted data leak warnings
4. Use different visualization layouts for different insights
5. Export and save results for comparison

## Privacy Considerations
- Tool is for educational and analytical purposes
- No actual credentials are stored
- Local analysis only
- Data is not transmitted to external servers

## Future Enhancements
- [ ] Support for more service providers
- [ ] Enhanced PII detection patterns
- [ ] Additional visualization layouts
- [ ] Batch analysis mode
- [ ] Export reports in different formats
- [ ] Custom tracker list support
- [ ] Historical data comparison
- [ ] Advanced filtering options

## Contributing
Contributions are welcome! Please feel free to submit a Pull Request.