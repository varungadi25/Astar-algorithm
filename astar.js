// A* Pathfinding Logic specifically designed for step-by-step animation

function calculateAStarSteps(startId, endId, trafficMode) {
    const steps = [];
    let openSet = [startId];
    let closedSet = new Set();
    let cameFrom = new Map();
    let gScore = new Map();
    let fScore = new Map();
    
    // Initialize scores to infinity
    for (let id of window.CITY_GRAPH.nodes.keys()) {
        gScore.set(id, Infinity);
        fScore.set(id, Infinity);
    }
    
    gScore.set(startId, 0);
    fScore.set(startId, window.CITY_GRAPH.getHeuristic(startId, endId));
    let exploredCount = 0;
    
    while(openSet.length > 0) {
        // Find node in openSet with lowest fScore
        openSet.sort((a, b) => fScore.get(a) - fScore.get(b));
        const current = openSet.shift();
        
        exploredCount++;
        
        // Push step for evaluating current node
        steps.push({
            type: 'evaluating',
            currentNode: current,
            openSet: new Set(openSet),
            closedSet: new Set(closedSet),
            stats: {
                f: fScore.get(current),
                g: gScore.get(current),
                h: window.CITY_GRAPH.getHeuristic(current, endId),
                explored: exploredCount
            }
        });
        
        if (current === endId) {
            // Reconstruct path
            let path = [current];
            let curr = current;
            while(cameFrom.has(curr)) {
                curr = cameFrom.get(curr);
                path.unshift(curr);
            }
            steps.push({
                type: 'found',
                currentNode: current,
                openSet: new Set([]),
                closedSet: new Set(closedSet).add(current), // End node closed
                stats: {
                    f: fScore.get(current),
                    g: gScore.get(current),
                    h: 0,
                    explored: exploredCount
                },
                finalPath: path
            });
            return steps;
        }
        
        closedSet.add(current);
        
        const nodeObj = window.CITY_GRAPH.getNode(current);
        
        for (let edge of nodeObj.edges) {
            const neighbor = edge.toNode;
            
            if (closedSet.has(neighbor)) continue;
            
            const tentativeG = gScore.get(current) + edge.getCost(trafficMode);
            
            if (!openSet.includes(neighbor)) {
                openSet.push(neighbor);
            } else if (tentativeG >= gScore.get(neighbor)) {
                continue; // Not a better path
            }
            
            // This path is best so far
            cameFrom.set(neighbor, current);
            gScore.set(neighbor, tentativeG);
            fScore.set(neighbor, tentativeG + window.CITY_GRAPH.getHeuristic(neighbor, endId));
            
            // Push step for neighbor discovered/updated
             steps.push({
                type: 'neighbor',
                currentNode: neighbor,
                openSet: new Set(openSet),
                closedSet: new Set(closedSet),
                stats: {
                    f: fScore.get(neighbor),
                    g: gScore.get(neighbor),
                    h: window.CITY_GRAPH.getHeuristic(neighbor, endId),
                    explored: exploredCount
                }
            });
        }
    }
    
    // No path found
    steps.push({
        type: 'not_found',
        currentNode: null,
        openSet: new Set([]),
        closedSet: new Set(closedSet),
        stats: { f: '-', g: '-', h: '-', explored: exploredCount }
    });
    
    return steps;
}
