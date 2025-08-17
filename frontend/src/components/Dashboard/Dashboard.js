import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { transcriptService, summaryService, emailService } from '../../services/apiService';

const Dashboard = ({ user }) => {
  const [stats, setStats] = useState({
    transcripts: 0,
    summaries: 0,
    emails: 0
  });
  const [recentTranscripts, setRecentTranscripts] = useState([]);
  const [recentSummaries, setRecentSummaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Load transcripts
      const transcriptsData = await transcriptService.getTranscripts();
      const transcripts = transcriptsData.transcripts || [];
      
      // Load summaries
      const summariesData = await summaryService.getSummaries();
      const summaries = summariesData.summaries || [];
      
      // Load sent emails
      const emailsData = await emailService.getSentEmails();
      const emails = emailsData.emails || [];

      setStats({
        transcripts: transcripts.length,
        summaries: summaries.length,
        emails: emails.length
      });

      setRecentTranscripts(transcripts.slice(0, 3));
      setRecentSummaries(summaries.slice(0, 3));

    } catch (error) {
      console.error('Dashboard load error:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Welcome back, {user.name}! Here's your meeting notes overview.</p>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-3 mb-30">
        <div className="card">
          <div className="card-body text-center">
            <h3 style={{ color: '#007bff', fontSize: '2.5rem', margin: '0 0 10px 0' }}>
              {stats.transcripts}
            </h3>
            <p style={{ margin: 0, color: '#666' }}>Transcripts Uploaded</p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <h3 style={{ color: '#28a745', fontSize: '2.5rem', margin: '0 0 10px 0' }}>
              {stats.summaries}
            </h3>
            <p style={{ margin: 0, color: '#666' }}>Summaries Generated</p>
          </div>
        </div>
        
        <div className="card">
          <div className="card-body text-center">
            <h3 style={{ color: '#dc3545', fontSize: '2.5rem', margin: '0 0 10px 0' }}>
              {stats.emails}
            </h3>
            <p style={{ margin: 0, color: '#666' }}>Emails Sent</p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card mb-30">
        <div className="card-header">
          <h3>Quick Actions</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-2">
            <Link to="/upload" className="btn btn-primary" style={{ textDecoration: 'none' }}>
              📁 Upload New Transcript
            </Link>
            <Link to="/summary" className="btn btn-success" style={{ textDecoration: 'none' }}>
              ✨ Generate Summary
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-2">
        {/* Recent Transcripts */}
        <div className="card">
          <div className="card-header">
            <h3>Recent Transcripts</h3>
          </div>
          <div className="card-body">
            {recentTranscripts.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: '20px' }}>
                No transcripts yet. <Link to="/upload">Upload your first transcript</Link>
              </p>
            ) : (
              <div>
                {recentTranscripts.map((transcript) => (
                  <div key={transcript.id} style={{ 
                    padding: '15px', 
                    borderBottom: '1px solid #eee',
                    ':last-child': { borderBottom: 'none' }
                  }}>
                    <h4 style={{ margin: '0 0 5px 0', fontSize: '16px' }}>
                      {transcript.filename}
                    </h4>
                    <p style={{ 
                      margin: '0 0 10px 0', 
                      color: '#666', 
                      fontSize: '14px',
                      lineHeight: '1.4'
                    }}>
                      {transcript.preview}
                    </p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <small style={{ color: '#999' }}>
                        {new Date(transcript.uploadedAt).toLocaleDateString()}
                      </small>
                      <Link 
                        to={`/summary?transcript=${transcript.id}`}
                        className="btn btn-outline"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Summarize
                      </Link>
                    </div>
                  </div>
                ))}
                {recentTranscripts.length >= 3 && (
                  <div className="text-center mt-15">
                    <Link to="/upload" style={{ fontSize: '14px' }}>
                      View all transcripts →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Recent Summaries */}
        <div className="card">
          <div className="card-header">
            <h3>Recent Summaries</h3>
          </div>
          <div className="card-body">
            {recentSummaries.length === 0 ? (
              <p style={{ color: '#666', textAlign: 'center', padding: '20px' }}>
                No summaries yet. <Link to="/summary">Generate your first summary</Link>
              </p>
            ) : (
              <div>
                {recentSummaries.map((summary) => (
                  <div key={summary.id} style={{ 
                    padding: '15px', 
                    borderBottom: '1px solid #eee'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                      <h4 style={{ margin: 0, fontSize: '16px' }}>
                        Summary #{summary.id}
                      </h4>
                      <small style={{ color: '#999' }}>
                        {new Date(summary.createdAt).toLocaleDateString()}
                      </small>
                    </div>
                    <p style={{ 
                      margin: '0 0 10px 0', 
                      color: '#666', 
                      fontSize: '14px',
                      lineHeight: '1.4'
                    }}>
                      {summary.preview}
                    </p>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <Link 
                        to={`/summary/${summary.id}`}
                        className="btn btn-outline"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Edit
                      </Link>
                      <Link 
                        to={`/email?summary=${summary.id}`}
                        className="btn btn-success"
                        style={{ padding: '4px 8px', fontSize: '12px' }}
                      >
                        Share
                      </Link>
                    </div>
                  </div>
                ))}
                {recentSummaries.length >= 3 && (
                  <div className="text-center mt-15">
                    <Link to="/summary" style={{ fontSize: '14px' }}>
                      View all summaries →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Getting Started Guide */}
      {stats.transcripts === 0 && (
        <div className="card mt-30">
          <div className="card-header">
            <h3>🚀 Getting Started</h3>
          </div>
          <div className="card-body">
            <p style={{ marginBottom: '20px' }}>
              Welcome to Meeting Notes! Here's how to get started:
            </p>
            <ol style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
              <li><strong>Upload a transcript:</strong> Go to the Upload page and either upload a .txt file or paste your meeting transcript directly.</li>
              <li><strong>Generate a summary:</strong> Use our AI to create a structured summary with custom prompts like "Summarize in bullet points" or "Highlight action items".</li>
              <li><strong>Edit and refine:</strong> Review and edit the generated summary to make it perfect.</li>
              <li><strong>Share via email:</strong> Send the final summary to meeting participants or stakeholders.</li>
            </ol>
            <div className="mt-20">
              <Link to="/upload" className="btn btn-primary">
                Upload Your First Transcript
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
