// Helper functions for 3D visualization

function handleNodeClick3D(node) {
    // Camera animation to focus on clicked node
    const distance = 80;
    const distRatio = 1 + distance/Math.hypot(node.x, node.y, node.z);
    
    // Store current camera position
    const currentPos = graph3d.cameraPosition();
    
    // Animate camera to new position
    graph3d.cameraPosition(
        { 
            x: node.x * distRatio,
            y: node.y * distRatio,
            z: node.z * distRatio
        },
        node, // lookAt
        2000  // transition duration
    );

    // Show node info in tooltip
    const tooltipContent = `
        <div style="background: rgba(0,0,0,0.8); color: white; padding: 10px; border-radius: 4px;">
            <h3 style="margin: 0 0 5px 0;">${node.id}</h3>
            <p style="margin: 5px 0;">Type: ${node.type || 'Unknown'}</p>
            ${node.classification ? `<p style="margin: 5px 0;">Classification: ${node.classification}</p>` : ''}
        </div>
    `;
    
    // Position tooltip near node
    const tooltip = d3.select("#tooltip")
        .html(tooltipContent)
        .style("opacity", 1)
        .style("left", "20px")
        .style("top", "20px");

    // Hide tooltip after 3 seconds
    setTimeout(() => tooltip.style("opacity", 0), 3000);
}

function getConnectedNodes(node, links) {
    // Find all nodes connected to the given node
    const connected = new Set();
    links.forEach(link => {
        if (link.source.id === node.id) {
            connected.add(link.target.id);
        } else if (link.target.id === node.id) {
            connected.add(link.source.id);
        }
    });
    return connected;
}

function highlightConnectedNodes3D(centerNode, connectedNodes) {
    // Highlight the selected node and its connections
    graph3d
        .nodeColor(node => 
            node === centerNode ? '#ff0000' :
            connectedNodes.has(node.id) ? '#00ff00' :
            'rgba(200,200,200,0.2)')
        .linkColor(link => 
            link.source === centerNode || link.target === centerNode ?
            '#ffff00' : 'rgba(200,200,200,0.2)')
        .linkWidth(link => 
            link.source === centerNode || link.target === centerNode ?
            4 : 1)
        .linkDirectionalParticles(link => 
            link.source === centerNode || link.target === centerNode ?
            4 : 0);

    // Reset after 3 seconds
    setTimeout(() => {
        graph3d
            .nodeColor(node => 
                node.type === "MainSite" ? '#e74c3c' : 
                node.type === "Tracker" ? '#c0392b' :
                node.classification?.includes("LEAK") ? '#e67e22' :
                node.type === "CDN" ? '#3498db' : '#95a5a6')
            .linkColor(link => 
                link.classification?.includes("LEAK") ? '#e67e22' : '#2980b9')
            .linkWidth(link => 
                link.classification?.includes("LEAK") ? 3 : 2)
            .linkDirectionalParticles(link => 
                link.classification?.includes("LEAK") ? 4 : 2);
    }, 3000);
}

// Custom force configuration for 3D layout
function setupForces3D(graph3d, nodes, links) {
    // Create a custom 3D force layout
    const forceLayout = d3.forceSimulation(nodes, 3)
        .force('link', d3.forceLink(links)
            .id(d => d.id)
            .distance(link => link.classification?.includes("LEAK") ? 150 : 100)
            .strength(1))
        .force('charge', d3.forceManyBody()
            .strength(node => node.type === "MainSite" ? -1000 : -400))
        .force('center', d3.forceCenter())
        .force('collision', d3.forceCollide()
            .radius(node => node.type === "MainSite" ? 20 : 10)
            .strength(0.9))
        .on('tick', () => {
            // Update node positions in 3D space
            nodes.forEach(node => {
                if (node.type === "MainSite") {
                    // Keep main site more centered
                    node.z = 0;
                } else if (node.type === "Tracker") {
                    // Position trackers above
                    node.z = 50 + Math.random() * 50;
                } else if (node.classification?.includes("LEAK")) {
                    // Position leaks below
                    node.z = -50 - Math.random() * 50;
                }
            });
            graph3d.refresh();
        });

    return forceLayout;
}

// Helper function to update 3D graph appearance
function update3DGraphStyle(graph3d) {
    // Add ambient light
    const ambientLight = new THREE.AmbientLight(0xbbbbbb);
    graph3d.scene().add(ambientLight);

    // Add directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6);
    directionalLight.position.set(1000, 1000, 1000);
    graph3d.scene().add(directionalLight);

    // Configure material properties
    graph3d.nodeThreeObject(node => {
        const geometry = new THREE.SphereGeometry(1, 20, 20);
        const material = new THREE.MeshPhongMaterial({
            color: node.type === "MainSite" ? '#e74c3c' : 
                  node.type === "Tracker" ? '#c0392b' :
                  node.classification?.includes("LEAK") ? '#e67e22' :
                  node.type === "CDN" ? '#3498db' : '#95a5a6',
            transparent: true,
            opacity: 0.9,
            shininess: 100
        });
        const sphere = new THREE.Mesh(geometry, material);
        
        // Scale sphere based on node type
        const scale = node.type === "MainSite" ? 8 :
                     node.type === "Tracker" ? 6 :
                     node.classification?.includes("LEAK") ? 7 : 5;
        sphere.scale.set(scale, scale, scale);
        
        return sphere;
    });
}