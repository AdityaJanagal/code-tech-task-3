// server.js (Node.js)

const WebSocket = require('ws');
const http = require('http');
const fs = require('fs');

// The single source of truth for the document content
let sharedDocumentContent = "Start editing here...";

// 1. Setup HTTP Server (to serve index.html)
const server = http.createServer((req, res) => {
    if (req.url === '/') {
        fs.readFile('index.html', (err, data) => {
            if (err) {
                res.writeHead(500);
                return res.end('Error loading index.html');
            }
            res.writeHead(200, { 'Content-Type': 'text/html' });
            res.end(data);
        });
    }
});

// 2. Setup WebSocket Server
const wss = new WebSocket.Server({ server });

console.log('HTTP Server started on http://localhost:8080');
console.log('WebSocket Server ready on ws://localhost:8080');

// Function to broadcast the current document content to all connected clients
function broadcastDocument() {
    const message = JSON.stringify({
        type: 'document_update',
        content: sharedDocumentContent
    });

    wss.clients.forEach(function each(client) {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

// Handle client connections and messages
wss.on('connection', function connection(ws) {
    console.log('A new client connected.');

    // 1. Immediately send the current document content to the new client
    ws.send(JSON.stringify({
        type: 'document_update',
        content: sharedDocumentContent
    }));

    // 2. Handle incoming messages from a client
    ws.on('message', function incoming(message) {
        try {
            const data = JSON.parse(message.toString());

            if (data.type === 'edit_change') {
                // Update the single source of truth
                sharedDocumentContent = data.content;
                
                // Broadcast the new content to ALL clients
                broadcastDocument();
            }
        } catch (e) {
            console.error("Invalid message received:", e);
        }
    });

    ws.on('close', () => {
        console.log('Client disconnected.');
    });
});

server.listen(8080);
