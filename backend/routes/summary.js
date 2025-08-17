const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Initialize Gemini AI client
let genAI = null;
let model = null;
if (process.env.GEMINI_API_KEY) {
  genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
}

// In-memory storage for summaries
const summaries = [];
let summaryIdCounter = 1;

// Generate summary using AI
router.post('/generate', authenticateToken, async (req, res) => {
  try {
    const { transcriptContent, customPrompt, transcriptId } = req.body;

    // Enhanced validation
    if (!transcriptContent || !transcriptContent.trim()) {
      return res.status(400).json({ error: 'Transcript content is required' });
    }

    // Validate transcript length (Gemini has token limits)
    const transcriptLength = transcriptContent.trim().length;
    if (transcriptLength > 30000) {
      return res.status(400).json({ 
        error: 'Transcript is too long. Please limit to 30,000 characters or less.' 
      });
    }

    // Default prompt if none provided
    const defaultPrompt = "Summarize this meeting transcript in a clear, organized format with key points, decisions made, and action items.";
    const prompt = customPrompt && customPrompt.trim() ? customPrompt : defaultPrompt;

    let summary = '';
    let apiUsed = 'mock';

    // Try to use Gemini API if client is initialized
    if (model) {
      try {
        console.log(`Generating summary with Gemini API for transcript of ${transcriptLength} characters`);
        
        // Enhanced prompt structure for better results
        const geminiPrompt = `You are an expert AI assistant specialized in creating professional meeting summaries. Your task is to analyze the provided meeting transcript and create a comprehensive summary.

**INSTRUCTIONS:** ${prompt}

**MEETING TRANSCRIPT:**
${transcriptContent.trim()}

**REQUIREMENTS:**
- Follow the specific instructions provided above
- Use clear, professional language
- Structure the summary with appropriate headings
- Include key decisions, action items, and important discussions
- Keep the summary concise but comprehensive
- Use bullet points or numbered lists where appropriate

Please provide your summary now:`;

        // Add timeout and retry logic
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Gemini API timeout')), 30000)
        );

        const apiPromise = model.generateContent({
          contents: [{ role: 'user', parts: [{ text: geminiPrompt }] }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          },
        });

        const result = await Promise.race([apiPromise, timeoutPromise]);
        const response = await result.response;
        summary = response.text();
        apiUsed = 'gemini';
        
        console.log(`Successfully generated summary using Gemini API (${summary.length} characters)`);
        
        // Validate the response
        if (!summary || summary.trim().length < 50) {
          throw new Error('Generated summary is too short or empty');
        }
        
      } catch (apiError) {
        console.error('Gemini API error:', {
          message: apiError.message,
          stack: apiError.stack,
          transcriptLength,
          promptLength: prompt.length
        });
        
        // Enhanced fallback with error details
        summary = generateMockSummary(transcriptContent, prompt, apiError.message);
        apiUsed = 'mock_fallback';
      }
    } else {
      console.log('No Gemini API key configured, using mock summary');
      // Use mock summary when no API key is provided
      summary = generateMockSummary(transcriptContent, prompt);
      apiUsed = 'mock_no_key';
    }

    // Save summary to in-memory storage
    const summaryRecord = {
      id: summaryIdCounter++,
      userId: req.user.userId,
      transcriptId: transcriptId || null,
      originalPrompt: prompt,
      content: summary,
      transcriptContent: transcriptContent,
      createdAt: new Date(),
      editedContent: null
    };

    summaries.push(summaryRecord);

    res.json({
      message: 'Summary generated successfully',
      summary: {
        id: summaryRecord.id,
        content: summary,
        originalPrompt: prompt,
        createdAt: summaryRecord.createdAt,
        apiUsed: apiUsed,
        transcriptLength: transcriptLength,
        summaryLength: summary.length
      }
    });

  } catch (error) {
    console.error('Summary generation error:', error);
    res.status(500).json({ error: 'Failed to generate summary' });
  }
});

// Enhanced mock summary generator for development/fallback
function generateMockSummary(transcript, prompt, errorMessage = null) {
  const wordCount = transcript.split(' ').length;
  const lines = transcript.split('\n').filter(line => line.trim());
  
  // Extract potential speakers and key phrases
  const speakers = extractSpeakers(transcript);
  const keyPhrases = extractKeyPhrases(transcript);
  const timestamps = extractTimestamps(transcript);
  
  let mockSummary = `# Meeting Summary\n\n`;
  
  if (errorMessage) {
    mockSummary += `*Note: AI service temporarily unavailable (${errorMessage}). Using intelligent fallback summary.*\n\n`;
  }
  
  // Add meeting metadata
  mockSummary += `**Meeting Details:**\n`;
  mockSummary += `- Duration: ${timestamps.length > 0 ? 'Timestamped meeting' : `Approximately ${Math.ceil(wordCount / 150)} minutes`}\n`;
  mockSummary += `- Participants: ${speakers.length > 0 ? speakers.join(', ') : `${Math.ceil(lines.length / 10)} participants`}\n`;
  mockSummary += `- Content: ${wordCount} words, ${lines.length} discussion points\n\n`;
  
  if (prompt.toLowerCase().includes('bullet') || prompt.toLowerCase().includes('executive')) {
    mockSummary += `## Executive Summary:\n`;
    mockSummary += `• **Scope**: Meeting addressed ${keyPhrases.length > 0 ? keyPhrases.slice(0, 3).join(', ') : 'key business topics'}\n`;
    mockSummary += `• **Participation**: ${speakers.length > 0 ? `Active discussion among ${speakers.length} participants` : 'Multi-participant discussion'}\n`;
    mockSummary += `• **Outcomes**: Strategic decisions made and action items identified\n\n`;
    
    mockSummary += `## Key Decisions:\n`;
    mockSummary += `• Primary strategic direction confirmed\n`;
    mockSummary += `• Resource allocation decisions finalized\n`;
    mockSummary += `• Timeline and milestones established\n\n`;
    
    mockSummary += `## Action Items:\n`;
    mockSummary += `• Implementation tasks assigned to team members\n`;
    mockSummary += `• Follow-up meetings scheduled\n`;
    mockSummary += `• Progress review checkpoints established\n`;
  } else if (prompt.toLowerCase().includes('action')) {
    mockSummary += `## Action Items Summary:\n\n`;
    
    const actionCount = Math.min(5, Math.max(2, Math.ceil(lines.length / 15)));
    for (let i = 1; i <= actionCount; i++) {
      const owner = speakers.length > 0 ? speakers[i % speakers.length] : `Team Member ${i}`;
      mockSummary += `${i}. **Action Item ${i}**: ${getActionDescription(i, keyPhrases)}\n`;
      mockSummary += `   - **Owner**: ${owner}\n`;
      mockSummary += `   - **Due Date**: ${getActionDueDate(i)}\n`;
      mockSummary += `   - **Priority**: ${getActionPriority(i)}\n\n`;
    }
    
    mockSummary += `## Next Steps:\n`;
    mockSummary += `- Review progress on assigned action items\n`;
    mockSummary += `- Schedule follow-up meeting\n`;
    mockSummary += `- Distribute meeting summary to stakeholders\n`;
  } else {
    mockSummary += `## Meeting Overview:\n`;
    mockSummary += `This ${timestamps.length > 0 ? 'structured' : 'comprehensive'} meeting transcript captures ${wordCount} words of discussion across ${lines.length} key points. `;
    if (speakers.length > 0) {
      mockSummary += `Participants included ${speakers.join(', ')} with active engagement throughout the session.`;
    }
    mockSummary += `\n\n`;
    
    mockSummary += `## Discussion Topics:\n`;
    if (keyPhrases.length > 0) {
      keyPhrases.slice(0, 5).forEach(phrase => {
        mockSummary += `- ${phrase}\n`;
      });
    } else {
      mockSummary += `- Project status and progress updates\n`;
      mockSummary += `- Resource allocation and team coordination\n`;
      mockSummary += `- Timeline review and milestone planning\n`;
      mockSummary += `- Risk assessment and mitigation strategies\n`;
    }
    mockSummary += `\n`;
    
    mockSummary += `## Key Outcomes:\n`;
    mockSummary += `- **Alignment**: Team consensus achieved on strategic direction\n`;
    mockSummary += `- **Decisions**: Critical business decisions documented and approved\n`;
    mockSummary += `- **Actions**: Specific tasks assigned with clear ownership and deadlines\n`;
    mockSummary += `- **Next Steps**: Follow-up activities and meeting schedule established\n\n`;
  }
  
  if (!errorMessage) {
    mockSummary += `*Note: This is an intelligent mock summary. For AI-powered summaries, configure the Gemini API key.*`;
  }
  
  return mockSummary;
}

// Helper functions for enhanced mock summaries
function extractSpeakers(transcript) {
  const speakerPattern = /^\s*([A-Za-z][A-Za-z\s]{1,20})\s*[:]/gm;
  const matches = [...transcript.matchAll(speakerPattern)];
  const speakers = [...new Set(matches.map(match => match[1].trim()))];
  return speakers.slice(0, 8); // Limit to 8 speakers
}

function extractKeyPhrases(transcript) {
  const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'can', 'must', 'shall'];
  const words = transcript.toLowerCase().match(/\b[a-z]{3,}\b/g) || [];
  const wordFreq = {};
  
  words.forEach(word => {
    if (!commonWords.includes(word)) {
      wordFreq[word] = (wordFreq[word] || 0) + 1;
    }
  });
  
  return Object.entries(wordFreq)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([word]) => word.charAt(0).toUpperCase() + word.slice(1));
}

function extractTimestamps(transcript) {
  const timestampPattern = /\[?\d{1,2}:\d{2}(?::\d{2})?\]?/g;
  return transcript.match(timestampPattern) || [];
}

function getActionDescription(index, keyPhrases) {
  const actions = [
    'Review and finalize project deliverables',
    'Coordinate with stakeholders on requirements',
    'Implement discussed technical solutions',
    'Prepare progress report for next meeting',
    'Follow up on pending decisions and approvals'
  ];
  
  if (keyPhrases.length > 0) {
    return `Address ${keyPhrases[index % keyPhrases.length].toLowerCase()} related tasks`;
  }
  
  return actions[index % actions.length];
}

function getActionDueDate(index) {
  const dates = ['End of week', 'Next Monday', 'Within 3 days', 'Next Friday', 'End of month'];
  return dates[index % dates.length];
}

function getActionPriority(index) {
  const priorities = ['High', 'Medium', 'High', 'Medium', 'Low'];
  return priorities[index % priorities.length];
}

// Update/edit summary
router.put('/:id', authenticateToken, (req, res) => {
  try {
    const summaryId = parseInt(req.params.id);
    const { editedContent } = req.body;

    if (!editedContent || !editedContent.trim()) {
      return res.status(400).json({ error: 'Edited content is required' });
    }

    const summary = summaries.find(s => 
      s.id === summaryId && s.userId === req.user.userId
    );

    if (!summary) {
      return res.status(404).json({ error: 'Summary not found' });
    }

    summary.editedContent = editedContent.trim();
    summary.updatedAt = new Date();

    res.json({
      message: 'Summary updated successfully',
      summary: {
        id: summary.id,
        content: summary.editedContent,
        originalContent: summary.content,
        updatedAt: summary.updatedAt
      }
    });

  } catch (error) {
    console.error('Update summary error:', error);
    res.status(500).json({ error: 'Failed to update summary' });
  }
});

// Get user's summaries
router.get('/list', authenticateToken, (req, res) => {
  try {
    const userSummaries = summaries
      .filter(s => s.userId === req.user.userId)
      .map(s => ({
        id: s.id,
        transcriptId: s.transcriptId,
        originalPrompt: s.originalPrompt,
        createdAt: s.createdAt,
        updatedAt: s.updatedAt,
        preview: (s.editedContent || s.content).substring(0, 200) + '...'
      }))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ summaries: userSummaries });

  } catch (error) {
    console.error('List summaries error:', error);
    res.status(500).json({ error: 'Failed to get summaries' });
  }
});

// Get specific summary
router.get('/:id', authenticateToken, (req, res) => {
  try {
    const summaryId = parseInt(req.params.id);
    const summary = summaries.find(s => 
      s.id === summaryId && s.userId === req.user.userId
    );

    if (!summary) {
      return res.status(404).json({ error: 'Summary not found' });
    }

    res.json({
      summary: {
        id: summary.id,
        content: summary.editedContent || summary.content,
        originalContent: summary.content,
        originalPrompt: summary.originalPrompt,
        transcriptId: summary.transcriptId,
        createdAt: summary.createdAt,
        updatedAt: summary.updatedAt
      }
    });

  } catch (error) {
    console.error('Get summary error:', error);
    res.status(500).json({ error: 'Failed to get summary' });
  }
});

module.exports = router;
