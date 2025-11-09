// Global constants and elements (define these at the very top of your file)
const CHART_CONTAINER_ID = '#chart-container';
const SVG_ID = '#chart';
const GRAPH3D_ID = '#graph3d';

const width = d3.select(CHART_CONTAINER_ID).node().clientWidth || 1000;
const height = d3.select(CHART_CONTAINER_ID).node().clientHeight || 700;

const svg = d3.select(SVG_ID);
const tooltip = d3.select("#tooltip");
const graph3dContainer = d3.select(GRAPH3D_ID);
const layoutSelect = d3.select("#layout-select");

let graphData; // CRITICAL: Holds the data globally for all layout functions
let Graph3DInstance = null; // CRITICAL: Holds the 3D graph instance globally

// Color map for consistency between Python and JS
const TYPE_COLORS = {
    "Main Site": "#3498db", 
    "🚨 REAL-TIME DATA LEAK (PII/Creds Detected) 🚨": "#e74c3c",
    "Ad/Analytics Tracker (High Risk)": "#f39c12",
    "Content Delivery Network (CDN)": "#2ecc71",
    "Other Third-Party Service": "#95a5a6",
    "First-Party": "#3498db"
};

// ----------------------------------------------------
// 1. D3 HELPER FUNCTIONS (GLOBAL SCOPE)
// ----------------------------------------------------

function handleMouseOver(event, d) {
    tooltip.style("opacity", 1)
           .html(`
               <strong>Domain:</strong> ${d.id}<br>
               <strong>Type:</strong> ${d.type}<br>
               <strong>Size:</strong> ${d.size}
           `)
           .style("left", (event.pageX + 10) + "px")
           .style("top", (event.pageY - 20) + "px");
}

function handleMouseOut() {
    tooltip.style("opacity", 0);
}

// Drag helper functions
function drag(simulation) {
    function dragstarted(event) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
    }

    function dragged(event) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
    }

    function dragended(event) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
    }

    return d3.drag()
        .on("start", dragstarted)
        .on("drag", dragged)
        .on("end", dragended);
}

// ----------------------------------------------------
// 2. MAIN DATA LOADING AND CONTROL SETUP
// ----------------------------------------------------

d3.json("visualization_graph.json").then(graph => {
    graphData = graph; // Assign data to global variable
    
    // Set the main site name in the header
    const mainSiteNode = graphData.nodes.find(d => d.type === "Main Site");
    if (mainSiteNode) {
        d3.select("#main-site-name").text(mainSiteNode.id);
    }
    
    // Call the necessary setup functions
    setupControls(); // Attach listeners to the layout dropdown
    setupLegend(graphData.nodes); // Populate the legend
    
    // INITIAL RENDER CALL: Start with the Force Layout
    renderLayout('force'); 

}).catch(error => {
    console.error("Error loading or parsing JSON data:", error);
    d3.select("body").append("p").text("Failed to load visualization data. Ensure visualization_graph.json exists and is valid.");
});

// ----------------------------------------------------
// 3. LAYOUT SWITCHING AND INITIALIZATION FUNCTIONS
// ----------------------------------------------------

function setupControls() {
    layoutSelect.on("change", function() {
        renderLayout(this.value);
    });
    // NOTE: Add other control listeners (filter, reset) here
}

function renderLayout(layoutType) {
    if (!graphData) return;
    
    // 1. Manage container visibility
    if (layoutType === '3d') {
        svg.style('display', 'none');
        graph3dContainer.style('display', 'block');
        render3DLayout(); 
    } else {
        graph3dContainer.style('display', 'none');
        d3.select("#graph3d-controls").style('display', 'none');
        svg.style('display', 'block');
        svg.selectAll("*").remove(); 
        render2DLayout(layoutType, graphData); 
    }
}

// ----------------------------------------------------
// 4. 2D LAYOUT FUNCTION (Contains your adapted D3 logic)
// ----------------------------------------------------

function render2DLayout(layoutType, data) {
    let nodes = JSON.parse(JSON.stringify(data.nodes));
    let links = JSON.parse(JSON.stringify(data.links));
    let simulation; 

    // --- LAYOUT LOGIC ---
    // NOTE: This is where you would place logic for Radial and Grid layouts.
    if (layoutType === 'force') {
        // Spread nodes further apart while keeping links visible
        simulation = d3.forceSimulation(nodes)
            .force("link", d3.forceLink(links)
                .id(d => d.id)
                .distance(90)           // more spacing between connected nodes
                .strength(0.8))         // keep links cohesive
            .force("charge", d3.forceManyBody().strength(-220)) // stronger repulsion
            .force("collide", d3.forceCollide()
                .radius(d => Math.max(6, d.size || 8) + 12)
                .iterations(2))
            .force("center", d3.forceCenter(width / 2, height / 2))
            .on("tick", ticked);
    } 
    // Example: else if (layoutType === 'radial') { ... } 
    
    // ----------------------------------------------------
    // 5. DRAWING ELEMENTS (Adapted from your original code)
    // ----------------------------------------------------
    
    const link = svg.append("g").attr("class", "links").selectAll("line")
        .data(links).enter().append("line")
        .attr("stroke-width", 2.5)
        .attr("stroke", d => (d.relationship || "").includes("LEAK") ? "#e74c3c" : "#666")
        .attr("stroke-opacity", 0.85); 

    const node = svg.append("g").attr("class", "nodes").selectAll("circle")
        .data(nodes).enter().append("circle")
        .attr("r", d => Math.max(6, d.size || 8))
        .attr("fill", d => d.color || "#3498db")
        .call(drag(simulation)) // Apply drag behavior
        .on("mouseover", handleMouseOver)
        .on("mouseout", handleMouseOut);

    const label = svg.append("g").attr("class", "labels").selectAll("text")
        .data(nodes).enter().append("text")
        .attr("dy", 0)
        .text(d => d.id || d.type)
        .style("font-size", "11px")
        .style("pointer-events", "none")
        .each(function(d){
            // Pre-measure width to offset horizontally and avoid circle overlap
            const textSel = d3.select(this);
            const full = textSel.text();
            // Truncate very long labels for readability
            const display = full.length > 32 ? full.slice(0,29) + '…' : full;
            textSel.text(display);
        });

    // --- Tick Function (for Force Layout) ---
    function ticked() {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);
        // ... (rest of ticked function body) ...
        node.attr("cx", d => d.x).attr("cy", d => d.y);
       // Position labels slightly above and to the right depending on radius
       label.attr("x", d => d.x + (d.size || 10) + 6)
           .attr("y", d => d.y - (d.size || 10) - 4);
    }

    if (layoutType === 'force') {
        simulation.on("tick", ticked);
    } else {
        ticked(); // Execute positioning once for static layouts
    }
}


// ----------------------------------------------------
// 6. 3D LAYOUT FUNCTION (Integrated Code)
// ----------------------------------------------------
// Inside visualization.js

function renderLayout(layoutType) {
    if (!graphData) return;
    
    // 1. Manage container visibility
    if (layoutType === '3d') {
        d3.select(SVG_ID).style('display', 'none');
        d3.select(GRAPH3D_ID).style('display', 'block');
        
        // CRITICAL FIX: Add a small delay to allow the browser to render the container size
        // before we initialize the 3D canvas inside it.
        setTimeout(render3DLayout, 50); 
        
    } else {
        d3.select(GRAPH3D_ID).style('display', 'none');
        d3.select("#graph3d-controls").style('display', 'none');
        d3.select(SVG_ID).style('display', 'block');
        svg.selectAll("*").remove(); 
        render2DLayout(layoutType, graphData); 
    }
}

// ----------------------------------------------------
// 5. 3D LAYOUT FUNCTION (Rendered after delay)
// ----------------------------------------------------

function render3DLayout() {
    if (Graph3DInstance === null) {
        // --- Initialization Logic ---
        
        // Get dynamic dimensions from the now-visible container
        const width = d3.select(GRAPH3D_ID).node().clientWidth;
        const height = d3.select(GRAPH3D_ID).node().clientHeight;

        if (width === 0 || height === 0) {
            console.error("3D Error: Container size is zero. Initialization failed.");
            return;
        }

        Graph3DInstance = ForceGraph3D()(document.getElementById('graph3d'))
            .width(width).height(height)
            .graphData(graphData) 
            .nodeAutoColorBy('type')
            .backgroundColor('#101020'); 
        // Spread nodes out more in 3D as well
        try {
            Graph3DInstance.d3Force('link').distance(140);
            Graph3DInstance.d3Force('charge').strength(-60);
        } catch (e) { /* ignore if force not yet available */ }
            
        // NOTE: Attach control handlers here
        // setup3DControls(); 

    } else {
        // If already initialized, just update the data
        Graph3DInstance.graphData(graphData);
    }
    
    d3.select("#graph3d-controls").style('display', 'flex'); 
}
// ----------------------------------------------------
// 7. LEGEND SETUP (Helper Function)
// ----------------------------------------------------
function setupLegend(nodes) {
    const uniqueTypes = [...new Set(nodes.map(d => d.type))];
    const legendContainer = d3.select("#legend-items");
    
    legendContainer.html(''); 
    uniqueTypes.forEach(type => {
        const color = TYPE_COLORS[type] || "#95a5a6";
        legendContainer.append("div")
            .attr("class", "legend-item")
            .html(`<div class="legend-color" style="background-color: ${color};"></div> ${type}`);
    });
}