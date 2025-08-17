import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { transcriptService, summaryService } from '../../services/apiService';

const SummaryGenerator = ({ user }) => {
  const [transcript, setTranscript] = useState(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [summary, setSummary] = useState(null);
  const [editedSummary, setEditedSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [step, setStep] = useState('input'); // 'input', 'generating', 'editing'
  
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  // Predefined prompt templates
  const promptTemplates = [
    {
      name: 'Executive Summary',
      prompt: 'Summarize this meeting transcript in bullet points for executives, focusing on key decisions, outcomes, and strategic implications.'
    },
    {
      name: 'Action Items Only',
      prompt: 'Extract and list only the action items, tasks, and follow-ups from this meeting transcript. Include who is responsible and any deadlines mentioned.'
    },
    {
      name: 'Detailed Summary',
      prompt: 'Create a comprehensive summary of this meeting transcript including main topics discussed, decisions made, action items, and next steps.'
    },
    {
      name: 'Key Points',
      prompt: 'Identify and summarize the key points, important discussions, and main takeaways from this meeting transcript.'
    }
  ];

  useEffect(() => {
    const transcriptId = searchParams.get('transcript');
    if (transcriptId) {
      loadTranscript(transcriptId);
    }
  }, [searchParams]);

  const loadTranscript = async (transcriptId) => {
    try {
      setLoading(true);
      const response = await transcriptService.getTranscript(transcriptId);
      setTranscript(response.transcript);
    } catch (error) {
      setError('Failed to load transcript: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePromptSelect = (template) => {
    setCustomPrompt(template.prompt);
  };

  const generateSummary = async () => {
    if (!transcript) {
      setError('No transcript available');
      return;
    }

    if (!customPrompt.trim()) {
      setError('Please enter a custom prompt or select a template');
      return;
    }

    setLoading(true);
    setError('');
    setStep('generating');

    try {
      const response = await summaryService.generateSummary(
        transcript.content,
        customPrompt.trim(),
        transcript.id
      );
      
      setSummary(response.summary);
      setEditedSummary(response.summary.content);
      setStep('editing');
      setSuccess('Summary generated successfully!');
    } catch (error) {
      setError('Failed to generate summary: ' + error.message);
      setStep('input');
    } finally {
      setLoading(false);
    }
  };

  const saveSummary = async () => {
    if (!summary || !editedSummary.trim()) {
      setError('Please edit the summary before saving');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await summaryService.updateSummary(summary.id, editedSummary.trim());
      setSuccess('Summary saved successfully!');
      
      // Navigate to email sharing
      setTimeout(() => {
        navigate(`/email?summary=${summary.id}`);
      }, 1500);
    } catch (error) {
      setError('Failed to save summary: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setTranscript(null);
    setCustomPrompt('');
    setSummary(null);
    setEditedSummary('');
    setStep('input');
    setError('');
    setSuccess('');
  };

  if (loading && !transcript) {
    return (
      <div className="container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading transcript...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">AI Summary Generator</h1>
        <p className="page-subtitle">Generate intelligent summaries from your meeting transcripts</p>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          {success}
        </div>
      )}

      {/* Step 1: Input & Prompt Selection */}
      {step === 'input' && (
        <div>
          {/* Transcript Selection/Display */}
          <div className="card mb-20">
            <div className="card-header">
              <h3>📄 Transcript</h3>
            </div>
            <div className="card-body">
              {transcript ? (
                <div>
                  <div className="flex flex-between mb-15">
                    <h4>{transcript.filename}</h4>
                    <small style={{ color: '#666' }}>
                      Uploaded: {new Date(transcript.uploadedAt).toLocaleDateString()}
                    </small>
                  </div>
                  <textarea
                    className="form-textarea"
                    value={transcript.content}
                    readOnly
                    style={{ minHeight: '200px', backgroundColor: '#f8f9fa' }}
                  />
                  <div className="mt-15">
                    <button
                      className="btn btn-outline"
                      onClick={() => navigate('/upload')}
                    >
                      Use Different Transcript
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center p-20">
                  <p style={{ marginBottom: '20px' }}>No transcript selected.</p>
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate('/upload')}
                  >
                    Upload Transcript
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Prompt Templates */}
          {transcript && (
            <div className="card mb-20">
              <div className="card-header">
                <h3>✨ Summary Templates</h3>
              </div>
              <div className="card-body">
                <p style={{ marginBottom: '20px', color: '#666' }}>
                  Choose a template or write your own custom prompt:
                </p>
                <div className="grid grid-2 mb-20">
                  {promptTemplates.map((template, index) => (
                    <div
                      key={index}
                      className="card"
                      style={{ cursor: 'pointer', border: '2px solid #ddd' }}
                      onClick={() => handlePromptSelect(template)}
                    >
                      <div className="card-body">
                        <h4 style={{ marginBottom: '10px' }}>{template.name}</h4>
                        <p style={{ fontSize: '14px', color: '#666', margin: 0 }}>
                          {template.prompt}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="form-group">
                  <label htmlFor="customPrompt" className="form-label">
                    Custom Prompt
                  </label>
                  <textarea
                    id="customPrompt"
                    className="form-textarea"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Enter your custom instructions for the AI summary...

Examples:
- Summarize in bullet points for executives
- Focus only on technical decisions and next steps  
- Create a summary with action items and deadlines
- Highlight key risks and mitigation strategies"
                    style={{ minHeight: '120px' }}
                  />
                </div>

                <button
                  className="btn btn-success btn-full-width"
                  onClick={generateSummary}
                  disabled={!customPrompt.trim() || loading}
                >
                  {loading ? 'Generating Summary...' : '🚀 Generate AI Summary'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Step 2: Generating (Loading State) */}
      {step === 'generating' && (
        <div className="card">
          <div className="card-body text-center p-20">
            <div className="loading-spinner mb-20"></div>
            <h3>Generating Your Summary...</h3>
            <p style={{ color: '#666' }}>
              Our AI is analyzing your transcript and creating a summary based on your prompt.
              This may take a few moments.
            </p>
          </div>
        </div>
      )}

      {/* Step 3: Edit Summary */}
      {step === 'editing' && summary && (
        <div>
          <div className="card mb-20">
            <div className="card-header">
              <div className="flex flex-between">
                <h3>📝 Generated Summary</h3>
                <small style={{ color: '#666' }}>
                  Generated: {new Date(summary.createdAt).toLocaleString()}
                </small>
              </div>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">
                  Original Prompt Used:
                </label>
                <div style={{ 
                  padding: '10px', 
                  backgroundColor: '#f8f9fa', 
                  borderRadius: '4px',
                  fontSize: '14px',
                  color: '#666',
                  marginBottom: '20px'
                }}>
                  {summary.originalPrompt}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="editedSummary" className="form-label">
                  Edit Summary (you can modify the content before sharing):
                </label>
                <textarea
                  id="editedSummary"
                  className="form-textarea large"
                  value={editedSummary}
                  onChange={(e) => setEditedSummary(e.target.value)}
                  style={{ minHeight: '400px' }}
                />
              </div>

              <div className="flex flex-gap-10">
                <button
                  className="btn btn-success"
                  onClick={saveSummary}
                  disabled={loading || !editedSummary.trim()}
                >
                  {loading ? 'Saving...' : '💾 Save & Continue to Email'}
                </button>
                <button
                  className="btn btn-outline"
                  onClick={() => navigate(`/email?summary=${summary.id}`)}
                  disabled={loading}
                >
                  📧 Share Without Saving Changes
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={resetForm}
                  disabled={loading}
                >
                  🔄 Start Over
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help Section */}
      <div className="card">
        <div className="card-header">
          <h3>💡 Summary Tips</h3>
        </div>
        <div className="card-body">
          <ul style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
            <li><strong>Be specific:</strong> The more detailed your prompt, the better the summary will be</li>
            <li><strong>Define your audience:</strong> Mention if it's for executives, team members, or stakeholders</li>
            <li><strong>Specify format:</strong> Request bullet points, paragraphs, or structured sections</li>
            <li><strong>Focus areas:</strong> Highlight what's most important (decisions, action items, risks, etc.)</li>
            <li><strong>Review and edit:</strong> Always review the generated summary and make necessary adjustments</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SummaryGenerator;
