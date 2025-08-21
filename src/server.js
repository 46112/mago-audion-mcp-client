const express = require('express');
const path = require('path');
const cors = require('cors');
const MCPClient = require('./services/mcp-client');
const ClaudeService = require('./services/claude-service');
const apiRoutes = require('./routes/api');
require('dotenv').config({ path: path.join(__dirname, '../config/.env') });

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Initialize services and store in app.locals for route access
async function initializeServices() {
    try {
        const mcpClient = new MCPClient();
        await mcpClient.initialize();
        console.log('MCP Client initialized successfully');
        
        // Wait extra time for server to be fully ready
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        // Get list of available tools
        const toolsResponse = await mcpClient.listTools();
        const availableTools = toolsResponse.tools || [];
        console.log('Available MCP tools:', availableTools.map(t => t.name));
        
        // Initialize Claude service
        const claudeService = new ClaudeService();
        console.log('Claude service initialized');
        
        // Store services in app.locals for access in routes
        app.locals.mcpClient = mcpClient;
        app.locals.claudeService = claudeService;
        app.locals.availableTools = availableTools;
        
        console.log('All services ready for requests');
    } catch (error) {
        console.error('Failed to initialize services:', error);
        app.locals.mcpClient = null;
        app.locals.claudeService = null;
        app.locals.availableTools = [];
    }
}

// API Routes
app.use('/api', apiRoutes);

// Route to serve the main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
    const isHealthy = app.locals.mcpClient && app.locals.claudeService;
    res.status(isHealthy ? 200 : 503).json({
        status: isHealthy ? 'healthy' : 'unhealthy',
        services: {
            mcp: !!app.locals.mcpClient,
            claude: !!app.locals.claudeService
        }
    });
});

// Start server
const server = app.listen(port, async () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log('Initializing services...');
    await initializeServices();
});

// Graceful shutdown
async function gracefulShutdown(signal) {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    
    // Close MCP client
    if (app.locals.mcpClient) {
        await app.locals.mcpClient.close();
    }
    
    // Close server
    server.close(() => {
        console.log('HTTP server closed');
        process.exit(0);
    });
    
    // Force exit after 10 seconds
    setTimeout(() => {
        console.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
    }, 10000);
}

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));