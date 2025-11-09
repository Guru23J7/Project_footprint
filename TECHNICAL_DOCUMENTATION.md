# Technical Documentation

## Data Structures and File Formats

### 1. Raw Network Log (`raw_network_log.json`)
```json
[
    {
        "source_url": "https://accounts.google.com",
        "destination_url": "https://analytics.google.com/collect",
        "destination_domain": "analytics.google.com",
        "method": "POST",
        "resource_type": "xhr",
        "post_data": "[encrypted]"
    }
]
```

### 2. Classified Data (`classified_data_with_leak_check.csv`)
```csv
source_url,destination_domain,classification,post_data
accounts.google.com,analytics.google.com,Ad/Analytics Tracker (High Risk),[data]
accounts.google.com,accounts.google.com,First-Party,[data]
```

### 3. Visualization Graph (`visualization_graph.json`)
```json
{
    "nodes": [
        {
            "id": "accounts.google.com",
            "type": "Main Site",
            "color": "#3498db",
            "size": 30
        }
    ],
    "links": [
        {
            "source": "accounts.google.com",
            "target": "analytics.google.com",
            "relationship": "Ad/Analytics Tracker"
        }
    ]
}
```

## Component Specifications

### 1. Tracker Builder
- **Input**: EasyPrivacy list URL
- **Output**: `tracker_domains.txt`
- **Processing**:
  - Downloads rules from easylist.to
  - Filters for domain-specific rules
  - Extracts base domains
  - Removes duplicates
  - Sorts alphabetically

### 2. Data Classifier
- **PII Detection Patterns**:
```python
PII_REGEX = re.compile(
    r'(passw(or)?d|token|auth|session|credential|key|'
    r'[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|'
    r'[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*)',
    re.IGNORECASE 
)
```

- **Classification Categories**:
  1. First-Party
  2. Ad/Analytics Tracker (High Risk)
  3. Content Delivery Network (CDN)
  4. Other Third-Party Service
  5. Data Leak Alert

### 3. Graph Generator
- **Node Attributes**:
  - `type`: Classification category
  - `color`: Visual identifier
  - `size`: Importance indicator
  - `id`: Domain name

- **Link Attributes**:
  - `source`: Origin domain
  - `target`: Destination domain
  - `relationship`: Connection type
  - `weight`: Connection strength

### 4. Visualization Specifications

#### Color Scheme
```javascript
const CONFIG = {
    colors: {
        mainSite: '#4285f4',    // Google Blue
        tracker: '#ea4335',      // Red
        dataLeak: '#fbbc05',     // Yellow
        thirdParty: '#34a853',   // Green
        connection: '#999999'     // Grey
    }
}
```

#### Node Sizes
```javascript
node: {
    mainSize: 30,        // Main site
    trackerSize: 15,     // Trackers
    normalSize: 10,      // Other sites
    spacing: 200         // Node spacing
}
```

#### Animation Settings
```javascript
animation: {
    duration: 1000,    // Transition duration
    delay: 100         // Animation delay
}
```

## Performance Considerations

### 1. Browser Performance
- Recommended minimum specifications:
  - 4GB RAM
  - Modern GPU with WebGL support
  - Recent version of Chrome/Firefox/Safari

### 2. Network Capture
- Average capture time: 30-60 seconds
- Data size: ~100KB - 1MB per session
- Storage format: Compressed JSON

### 3. Visualization Performance
- Node limit: ~1000 nodes for smooth performance
- Link limit: ~2000 links for smooth performance
- Recommended maximum dataset size: 5MB

## Error Handling

### 1. Network Capture Errors
```python
try:
    response = requests.get(EASYPRIVACY_URL, timeout=10)
    response.raise_for_status()
except requests.exceptions.RequestException as e:
    print(f"Error downloading tracker list: {e}")
    return set()
```

### 2. Data Classification Errors
- Invalid URLs skipped
- Malformed data logged
- Timeout handling for requests

### 3. Visualization Errors
- Missing data fallbacks
- Layout reset options
- Error boundary implementation

## Testing Procedures

### 1. Unit Tests
- Test tracker domain extraction
- Test PII detection patterns
- Test data classification logic

### 2. Integration Tests
- Test complete pipeline flow
- Test data transformation
- Test visualization rendering

### 3. Performance Tests
- Test with large datasets
- Test browser performance
- Test memory usage

## Security Measures

### 1. Data Protection
- No credential storage
- Local analysis only
- PII detection and warning

### 2. Network Security
- HTTPS only connections
- Timeout implementations
- Error handling for failed connections

### 3. Browser Security
- Content Security Policy
- XSS protection
- CORS handling

## Maintenance and Updates

### 1. Tracker List Updates
- Automatic updates from EasyPrivacy
- Local cache with TTL
- Version tracking

### 2. Code Updates
- Dependencies in package.json
- Browser compatibility checks
- Security patch implementation

### 3. Documentation Updates
- Change log maintenance
- API documentation
- User guide updates

## Troubleshooting Guide

### Common Issues and Solutions

1. **Network Capture Fails**
   - Check internet connection
   - Verify service availability
   - Check browser installation

2. **Visualization Not Loading**
   - Verify WebGL support
   - Check file permissions
   - Clear browser cache

3. **Performance Issues**
   - Reduce dataset size
   - Use simplified view
   - Clear browser data

## API Reference

### 1. Python Functions
```python
def capture_network_requests(service_config: dict, output_file: str)
def classify_data(raw_data: list, tracker_set: set, main_domain: str)
def generate_graph_data(input_file: str, output_file: str)
```

### 2. JavaScript Functions
```javascript
function initVisualization(containerId)
function switchLayout(layout)
function updateVisibility()
```

### 3. Configuration Options
```javascript
const visualizationConfig = {
    layouts: ['force', 'radial', 'grid', '3d'],
    filters: ['all', 'trackers', 'leaks', 'cdn'],
    animations: true,
    labels: true
}
```