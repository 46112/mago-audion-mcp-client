const Anthropic = require('@anthropic-ai/sdk');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../config/.env') });

class ClaudeService {
    constructor() {
        this.anthropic = new Anthropic({
            apiKey: process.env.ANTHROPIC_API_KEY,
        });
    }

    async analyzeRequest(userRequest, availableTools) {
        try {
            const systemPrompt = `You are an AI assistant that helps determine which MCP (Model Context Protocol) tool to use based on user requests.
            
Available MCP tools:
${JSON.stringify(availableTools, null, 2)}

Your task is to analyze the user's request and determine:
1. Which MCP tool to use (from the available tools list)
2. What parameters to pass to that tool

Important: The user might provide URLs in various formats or ask about processing media content. Look for:
- YouTube URLs (including shorts)
- Requests to transcribe, summarize, or analyze video/audio content
- Any mention of media processing

For the audion_vu tool, use these parameters:
- input_source: the URL or file path
- language: language code (default "ko" for Korean)
- format: output format (default "json")

Respond in JSON format with this structure:
{
    "tool": "tool_name",
    "parameters": {
        // tool-specific parameters
    },
    "explanation": "Brief explanation of why this tool was chosen"
}

If the request doesn't match any available tools, respond with:
{
    "tool": null,
    "parameters": null,
    "explanation": "Explanation of why no tool matches"
}`;

            const response = await this.anthropic.messages.create({
                model: 'claude-3-haiku-20240307',
                max_tokens: 1000,
                temperature: 0,
                system: systemPrompt,
                messages: [
                    {
                        role: 'user',
                        content: userRequest
                    }
                ]
            });

            // Parse the response
            const content = response.content[0].text;
            try {
                return JSON.parse(content);
            } catch (parseError) {
                console.error('Failed to parse Claude response:', content);
                return {
                    tool: null,
                    parameters: null,
                    explanation: 'Failed to parse tool selection'
                };
            }
        } catch (error) {
            console.error('Error calling Claude API:', error);
            throw error;
        }
    }

    async generateResponse(userRequest, toolResult) {
        try {
            const systemPrompt = `You are a helpful AI assistant. Based on the user's request and the tool execution result, provide a clear and helpful response in Korean.
            
Be conversational and friendly. Format the response nicely using emojis when appropriate.

If the tool result contains transcript data, format it nicely with:
- Video title and metadata
- Summary if available
- Key timestamps with text
- Keywords and emotions if available`;

            // Parse tool result if it contains content
            let parsedResult = toolResult;
            if (toolResult && toolResult.content && toolResult.content[0] && toolResult.content[0].text) {
                try {
                    parsedResult = JSON.parse(toolResult.content[0].text);
                } catch (e) {
                    // Keep original if parsing fails
                }
            }

            const response = await this.anthropic.messages.create({
                model: 'claude-3-haiku-20240307',
                max_tokens: 2000,
                temperature: 0.7,
                system: systemPrompt,
                messages: [
                    {
                        role: 'user',
                        content: `User request: ${userRequest}\n\nTool execution result: ${JSON.stringify(parsedResult, null, 2)}\n\nPlease provide a helpful response based on this information. Format it nicely for the user.`
                    }
                ]
            });

            return response.content[0].text;
        } catch (error) {
            console.error('Error generating response:', error);
            throw error;
        }
    }
}

module.exports = ClaudeService;