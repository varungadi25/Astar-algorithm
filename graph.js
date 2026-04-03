// Graph Data Structure for Smart Ambulance Routing

class Node {
    constructor(id, name, x, y) {
        this.id = id;
        this.name = name;
        this.x = x;
        this.y = y;
        this.edges = [];
    }

    addEdge(edge) {
        this.edges.push(edge);
    }
}

class Edge {
    constructor(toNode, baseCost, isTrafficProne = false) {
        this.toNode = toNode;
        this.baseCost = baseCost;
        this.isTrafficProne = isTrafficProne;
    }

    // Traffic mode applies an arbitrary 3x multiplier to traffic prone areas
    getCost(trafficMode = false) {
        return trafficMode && this.isTrafficProne ? this.baseCost * 3 : this.baseCost;
    }
}

const CITY_GRAPH = {
    nodes: new Map(),
    trafficMode: false,

    addNode(id, name, x, y) {
        this.nodes.set(id, new Node(id, name, x, y));
    },

    // Undirected graph setup
    connect(idA, idB, isTrafficProne = false) {
        const nodeA = this.nodes.get(idA);
        const nodeB = this.nodes.get(idB);
        
        if (!nodeA || !nodeB) return;

        // Calculate euclidean distance as base cost (scaled down)
        const dx = nodeB.x - nodeA.x;
        const dy = nodeB.y - nodeA.y;
        const dist = Math.round(Math.sqrt(dx * dx + dy * dy) / 10);
        
        nodeA.addEdge(new Edge(idB, dist, isTrafficProne));
        nodeB.addEdge(new Edge(idA, dist, isTrafficProne));
    },

    getNode(id) {
        return this.nodes.get(id);
    },

    getHeuristic(idA, idB) {
        const nodeA = this.nodes.get(idA);
        const nodeB = this.nodes.get(idB);
        if(!nodeA || !nodeB) return 0;

        const dx = nodeB.x - nodeA.x;
        const dy = nodeB.y - nodeA.y;
        return Math.round(Math.sqrt(dx * dx + dy * dy) / 10);
    }
};

// Initialize the 15-node city graph
// Coordinates are based on a 1000x800 logical grid
function initGraph() {
    CITY_GRAPH.addNode('HOSPITAL', 'General Hospital', 150, 150);
    CITY_GRAPH.addNode('FIRE', 'Fire Station', 120, 400);
    CITY_GRAPH.addNode('CITY', 'City Center', 450, 450);
    CITY_GRAPH.addNode('PARK', 'North Park', 400, 100);
    CITY_GRAPH.addNode('AIRPORT', 'Airport', 850, 120);
    CITY_GRAPH.addNode('SUBURB', 'Suburbia', 900, 400);
    CITY_GRAPH.addNode('STATION', 'Central Station', 650, 300);
    CITY_GRAPH.addNode('PORT', 'Port', 850, 700);
    CITY_GRAPH.addNode('INDUSTRIAL', 'Industrial Zone', 600, 650);
    CITY_GRAPH.addNode('TECH', 'Tech Park', 150, 650);
    CITY_GRAPH.addNode('UNI', 'University', 350, 300);
    CITY_GRAPH.addNode('OLDTOWN', 'Old Town', 250, 500);
    CITY_GRAPH.addNode('STADIUM', 'Stadium', 700, 100);
    CITY_GRAPH.addNode('MALL', 'Shopping Mall', 550, 500);
    CITY_GRAPH.addNode('EASTSIDE', 'East Side', 750, 550);

    // Connections (Nodes A, Node B, isTrafficProne)
    CITY_GRAPH.connect('HOSPITAL', 'PARK', false);
    CITY_GRAPH.connect('HOSPITAL', 'UNI', true); // Heavy traffic area
    CITY_GRAPH.connect('HOSPITAL', 'FIRE', false);

    CITY_GRAPH.connect('FIRE', 'OLDTOWN', false);
    CITY_GRAPH.connect('FIRE', 'TECH', false);

    CITY_GRAPH.connect('PARK', 'UNI', false);
    CITY_GRAPH.connect('PARK', 'STATION', true); // Traffic
    CITY_GRAPH.connect('PARK', 'STADIUM', false);

    CITY_GRAPH.connect('UNI', 'CITY', true); // City core traffic
    CITY_GRAPH.connect('UNI', 'OLDTOWN', false);

    CITY_GRAPH.connect('OLDTOWN', 'CITY', false);
    CITY_GRAPH.connect('OLDTOWN', 'TECH', false);

    CITY_GRAPH.connect('TECH', 'CITY', false);
    CITY_GRAPH.connect('TECH', 'INDUSTRIAL', true);

    CITY_GRAPH.connect('CITY', 'MALL', true); // Heart of city
    CITY_GRAPH.connect('CITY', 'STATION', true);

    CITY_GRAPH.connect('STATION', 'STADIUM', false);
    CITY_GRAPH.connect('STATION', 'AIRPORT', true);
    CITY_GRAPH.connect('STATION', 'MALL', false);

    CITY_GRAPH.connect('STADIUM', 'AIRPORT', false);

    CITY_GRAPH.connect('AIRPORT', 'SUBURB', false);

    CITY_GRAPH.connect('MALL', 'INDUSTRIAL', false);
    CITY_GRAPH.connect('MALL', 'EASTSIDE', true); // Connector

    CITY_GRAPH.connect('SUBURB', 'EASTSIDE', false);
    
    CITY_GRAPH.connect('EASTSIDE', 'PORT', false);
    CITY_GRAPH.connect('EASTSIDE', 'INDUSTRIAL', false);

    CITY_GRAPH.connect('INDUSTRIAL', 'PORT', true); // Trucks / traffic
}

initGraph();
