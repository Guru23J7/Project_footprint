// Helper function to create rich tooltip content
function createTooltipContent(d) {
    let content = `<strong>${d.id}</strong><br/>`;
    content += `Type: ${d.type}<br/>`;
    if (d.classification) {
        content += `Classification: ${d.classification}<br/>`;
    }
    if (d.connections) {
        content += `Connections: ${d.connections}<br/>`;
    }
    return content;
}

// Update visibility based on filter
function updateVisibility() {
    const filterValue = filterSelect.value;
    const searchTerm = searchInput.value.toLowerCase();

    nodeGroup.style("display", d => {
        const matchesFilter = filterValue === 'all' ||
            (filterValue === 'trackers' && d.type === 'Tracker') ||
            (filterValue === 'leaks' && d.classification?.includes('LEAK')) ||
            (filterValue === 'cdn' && d.type === 'CDN');

        const matchesSearch = !searchTerm ||
            d.id.toLowerCase().includes(searchTerm) ||
            d.classification?.toLowerCase().includes(searchTerm);

        return matchesFilter && matchesSearch ? 'block' : 'none';
    });

    link.style("display", l => {
        const sourceVisible = d3.select(nodeGroup.nodes()[nodes.indexOf(l.source)]).style("display") !== "none";
        const targetVisible = d3.select(nodeGroup.nodes()[nodes.indexOf(l.target)]).style("display") !== "none";
        return sourceVisible && targetVisible ? 'block' : 'none';
    });
}

// Switch between different layouts
function switchLayout(layout) {
    currentLayout = layout;
    
    if (layout === '3d') {
        // Switch to 3D visualization
        svg.style("display", "none");
        graph3dEl.style("display", "block");
         document.getElementById('graph3d-controls').style.display = 'block';
        
        if (!graph3d) {
            graph3d = ForceGraph3D()(graph3dEl)
                .graphData({nodes, links})
                .backgroundColor('#ffffff')
                // Node styling
                .nodeColor(d => d.type === "MainSite" ? '#e74c3c' : 
                          d.type === "Tracker" ? '#c0392b' :
                          d.classification?.includes("LEAK") ? '#e67e22' :
                          d.type === "CDN" ? '#3498db' : '#95a5a6')
                .nodeLabel(d => `${d.id}\n${d.type || 'Unknown'}\n${d.classification || ''}`)
                .nodeResolution(20) // Higher resolution spheres
                .nodeOpacity(0.9)
                .nodeRelSize(d => d.type === "MainSite" ? 8 : 
                           d.type === "Tracker" ? 6 :
                           d.classification?.includes("LEAK") ? 7 : 5)
                // Link styling
                .linkColor(d => d.classification?.includes("LEAK") ? '#e67e22' : '#2980b9')
                .linkOpacity(0.6)
                .linkWidth(d => d.classification?.includes("LEAK") ? 3 : 2)
                .linkResolution(10) // Smoother tubes
                .linkCurvature(0.25) // Curved links
                .linkDirectionalArrowLength(5) // Arrow indicators
                .linkDirectionalArrowColor(d => d.classification?.includes("LEAK") ? '#e67e22' : '#2980b9')
                // Particles for data flow
                .linkDirectionalParticles(d => d.classification?.includes("LEAK") ? 4 : 2)
                .linkDirectionalParticleSpeed(d => d.classification?.includes("LEAK") ? 0.02 : 0.01)
                .linkDirectionalParticleWidth(d => d.classification?.includes("LEAK") ? 4 : 2)
                .linkDirectionalParticleColor(d => d.classification?.includes("LEAK") ? '#e67e22' : '#3498db')
                // Controls
                .showNavInfo(true)
                .enableNodeDrag(true)
                .enableNavigationControls(true)
                .onNodeClick(handleNodeClick3D)
                .onNodeRightClick(node => {
                    // Focus and highlight connected nodes
                    const distance = 100;
                    const connectedNodes = getConnectedNodes(node, links);
                    highlightConnectedNodes3D(node, connectedNodes);
                })
                .onNodeClick(node => {
                    // Focus on node
                    const distance = 40;
                    const distRatio = 1 + distance/Math.hypot(node.x, node.y, node.z);
                    graph3d.cameraPosition(
                        { x: node.x * distRatio, y: node.y * distRatio, z: node.z * distRatio },
                        node,
                        3000
                    );
                })
                .onNodeHover(node => {
                    graph3dEl.style.cursor = node ? 'pointer' : 'default';
                });

            // Add custom lighting
            const light = new THREE.DirectionalLight(0xffffff, 0.8);
            light.position.set(1, 1, 1);
            graph3d.scene().add(light);
            graph3d.scene().add(new THREE.AmbientLight(0xbbbbbb));

            // Initialize position
            setTimeout(() => {
                graph3d.zoomToFit(1000, 10);
            }, 500);
        }

        // Add event listeners for 3D controls
        document.getElementById('rotate-left').onclick = () => {
            const { x, y, z } = graph3d.cameraPosition();
            graph3d.cameraPosition(
                { x: x * Math.cos(0.2) + z * Math.sin(0.2), y: y, z: z * Math.cos(0.2) - x * Math.sin(0.2) },
                { x: 0, y: 0, z: 0 },
                1000
            );
        };

        document.getElementById('rotate-right').onclick = () => {
            const { x, y, z } = graph3d.cameraPosition();
            graph3d.cameraPosition(
                { x: x * Math.cos(-0.2) + z * Math.sin(-0.2), y: y, z: z * Math.cos(-0.2) - x * Math.sin(-0.2) },
                { x: 0, y: 0, z: 0 },
                1000
            );
        };

        document.getElementById('zoom-in').onclick = () => {
            const { x, y, z } = graph3d.cameraPosition();
            graph3d.cameraPosition(
                { x: x*0.7, y: y*0.7, z: z*0.7 },
                { x: 0, y: 0, z: 0 },
                1000
            );
        };

        document.getElementById('zoom-out').onclick = () => {
            const { x, y, z } = graph3d.cameraPosition();
            graph3d.cameraPosition(
                { x: x*1.3, y: y*1.3, z: z*1.3 },
                { x: 0, y: 0, z: 0 },
                1000
            );
        };

        document.getElementById('center-view').onclick = () => {
            graph3d.zoomToFit(1000, 10);
        };
    } else {
        // Switch to 2D visualization
        svg.style("display", "block");
        graph3dEl.style("display", "none");
        
        simulation.stop();
        
        switch(layout) {
            case 'radial':
                simulation
                    .force("link", d3.forceLink(links).id(d => d.id).distance(100))
                    .force("charge", d3.forceManyBody().strength(-1000))
                    .force("r", d3.forceRadial(d => d.type === "MainSite" ? 0 : 200))
                    .force("center", d3.forceCenter(width / 2, height / 2));
                break;
                
            case 'grid':
                simulation
                    .force("link", null)
                    .force("charge", null)
                    .force("center", null)
                    .force("x", d3.forceX(d => {
                        if (d.type === "MainSite") return width / 2;
                        if (d.type === "Tracker") return width / 4;
                        if (d.type === "CDN") return (3 * width) / 4;
                        return width / 2;
                    }).strength(1))
                    .force("y", d3.forceY(d => {
                        if (d.type === "MainSite") return height / 2;
                        if (d.classification?.includes("LEAK")) return height / 4;
                        return (3 * height) / 4;
                    }).strength(1));
                break;
                
            default: // force
                simulation
                    .force("link", d3.forceLink(links).id(d => d.id).distance(100))
                    .force("charge", d3.forceManyBody().strength(-300))
                    .force("center", d3.forceCenter(width / 2, height / 2));
        }
        
        simulation.alpha(1).restart();
    }
}

// Event listeners for controls
layoutSelect.addEventListener('change', e => switchLayout(e.target.value));
filterSelect.addEventListener('change', updateVisibility);
searchInput.addEventListener('input', updateVisibility);
showLabelsChk.addEventListener('change', e => {
    label.style("display", e.target.checked ? "block" : "none");
});
resetBtn.addEventListener('click', () => {
    // Reset zoom
    svg.transition().duration(750).call(
        zoom.transform,
        d3.zoomIdentity
    );
    
    // Reset filters
    filterSelect.value = 'all';
    searchInput.value = '';
    updateVisibility();
    
    // Reset layout
    switchLayout('force');
});

// Initialize the visualization with the force layout
switchLayout('force');

// Update node positions on simulation tick
function ticked() {
    // Helper function to create curved path between nodes
    function linkArc(d) {
        const dx = d.target.x - d.source.x,
              dy = d.target.y - d.source.y,
              dr = Math.sqrt(dx * dx + dy * dy);
        
        // Calculate control point for curved path
        const xRotation = 0,
              largeArc = 0,
              sweep = 1;
        
        return `M${d.source.x},${d.source.y}A${dr},${dr} ${xRotation},${largeArc},${sweep} ${d.target.x},${d.target.y}`;
    }

    // Update link paths
    link.attr("d", linkArc);

    // Update node positions
    nodeGroup.attr("transform", d => `translate(${d.x},${d.y})`);

    // Update particle positions with animation
    particles.each(function(d) {
        const particle = d3.select(this);
        const path = d3.select(link.nodes()[links.indexOf(d)]);
        const pathLength = path.node().getTotalLength();
        
        // Get current position or start new animation
        let position = particle.attr("pathPosition") || 0;
        position = (parseFloat(position) + CONFIG.link.particleSpeed) % 1;
        
        const point = path.node().getPointAtLength(position * pathLength);
        particle
            .attr("cx", point.x)
            .attr("cy", point.y)
            .attr("pathPosition", position);
    });
}

// Start particle animations
function startParticleAnimation() {
    particles.each(function() {
        const particle = d3.select(this);
        particle.attr("pathPosition", Math.random()); // Random starting positions
    });
}

startParticleAnimation();