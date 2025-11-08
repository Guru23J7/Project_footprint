const width = 1000;
const height = 600;

// Select the SVG element and set its dimensions
const svg = d3.select("#chart")
    .attr("width", width)
    .attr("height", height);

const tooltip = d3.select("#tooltip");

// ----------------------------------------------------
// 1. Load the data created by graph_generator.py
// ----------------------------------------------------
d3.json("visualization_graph.json").then(graph => {
    
    // Set the main site name in the header
    const mainSiteNode = graph.nodes.find(d => d.type === "Main Site");
    if (mainSiteNode) {
        d3.select("#main-site-name").text(mainSiteNode.id);
    }
    
    // ----------------------------------------------------
    // 2. Initialize the D3 Force Simulation
    // ----------------------------------------------------
    const simulation = d3.forceSimulation(graph.nodes)
        .force("link", d3.forceLink(graph.links).id(d => d.id).distance(100))
        .force("charge", d3.forceManyBody().strength(-300)) // Nodes repel each other
        .force("center", d3.forceCenter(width / 2, height / 2)) // Center the graph
        .on("tick", ticked); // Call ticked function on every simulation step

    // ----------------------------------------------------
    // 3. Draw the Links (Edges)
    // ----------------------------------------------------
    const link = svg.append("g")
        .attr("class", "links")
        .selectAll("line")
        .data(graph.links)
        .enter().append("line")
        .attr("stroke-width", 2)
        .attr("stroke", d => {
            // Highlight leak connections with a thick red line
            return d.relationship.includes("LEAK") ? "red" : "#999";
        }); 

    // ----------------------------------------------------
    // 4. Draw the Nodes (Domains)
    // ----------------------------------------------------
    const node = svg.append("g")
        .attr("class", "nodes")
        .selectAll("circle")
        .data(graph.nodes)
        .enter().append("circle")
        .attr("r", d => d.size) // Use size defined in Python (e.g., larger for leaks)
        .attr("fill", d => d.color) // Use color defined in Python (e.g., red for leaks)
        .call(drag(simulation)) // Enable drag-and-drop interaction
        .on("mouseover", handleMouseOver)
        .on("mouseout", handleMouseOut);

    // ----------------------------------------------------
    // 5. Draw Node Labels (Text)
    // ----------------------------------------------------
    const label = svg.append("g")
        .attr("class", "labels")
        .selectAll("text")
        .data(graph.nodes)
        .enter().append("text")
        .attr("dy", 4) 
        // Display the classification, cutting off long text (like the leak warning)
        .text(d => d.type.length > 20 ? d.type.substring(0, 15) + "..." : d.type); 


    // ----------------------------------------------------
    // 6. Update positions on every 'tick'
    // ----------------------------------------------------
    function ticked() {
        link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);

        node
            .attr("cx", d => d.x)
            .attr("cy", d => d.y);

        label
            .attr("x", d => d.x + 8) // Slight offset for text readability
            .attr("y", d => d.y);
    }

    // ----------------------------------------------------
    // 7. Interactive Functions (Tooltips and Drag)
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

}).catch(error => {
    console.error("Error loading or parsing JSON data:", error);
    d3.select("body").append("p").text("Failed to load visualization data. Ensure visualization_graph.json exists and is valid.");
});