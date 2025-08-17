import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { summaryService, emailService } from '../../services/apiService';

const EmailShare = ({ user }) => {
  const [summary, setSummary] = useState(null);
  const [recipients, setRecipients] = useState(['']);
  const [subject, setSubject] = useState('');
  const [emailContent, setEmailContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [sentEmails, setSentEmails] = useState([]);
  
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    const summaryId = searchParams.get('summary');
    if (summaryId) {
      loadSummary(summaryId);
    }
    loadSentEmails();
  }, [searchParams]);

  const loadSummary = async (summaryId) => {
    try {
      setLoading(true);
      const response = await summaryService.getSummary(summaryId);
      const summaryData = response.summary;
      
      setSummary(summaryData);
      setEmailContent(summaryData.content);
      setSubject(`Meeting Summary - ${new Date(summaryData.createdAt).toLocaleDateString()}`);
    } catch (error) {
      setError('Failed to load summary: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSentEmails = async () => {
    try {
      const response = await emailService.getSentEmails();
      setSentEmails(response.emails || []);
    } catch (error) {
      console.error('Failed to load sent emails:', error);
    }
  };

  const addRecipient = () => {
    setRecipients([...recipients, '']);
  };

  const removeRecipient = (index) => {
    if (recipients.length > 1) {
      const newRecipients = recipients.filter((_, i) => i !== index);
      setRecipients(newRecipients);
    }
  };

  const updateRecipient = (index, value) => {
    const newRecipients = [...recipients];
    newRecipients[index] = value;
    setRecipients(newRecipients);
  };

  const validateEmails = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const validRecipients = recipients.filter(email => email.trim() && emailRegex.test(email.trim()));
    
    if (validRecipients.length === 0) {
      setError('Please enter at least one valid email address');
      return false;
    }

    const invalidEmails = recipients.filter(email => email.trim() && !emailRegex.test(email.trim()));
    if (invalidEmails.length > 0) {
      setError(`Invalid email addresses: ${invalidEmails.join(', ')}`);
      return false;
    }

    return true;
  };

  const sendEmail = async () => {
    if (!summary) {
      setError('No summary available to send');
      return;
    }

    if (!validateEmails()) {
      return;
    }

    if (!subject.trim()) {
      setError('Please enter an email subject');
      return;
    }

    if (!emailContent.trim()) {
      setError('Email content cannot be empty');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const validRecipients = recipients.filter(email => email.trim()).map(email => email.trim());
      
      const response = await emailService.sendEmail(
        validRecipients,
        subject.trim(),
        emailContent.trim(),
        summary.id
      );

      setSuccess(response.message);
      
      // Reload sent emails to show the new one
      await loadSentEmails();
      
      // Navigate back to dashboard after success
      setTimeout(() => {
        navigate('/dashboard');
      }, 2000);

    } catch (error) {
      setError('Failed to send email: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const testEmailConfig = async () => {
    const testEmail = user.email;
    
    setLoading(true);
    setError('');

    try {
      const response = await emailService.testEmail(testEmail);
      setSuccess(response.message);
    } catch (error) {
      setError('Email test failed: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  if (loading && !summary) {
    return (
      <div className="container">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading summary...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Share Summary via Email</h1>
        <p className="page-subtitle">Send your meeting summary to participants and stakeholders</p>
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

      {/* Email Composition */}
      <div className="card mb-20">
        <div className="card-header">
          <div className="flex flex-between">
            <h3>📧 Compose Email</h3>
            {summary && (
              <small style={{ color: '#666' }}>
                Summary from: {new Date(summary.createdAt).toLocaleDateString()}
              </small>
            )}
          </div>
        </div>
        <div className="card-body">
          {!summary ? (
            <div className="text-center p-20">
              <p style={{ marginBottom: '20px' }}>No summary selected.</p>
              <button
                className="btn btn-primary"
                onClick={() => navigate('/summary')}
              >
                Generate Summary
              </button>
            </div>
          ) : (
            <div>
              {/* Recipients */}
              <div className="form-group">
                <label className="form-label">
                  Recipients *
                </label>
                {recipients.map((recipient, index) => (
                  <div key={index} className="flex flex-gap-10 mb-10">
                    <input
                      type="email"
                      className="form-input"
                      value={recipient}
                      onChange={(e) => updateRecipient(index, e.target.value)}
                      placeholder="Enter email address"
                      disabled={loading}
                    />
                    {recipients.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-danger"
                        onClick={() => removeRecipient(index)}
                        disabled={loading}
                        style={{ minWidth: 'auto', padding: '12px' }}
                      >
                        ✕
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={addRecipient}
                  disabled={loading}
                  style={{ marginTop: '10px' }}
                >
                  + Add Another Recipient
                </button>
              </div>

              {/* Subject */}
              <div className="form-group">
                <label htmlFor="subject" className="form-label">
                  Subject *
                </label>
                <input
                  type="text"
                  id="subject"
                  className="form-input"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Enter email subject"
                  disabled={loading}
                />
              </div>

              {/* Email Content */}
              <div className="form-group">
                <label htmlFor="emailContent" className="form-label">
                  Email Content *
                </label>
                <textarea
                  id="emailContent"
                  className="form-textarea large"
                  value={emailContent}
                  onChange={(e) => setEmailContent(e.target.value)}
                  placeholder="The summary content will appear here..."
                  style={{ minHeight: '300px' }}
                  disabled={loading}
                />
              </div>

              {/* Actions */}
              <div className="flex flex-gap-10">
                <button
                  className="btn btn-success"
                  onClick={sendEmail}
                  disabled={loading}
                >
                  {loading ? 'Sending...' : '📤 Send Email'}
                </button>
                <button
                  className="btn btn-outline"
                  onClick={testEmailConfig}
                  disabled={loading}
                >
                  🧪 Test Email Config
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => navigate('/dashboard')}
                  disabled={loading}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Email Configuration Info */}
      <div className="card mb-20">
        <div className="card-header">
          <h3>⚙️ Email Configuration</h3>
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            <strong>Note:</strong> To send actual emails, configure the following environment variables in your backend:
            <ul style={{ marginTop: '10px', paddingLeft: '20px' }}>
              <li><code>EMAIL_HOST</code> - SMTP server (e.g., smtp.gmail.com)</li>
              <li><code>EMAIL_PORT</code> - SMTP port (e.g., 587)</li>
              <li><code>EMAIL_USER</code> - Your email address</li>
              <li><code>EMAIL_PASS</code> - Your email password or app password</li>
            </ul>
            <p style={{ marginTop: '10px', marginBottom: 0 }}>
              Without proper configuration, emails will be logged but not actually sent.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Sent Emails */}
      {sentEmails.length > 0 && (
        <div className="card">
          <div className="card-header">
            <h3>📬 Recently Sent Emails</h3>
          </div>
          <div className="card-body">
            {sentEmails.slice(0, 5).map((email) => (
              <div key={email.id} style={{ 
                padding: '15px', 
                borderBottom: '1px solid #eee',
                ':last-child': { borderBottom: 'none' }
              }}>
                <div className="flex flex-between mb-10">
                  <h4 style={{ margin: 0, fontSize: '16px' }}>
                    {email.subject}
                  </h4>
                  <div className="flex flex-gap-10">
                    <span className={`badge ${email.status === 'sent' ? 'badge-success' : 
                      email.status === 'failed' ? 'badge-danger' : 'badge-warning'}`}>
                      {email.status}
                    </span>
                    <small style={{ color: '#999' }}>
                      {new Date(email.sentAt).toLocaleDateString()}
                    </small>
                  </div>
                </div>
                <p style={{ margin: '0 0 10px 0', color: '#666', fontSize: '14px' }}>
                  <strong>To:</strong> {email.recipients.join(', ')}
                </p>
                <p style={{ margin: 0, color: '#666', fontSize: '14px' }}>
                  {email.preview}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Email Tips */}
      <div className="card">
        <div className="card-header">
          <h3>💡 Email Tips</h3>
        </div>
        <div className="card-body">
          <ul style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
            <li><strong>Clear subject:</strong> Use descriptive subjects like "Weekly Team Meeting Summary - March 15"</li>
            <li><strong>Multiple recipients:</strong> Add all relevant stakeholders and participants</li>
            <li><strong>Edit content:</strong> Review and customize the summary before sending</li>
            <li><strong>Test first:</strong> Use the test email feature to verify your configuration</li>
            <li><strong>Follow up:</strong> Include next meeting dates or action item deadlines</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default EmailShare;
