// Simple and clear visualization configuration
const CONFIG = {
    colors: {
        mainSite: '#4285f4',      // Google Blue - for the main website
        tracker: '#ea4335',        // Red - for trackers
        dataLeak: '#fbbc05',       // Yellow - for data leaks
        thirdParty: '#34a853',     // Green - for safe third-party connections
        connection: '#999999'      // Grey - for connections
    },
    node: {
        mainSize: 30,             // Larger size for main site
        trackerSize: 15,          // Medium size for trackers
        normalSize: 10,           // Normal size for other sites
        spacing: 200              // Space between nodes
    },
    animation: {
        duration: 1000,           // Transition duration
        delay: 100               // Delay between animations
    }
};

// Initialize the visualization
function initVisualization(containerId) {
    // Get container and set dimensions
    const container = document.getElementById(containerId);
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // Create SVG
    const svg = d3.select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height)
        .attr('class', 'visualization');

    // Add zoom behavior
    const zoom = d3.zoom()
        .scaleExtent([0.5, 2])
        .on('zoom', (event) => {
            g.attr('transform', event.transform);
        });

    svg.call(zoom);

    // Main group for graph
    const g = svg.append('g');

    // Force simulation with natural layout
    const simulation = d3.forceSimulation()
        .force('link', d3.forceLink().id(d => d.id)
            .distance(80)  // Shorter distance for tighter layout
            .strength(0.2)) // Weaker links for more natural arrangement
        .force('charge', d3.forceManyBody()
            .strength(-100)  // Reduced repulsion
            .distanceMax(300))  // Limit the repulsion range
        .force('collision', d3.forceCollide()
            .radius(20)  // Smaller collision radius
            .strength(0.5))  // Softer collisions
        .force('x', d3.forceX(width / 2).strength(0.05))  // Very weak centering
        .force('y', d3.forceY(height / 2).strength(0.05));

    // Function to update the visualization
    function update(data) {
        // Clear existing elements
        g.selectAll('*').remove();

        // Create arrow marker for data flow
        svg.append('defs').append('marker')
            .attr('id', 'arrow')
            .attr('viewBox', '0 -5 10 10')
            .attr('refX', 20)
            .attr('refY', 0)
            .attr('markerWidth', 6)
            .attr('markerHeight', 6)
            .attr('orient', 'auto')
            .append('path')
            .attr('d', 'M0,-5L10,0L0,5')
            .attr('fill', CONFIG.colors.connection);

        // Create links
        const links = g.append('g')
            .selectAll('line')
            .data(data.links)
            .enter()
            .append('line')
            .attr('stroke', d => d.type === 'data-leak' ? CONFIG.colors.dataLeak : CONFIG.colors.connection)
            .attr('stroke-width', d => d.type === 'data-leak' ? 3 : 1)
            .attr('marker-end', 'url(#arrow)')
            .attr('stroke-dasharray', d => d.type === 'data-leak' ? '5,5' : null);

        // Create nodes
        const nodes = g.append('g')
            .selectAll('g')
            .data(data.nodes)
            .enter()
            .append('g')
            .call(d3.drag()
                .on('start', dragstarted)
                .on('drag', dragged)
                .on('end', dragended));

        // Add circles for nodes
        nodes.append('circle')
            .attr('r', d => getNodeSize(d))
            .attr('fill', d => getNodeColor(d))
            .attr('stroke', '#fff')
            .attr('stroke-width', 2);

        // Add labels
        nodes.append('text')
            .text(d => d.id)
            .attr('dy', d => getNodeSize(d) + 15)
            .attr('text-anchor', 'middle')
            .style('font-size', '12px')
            .style('font-weight', d => d.type === 'main' ? 'bold' : 'normal');

        // Add warning symbols for data leaks
        nodes.filter(d => d.type === 'data-leak')
            .append('text')
            .text('⚠️')
            .attr('dy', -15)
            .attr('text-anchor', 'middle')
            .style('font-size', '15px');

        // Update simulation
        simulation
            .nodes(data.nodes)
            .on('tick', () => {
                links
                    .attr('x1', d => d.source.x)
                    .attr('y1', d => d.source.y)
                    .attr('x2', d => d.target.x)
                    .attr('y2', d => d.target.y);

                nodes
                    .attr('transform', d => `translate(${d.x},${d.y})`);
            });

        simulation.force('link')
            .links(data.links);

        // Drag functions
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
            // Allow nodes to keep their position after dragging
            event.subject.fx = event.x;
            event.subject.fy = event.y;
            // Restart simulation with low alpha to settle naturally
            simulation.alpha(0.1).restart();
        }
    }

    // Helper functions
    function getNodeSize(node) {
        switch(node.type) {
            case 'main': return CONFIG.node.mainSize;
            case 'tracker': return CONFIG.node.trackerSize;
            case 'data-leak': return CONFIG.node.trackerSize;
            default: return CONFIG.node.normalSize;
        }
    }

    function getNodeColor(node) {
        switch(node.type) {
            case 'main': return CONFIG.colors.mainSite;
            case 'tracker': return CONFIG.colors.tracker;
            case 'data-leak': return CONFIG.colors.dataLeak;
            default: return CONFIG.colors.thirdParty;
        }
    }

    return {
        update: update,
        simulation: simulation
    };
}

// Create and export the visualization instance
const visualization = initVisualization('chart-container');

    // Example data structure with initial positions
    const sampleData = {
        nodes: [
            { id: "accounts.google.com", type: "main", x: width * 0.5 + (Math.random() - 0.5) * 100, y: height * 0.5 + (Math.random() - 0.5) * 100 },
            { id: "analytics.google.com", type: "tracker", x: width * 0.3 + (Math.random() - 0.5) * 100, y: height * 0.3 + (Math.random() - 0.5) * 100 },
            { id: "doubleclick.net", type: "tracker", x: width * 0.7 + (Math.random() - 0.5) * 100, y: height * 0.3 + (Math.random() - 0.5) * 100 },
            { id: "third-party-api.com", type: "third-party", x: width * 0.4 + (Math.random() - 0.5) * 100, y: height * 0.7 + (Math.random() - 0.5) * 100 },
            { id: "data-collector.com", type: "data-leak", x: width * 0.6 + (Math.random() - 0.5) * 100, y: height * 0.7 + (Math.random() - 0.5) * 100 }
        ],
        links: [
            { source: "accounts.google.com", target: "analytics.google.com", type: "normal" },
            { source: "accounts.google.com", target: "doubleclick.net", type: "normal" },
            { source: "analytics.google.com", target: "third-party-api.com", type: "normal" },
            { source: "doubleclick.net", target: "data-collector.com", type: "data-leak" }
        ]
    };// Initialize with sample data
visualization.update(sampleData);