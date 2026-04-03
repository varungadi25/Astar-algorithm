// Main Application Logic binding UI, Renderer, and A*

document.addEventListener('DOMContentLoaded', () => {
    // Globals
    const renderer = new MapRenderer('city-map');
    let startNode = null;
    let endNode = null;
    
    let isAnimating = false;
    let animSteps = [];
    let currentStepIndex = 0;
    let animTimer = null;
    let speedMs = 500;
    
    let ambulancePos = null;
    let ambulanceTimer = null;
    
    // UI Elements
    const valStart = document.getElementById('val-start');
    const valEnd = document.getElementById('val-end');
    const valF = document.getElementById('val-f');
    const valG = document.getElementById('val-g');
    const valH = document.getElementById('val-h');
    const valExplored = document.getElementById('val-explored');
    const valStep = document.getElementById('val-step');
    const instructions = document.getElementById('instructions-overlay');
    const toast = document.getElementById('toast-message');
    
    const btnStart = document.getElementById('btn-start');
    const btnStep = document.getElementById('btn-step');
    const btnReset = document.getElementById('btn-reset');
    const trafficToggle = document.getElementById('traffic-toggle');
    const speedSlider = document.getElementById('speed-slider');
    const speedLabel = document.getElementById('speed-label');

    // Init Render
    renderer.renderAll();

    // Interaction
    renderer.canvas.addEventListener('click', (e) => {
        if (isAnimating) return;
        
        const rect = renderer.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const clickedId = renderer.getNodeAtPos(x, y);
        
        if (clickedId) {
            if (!startNode) {
                startNode = clickedId;
                valStart.textContent = CITY_GRAPH.getNode(clickedId).name;
                instructions.textContent = "Great! Now click the DESTINATION node.";
            } else if (!endNode && clickedId !== startNode) {
                endNode = clickedId;
                valEnd.textContent = CITY_GRAPH.getNode(clickedId).name;
                instructions.style.opacity = '0';
            } else if (startNode && endNode) {
                // Reset nodes if both are selected
                resetSimulation();
                startNode = clickedId;
                valStart.textContent = CITY_GRAPH.getNode(clickedId).name;
                instructions.style.opacity = '1';
                instructions.textContent = "Great! Now click the DESTINATION node.";
            }
            renderer.renderAll(startNode, endNode);
        }
    });

    // Controls
    trafficToggle.addEventListener('change', (e) => {
        CITY_GRAPH.trafficMode = e.target.checked;
        if (!isAnimating && startNode && endNode) {
            resetSimulation(false); // keep nodes
        }
        renderer.renderAll(startNode, endNode);
    });

    speedSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        if(val === 1) { speedMs = 1000; speedLabel.textContent = 'Slow'; }
        else if(val === 2) { speedMs = 300; speedLabel.textContent = 'Medium'; }
        else if(val === 3) { speedMs = 50; speedLabel.textContent = 'Fast'; }
        
        if (isAnimating && animTimer && !btnStart.disabled) { // Not step mode
            clearInterval(animTimer);
            animTimer = setInterval(playNextStep, speedMs);
        }
    });

    btnReset.addEventListener('click', () => {
        resetSimulation();
    });

    btnStep.addEventListener('click', () => {
        if (!startNode || !endNode) return alert("Please select Start and Destination nodes first.");
        if (animSteps.length === 0) {
            // First hit, generate steps
            animSteps = calculateAStarSteps(startNode, endNode, CITY_GRAPH.trafficMode);
            currentStepIndex = 0;
            isAnimating = true;
        }
        playNextStep();
    });

    btnStart.addEventListener('click', () => {
        if (!startNode || !endNode) return alert("Please select Start and Destination nodes first.");
        
        if (!isAnimating && animSteps.length === 0) {
            animSteps = calculateAStarSteps(startNode, endNode, CITY_GRAPH.trafficMode);
            currentStepIndex = 0;
            isAnimating = true;
        }
        
        // Disable controls
        btnStart.disabled = true;
        btnStep.disabled = true;
        trafficToggle.disabled = true;
        
        clearInterval(animTimer);
        animTimer = setInterval(playNextStep, speedMs);
    });

    function playNextStep() {
        if (currentStepIndex >= animSteps.length) {
            stopAnimation();
            return;
        }

        const step = animSteps[currentStepIndex];
        
        // Update UI Metrics
        valF.textContent = step.stats.f === Infinity ? '0' : step.stats.f;
        valG.textContent = step.stats.g === Infinity ? '0' : step.stats.g;
        valH.textContent = step.stats.h === Infinity ? '0' : step.stats.h;
        valExplored.textContent = step.stats.explored;
        valStep.textContent = currentStepIndex + 1;
        
        let pathToRender = [];
        if (step.type === 'found') {
            pathToRender = step.finalPath;
            stopAnimation();
            showToast("Optimal Route Found!");
            animateAmbulance(step.finalPath);
        } else if (step.type === 'not_found') {
            stopAnimation();
            showToast("No route found!");
        }

        // Render Frame
        // To highlight the exact edge being checked, we'd need more granular steps.
        // For now, we highlight nodes in Open/Closed lists based on A* state.
        
        renderer.renderAll(
            startNode, 
            endNode, 
            step.openSet, 
            step.closedSet, 
            pathToRender
        );

        // Highlight current node being evaluated
        if (step.type !== 'found' && step.currentNode) {
            const node = CITY_GRAPH.getNode(step.currentNode);
            if (node) {
                const {cx, cy} = renderer.toCanvas(node.x, node.y);
                renderer.ctx.beginPath();
                renderer.ctx.arc(cx, cy, 22, 0, Math.PI * 2);
                renderer.ctx.strokeStyle = '#fff';
                renderer.ctx.lineWidth = 2;
                renderer.ctx.setLineDash([5, 5]);
                renderer.ctx.stroke();
                renderer.ctx.setLineDash([]);
            }
        }

        currentStepIndex++;
    }

    function stopAnimation() {
        clearInterval(animTimer);
        isAnimating = false;
        btnStart.disabled = false;
        btnStep.disabled = false;
        trafficToggle.disabled = false;
    }

    function resetSimulation(full = true) {
        stopAnimation();
        cancelAnimationFrame(ambulanceTimer);
        ambulancePos = null;
        animSteps = [];
        currentStepIndex = 0;
        
        if (full) {
            startNode = null;
            endNode = null;
            valStart.textContent = 'Select Node';
            valEnd.textContent = 'Select Node';
            instructions.textContent = "Click two nodes on the map to set START and DESTINATION.";
            instructions.style.opacity = '1';
            CITY_GRAPH.trafficMode = false;
            trafficToggle.checked = false;
        }
        
        valF.textContent = '-';
        valG.textContent = '-';
        valH.textContent = '-';
        valExplored.textContent = '0';
        valStep.textContent = '0';
        toast.classList.add('hidden');
        
        renderer.renderAll(startNode, endNode);
    }

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.remove('hidden');
    }

    // Ambulance smooth animation along path points
    function animateAmbulance(pathIds) {
        if(pathIds.length < 2) return;
        
        let pathPoints = pathIds.map(id => CITY_GRAPH.getNode(id));
        let currPathIdx = 0;
        let t = 0; // interpolation factor 0 to 1
        
        const speed = 0.02; // interpolation speed
        
        function step() {
            if (currPathIdx >= pathPoints.length - 1) {
                // Done
                return;
            }
            
            const p1 = pathPoints[currPathIdx];
            const p2 = pathPoints[currPathIdx + 1];
            
            // LERP coordinates
            const x = p1.x + (p2.x - p1.x) * t;
            const y = p1.y + (p2.y - p1.y) * t;
            
            ambulancePos = {x, y};
            
            renderer.renderAll(startNode, endNode, new Set(), new Set(), pathIds, ambulancePos);
            
            t += speed;
            if (t >= 1) {
                t = 0;
                currPathIdx++;
            }
            
            ambulanceTimer = requestAnimationFrame(step);
        }
        
        step();
    }
});
