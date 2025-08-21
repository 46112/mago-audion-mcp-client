const express = require('express');
const router = express.Router();

// Route to handle text processing requests using Claude AI
router.post('/process', async (req, res) => {
    try {
        const { text } = req.body;
        
        if (!text) {
            return res.status(400).json({ error: 'Text is required' });
        }

        const { mcpClient, claudeService, availableTools } = req.app.locals;

        if (!mcpClient || !claudeService) {
            return res.status(503).json({
                success: false,
                error: 'Services not initialized. Please wait and try again.',
                message: 'Services not initialized'
            });
        }

        console.log('User request:', text);
        
        // Use Claude to analyze the request and select appropriate MCP tool
        const toolSelection = await claudeService.analyzeRequest(text, availableTools);
        console.log('Claude tool selection:', toolSelection);

        if (!toolSelection.tool) {
            // No matching tool found, return helpful message
            res.json({
                success: true,
                response: `죄송합니다. "${text}" 요청을 처리할 수 있는 도구를 찾지 못했습니다.\n\n${toolSelection.explanation || '다른 방식으로 요청해 주세요.'}`
            });
            return;
        }

        // Execute the selected MCP tool
        console.log(`Executing tool: ${toolSelection.tool} with parameters:`, toolSelection.parameters);
        const toolResult = await mcpClient.callTool(toolSelection.tool, toolSelection.parameters);
        
        // Generate user-friendly response using Claude
        const response = await claudeService.generateResponse(text, toolResult);

        res.json({
            success: true,
            response: response,
            toolUsed: toolSelection.tool,
            explanation: toolSelection.explanation
        });

    } catch (error) {
        console.error('Processing error:', error);
        res.status(500).json({
            error: 'Processing failed',
            message: error.message
        });
    }
});

// Legacy route for direct YouTube processing (kept for backward compatibility)
router.post('/process-youtube', async (req, res) => {
    try {
        const { url } = req.body;
        
        if (!url) {
            return res.status(400).json({ error: 'URL is required' });
        }

        const { mcpClient } = req.app.locals;

        if (!mcpClient) {
            return res.status(503).json({
                success: false,
                error: 'MCP server not initialized',
                message: 'MCP server not initialized'
            });
        }

        const result = await mcpClient.processYouTubeTranscript(url);
        
        res.json({
            success: true,
            result: result
        });

    } catch (error) {
        console.error('Processing error:', error);
        res.status(500).json({
            error: 'Processing failed',
            message: error.message
        });
    }
});

module.exports = router;