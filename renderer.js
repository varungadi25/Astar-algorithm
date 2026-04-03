// Renderer handles drawing to the HTML5 Canvas

class MapRenderer {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        
        // Logical Size
        this.logicalWidth = 1000;
        this.logicalHeight = 800;
        
        // Colors from CSS matching App Theme
        this.colors = {
            baseEdge: '#334155',
            trafficEdgeOff: '#475569',
            trafficEdgeOn: '#ea580c', // Orange for traffic
            
            nodeUnvisited: '#475569', // grey
            nodeOpen: '#f59e0b', // yellow glow
            nodeClosed: '#ef4444', // red glow
            nodePath: '#10b981', // green path
            
            textLight: '#e2e8f0',
            bgGlow: 'rgba(59, 130, 246, 0.2)'
        };

        // Resize handler
        window.addEventListener('resize', () => this.resizeCanvas());
        this.resizeCanvas();
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth;
        this.canvas.height = container.clientHeight;
        
        // Compute transforms for scaling logical grid to actual canvas
        this.scale = Math.min(
            this.canvas.width / this.logicalWidth, 
            this.canvas.height / this.logicalHeight
        ) * 0.9; // 90% to leave padding

        this.offsetX = (this.canvas.width - this.logicalWidth * this.scale) / 2;
        this.offsetY = (this.canvas.height - this.logicalHeight * this.scale) / 2;
        
        this.renderAll();
    }

    // Convert logical coordinates to canvas coordinates
    toCanvas(x, y) {
        return {
            cx: x * this.scale + this.offsetX,
            cy: y * this.scale + this.offsetY
        };
    }

    toLogical(cx, cy) {
        return {
            x: (cx - this.offsetX) / this.scale,
            y: (cy - this.offsetY) / this.scale
        };
    }

    // Find node clicked by user
    getNodeAtPos(mouseX, mouseY) {
        const {x, y} = this.toLogical(mouseX, mouseY);
        // Hit distance in logical units
        const HIT_RADIUS = 30; 
        
        for (let [id, node] of window.CITY_GRAPH.nodes) {
            const dx = node.x - x;
            const dy = node.y - y;
            if (Math.sqrt(dx*dx + dy*dy) < HIT_RADIUS) {
                return id;
            }
        }
        return null;
    }

    clear() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    // Draw the entire map based on given states
    // openSet and closedSet can be provided during mid-animation
    // finalPath is the final A* path array
    renderAll(startNode = null, endNode = null, openSet = new Set(), closedSet = new Set(), finalPath = [], ambulancePos = null) {
        this.clear();
        
        // 1. Draw Edges
        const drawnEdges = new Set();
        for (let [idA, nodeA] of window.CITY_GRAPH.nodes) {
            for (let edge of nodeA.edges) {
                const idB = edge.toNode;
                const edgeKey = [idA, idB].sort().join('-');
                if (drawnEdges.has(edgeKey)) continue;
                drawnEdges.add(edgeKey);
                
                const nodeB = window.CITY_GRAPH.getNode(idB);
                
                // Is part of final path?
                const isPath = finalPath.length > 0 && this.isEdgeInPath(idA, idB, finalPath);
                
                this.drawEdge(nodeA, nodeB, edge.isTrafficProne, window.CITY_GRAPH.trafficMode, isPath, edge.getCost(window.CITY_GRAPH.trafficMode));
            }
        }

        // 2. Draw Nodes
        for (let [id, node] of window.CITY_GRAPH.nodes) {
            let state = 'unvisited';
            
            if (finalPath.includes(id)) state = 'path';
            else if (closedSet.has(id)) state = 'closed';
            else if (openSet.has(id)) state = 'open';
            
            this.drawNode(node, state, id === startNode, id === endNode);
        }

        // 3. Draw Ambulance
        if (ambulancePos) {
            this.drawAmbulance(ambulancePos.x, ambulancePos.y);
        }
    }

    isEdgeInPath(idA, idB, path) {
        for(let i = 0; i < path.length - 1; i++) {
            if ((path[i] === idA && path[i+1] === idB) || (path[i] === idB && path[i+1] === idA)) {
                return true;
            }
        }
        return false;
    }

    drawEdge(nodeA, nodeB, isTrafficProne, trafficMode, isPath, cost) {
        const posA = this.toCanvas(nodeA.x, nodeA.y);
        const posB = this.toCanvas(nodeB.x, nodeB.y);
        
        this.ctx.beginPath();
        this.ctx.moveTo(posA.cx, posA.cy);
        this.ctx.lineTo(posB.cx, posB.cy);
        
        this.ctx.lineWidth = isPath ? 6 : (isTrafficProne ? 3 : 2);
        
        if (isPath) {
            this.ctx.strokeStyle = this.colors.nodePath;
            this.ctx.shadowBlur = 15;
            this.ctx.shadowColor = this.colors.nodePath;
        } else if (isTrafficProne && trafficMode) {
            this.ctx.strokeStyle = this.colors.trafficEdgeOn;
            this.ctx.shadowBlur = 5;
            this.ctx.shadowColor = this.colors.trafficEdgeOn;
        } else {
            this.ctx.strokeStyle = this.colors.baseEdge;
            this.ctx.shadowBlur = 0;
        }
        
        this.ctx.stroke();
        this.ctx.shadowBlur = 0; // Reset

        // Draw Weight Text (Optional: only if zoomed/scaled well, or always)
        const midX = (posA.cx + posB.cx) / 2;
        const midY = (posA.cy + posB.cy) / 2;
        
        this.ctx.fillStyle = isPath ? this.colors.nodePath : '#94a3b8';
        this.ctx.font = 'bold 12px "JetBrains Mono"';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        
        // Background for text
        this.ctx.fillStyle = '#151a28';
        this.ctx.fillRect(midX - 12, midY - 8, 24, 16);
        
        this.ctx.fillStyle = isPath ? this.colors.nodePath : '#94a3b8';
        this.ctx.fillText(cost, midX, midY);
    }

    drawNode(node, state, isStart, isEnd) {
        const {cx, cy} = this.toCanvas(node.x, node.y);
        
        this.ctx.beginPath();
        this.ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        
        let fillColor, glowColor, glowSize = 10;
        
        switch(state) {
            case 'open':
                fillColor = '#1e293b'; // dark inner
                this.ctx.strokeStyle = this.colors.nodeOpen;
                glowColor = this.colors.nodeOpen;
                break;
            case 'closed':
                fillColor = '#1e293b';
                this.ctx.strokeStyle = this.colors.nodeClosed;
                glowColor = this.colors.nodeClosed;
                break;
            case 'path':
                fillColor = this.colors.nodePath;
                this.ctx.strokeStyle = '#fff';
                glowColor = this.colors.nodePath;
                glowSize = 20;
                break;
            default:
                fillColor = '#1e293b';
                this.ctx.strokeStyle = this.colors.nodeUnvisited;
                glowColor = 'transparent';
                glowSize = 0;
        }

        if (isStart || isEnd) {
            glowColor = '#fff';
            glowSize = 25;
            if (isStart) this.ctx.strokeStyle = '#3b82f6'; // Blue start
            if (isEnd) this.ctx.strokeStyle = '#fff'; // White end inner
            this.ctx.lineWidth = 4;
        } else {
            this.ctx.lineWidth = state === 'path' ? 2 : 3;
        }

        this.ctx.fillStyle = fillColor;
        this.ctx.shadowBlur = glowSize;
        this.ctx.shadowColor = glowColor;
        this.ctx.fill();
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;

        // Draw node name
        this.ctx.fillStyle = this.colors.textLight;
        this.ctx.font = (isStart || isEnd || state === 'path') ? 'bold 14px Inter' : '12px Inter';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(node.name, cx, cy - 22);

        // Draw pin/icon if start or end
        if (isStart) {
            this.ctx.fillStyle = '#3b82f6';
            this.ctx.fillText("📍 START", cx, cy + 26);
        } else if (isEnd) {
            this.ctx.fillStyle = '#ef4444';
            this.ctx.fillText("🏥 DEST", cx, cy + 26);
        }
    }

    drawAmbulance(logicX, logicY) {
        const {cx, cy} = this.toCanvas(logicX, logicY);
        this.ctx.font = '28px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('🚑', cx, cy);
    }
}
