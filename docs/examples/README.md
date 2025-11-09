# Example Outputs

This directory contains example outputs from the Digital Footprint Analysis Tool.

## 1. Raw Network Log Example

```json
{
    "source_url": "https://accounts.google.com",
    "destination_url": "https://analytics.google.com/collect",
    "destination_domain": "analytics.google.com",
    "method": "POST",
    "resource_type": "xhr",
    "post_data": "[encrypted]"
}
```

## 2. Classified Data Example

```csv
source_url,destination_domain,classification,post_data
accounts.google.com,analytics.google.com,"Ad/Analytics Tracker (High Risk)",[data]
accounts.google.com,accounts.google.com,"First-Party",[data]
youtube.com,doubleclick.net,"Ad/Analytics Tracker (High Risk)",[data]
```

## 3. Visualization Graph Example

```json
{
    "nodes": [
        {
            "id": "accounts.google.com",
            "type": "Main Site",
            "color": "#3498db",
            "size": 30
        },
        {
            "id": "analytics.google.com",
            "type": "Tracker",
            "color": "#e74c3c",
            "size": 20
        }
    ],
    "links": [
        {
            "source": "accounts.google.com",
            "target": "analytics.google.com",
            "relationship": "Ad/Analytics Tracker",
            "weight": 1
        }
    ]
}
```

## 4. Tracker Domains Example

```text
analytics.google.com
doubleclick.net
googleadservices.com
scorecardresearch.com
facebook.com
```

## 5. Data Leak Detection Example

```text
🚨 REAL-TIME DATA LEAK DETECTED 🚨
Domain: analytics.example.com
Type: PII/Credentials Detected
Risk Level: High
```