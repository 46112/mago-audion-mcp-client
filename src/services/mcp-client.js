#!/usr/bin/env node

const { spawn } = require('child_process');
const readline = require('readline');

class MCPClient {
    constructor() {
        this.serverProcess = null;
        this.messageId = 0;
        this.pendingRequests = new Map();
        this.isInitialized = false;
    }

    async initialize() {
        return new Promise((resolve, reject) => {
            // Start the audion MCP server
            this.serverProcess = spawn('uv', [
                '--directory',
                '/Users/choechang-yeol/Projects/mcp-study/audion-mcp-server',
                'run',
                'run_server.py'
            ], {
                stdio: ['pipe', 'pipe', 'pipe']
            });

            // Set up readline interface for JSON-RPC communication
            this.readline = readline.createInterface({
                input: this.serverProcess.stdout,
                output: process.stdout,
                terminal: false
            });

            // Handle incoming messages
            this.readline.on('line', (line) => {
                try {
                    if (line.trim()) { // Only process non-empty lines
                        const message = JSON.parse(line);
                        this.handleMessage(message);
                    }
                } catch (error) {
                    console.error('Failed to parse JSON:', error, 'Line:', line);
                    // Don't throw error, just log it and continue
                }
            });

            // Handle server errors
            this.serverProcess.stderr.on('data', (data) => {
                console.error('MCP Server stderr:', data.toString());
            });

            this.serverProcess.on('error', (error) => {
                console.error('Failed to start MCP server:', error);
                reject(error);
            });

            // Initialize the server
            this.sendInitialize()
                .then(() => {
                    this.isInitialized = true;
                    resolve();
                })
                .catch(reject);
        });
    }

    async sendInitialize() {
        const initMessage = {
            jsonrpc: '2.0',
            id: this.getNextId(),
            method: 'initialize',
            params: {
                protocolVersion: '2024-11-05',
                capabilities: {
                    tools: {}
                },
                clientInfo: {
                    name: 'audion-web-client',
                    version: '1.0.0'
                }
            }
        };

        const result = await this.sendMessage(initMessage);
        
        // Send initialized notification
        const initializedMessage = {
            jsonrpc: '2.0',
            method: 'notifications/initialized'
        };
        
        const messageStr = JSON.stringify(initializedMessage) + '\n';
        this.serverProcess.stdin.write(messageStr);
        
        return result;
    }

    async sendMessage(message) {
        return new Promise((resolve, reject) => {
            if (message.id) {
                this.pendingRequests.set(message.id, { resolve, reject });
            }

            const messageStr = JSON.stringify(message) + '\n';
            console.log('Sending message:', JSON.stringify(message, null, 2));
            this.serverProcess.stdin.write(messageStr);

            // Set timeout for responses - increased to 5 minutes for long processing
            setTimeout(() => {
                if (message.id && this.pendingRequests.has(message.id)) {
                    this.pendingRequests.delete(message.id);
                    console.log('Request timed out for message ID:', message.id);
                    reject(new Error('Request timeout'));
                }
            }, 300000); // 5 minute timeout
        });
    }

    handleMessage(message) {
        console.log('Received message:', JSON.stringify(message, null, 2));
        
        if (message.id && this.pendingRequests.has(message.id)) {
            const { resolve, reject } = this.pendingRequests.get(message.id);
            this.pendingRequests.delete(message.id);

            if (message.error) {
                console.log('Error in response:', message.error);
                reject(new Error(message.error.message || 'Unknown error'));
            } else {
                console.log('Success response received');
                resolve(message.result);
            }
        } else if (message.method) {
            // Handle notifications or other methods
            console.log('Received notification:', message.method);
        }
    }

    async listTools() {
        const message = {
            jsonrpc: '2.0',
            id: this.getNextId(),
            method: 'tools/list'
        };

        return this.sendMessage(message);
    }

    async callTool(toolName, args) {
        const message = {
            jsonrpc: '2.0',
            id: this.getNextId(),
            method: 'tools/call',
            params: {
                name: toolName,
                arguments: args
            }
        };

        return this.sendMessage(message);
    }

    async processYouTubeTranscript(url) {
        try {
            // Wait for initialization if not ready
            if (!this.isInitialized) {
                console.log('Waiting for MCP client to initialize...');
                await new Promise(resolve => {
                    const checkReady = setInterval(() => {
                        if (this.isInitialized) {
                            clearInterval(checkReady);
                            resolve();
                        }
                    }, 100);
                });
            }

            // Add a longer delay to ensure server is ready
            await new Promise(resolve => setTimeout(resolve, 3000));

            // First, list available tools to ensure server is responding
            console.log('Listing available tools...');
            const tools = await this.listTools();
            console.log('Available tools:', tools);

            console.log('Calling audion_vu tool with URL:', url);
            const result = await this.callTool('audion_vu', {
                input_source: url,
                language: 'ko',
                format: 'json'
            });

            console.log('Tool call result:', result);
            return result;
        } catch (error) {
            console.error('Error in processYouTubeTranscript:', error);
            throw new Error(`Failed to process YouTube transcript: ${error.message}`);
        }
    }

    getNextId() {
        return ++this.messageId;
    }

    async close() {
        if (this.serverProcess) {
            this.serverProcess.kill();
            this.serverProcess = null;
        }
        if (this.readline) {
            this.readline.close();
        }
    }
}

module.exports = MCPClient;