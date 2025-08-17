import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { transcriptService } from '../../services/apiService';

const TranscriptUpload = ({ user }) => {
  const [activeTab, setActiveTab] = useState('file'); // 'file' or 'text'
  const [file, setFile] = useState(null);
  const [textContent, setTextContent] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [dragOver, setDragOver] = useState(false);
  
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  const handleFileSelect = (selectedFile) => {
    if (selectedFile && selectedFile.type === 'text/plain') {
      setFile(selectedFile);
      setError('');
      
      // Read file content for preview
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target.result;
        setTextContent(content);
      };
      reader.readAsText(selectedFile);
    } else {
      setError('Please select a valid .txt file');
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    handleFileSelect(selectedFile);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    const droppedFile = e.dataTransfer.files[0];
    handleFileSelect(droppedFile);
  };

  const handleFileUpload = async () => {
    if (!file) {
      setError('Please select a file to upload');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await transcriptService.uploadFile(file);
      setSuccess('Transcript uploaded successfully!');
      
      // Navigate to summary page with the transcript
      setTimeout(() => {
        navigate(`/summary?transcript=${response.transcript.id}`);
      }, 1500);
      
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTextSave = async () => {
    if (!textContent.trim()) {
      setError('Please enter transcript content');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await transcriptService.saveText(
        textContent, 
        title.trim() || 'Pasted Transcript'
      );
      setSuccess('Transcript saved successfully!');
      
      // Navigate to summary page with the transcript
      setTimeout(() => {
        navigate(`/summary?transcript=${response.transcript.id}`);
      }, 1500);
      
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const clearForm = () => {
    setFile(null);
    setTextContent('');
    setTitle('');
    setError('');
    setSuccess('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1 className="page-title">Upload Transcript</h1>
        <p className="page-subtitle">Upload a meeting transcript file or paste text directly</p>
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

      {/* Tab Navigation */}
      <div className="card">
        <div className="card-header">
          <div style={{ display: 'flex', gap: '20px' }}>
            <button
              className={`btn ${activeTab === 'file' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('file')}
              disabled={loading}
            >
              📁 Upload File
            </button>
            <button
              className={`btn ${activeTab === 'text' ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setActiveTab('text')}
              disabled={loading}
            >
              📝 Paste Text
            </button>
          </div>
        </div>

        <div className="card-body">
          {activeTab === 'file' && (
            <div>
              {/* File Upload Area */}
              <div
                className={`file-upload-area ${dragOver ? 'dragover' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <div className="file-upload-icon">📄</div>
                <div className="file-upload-text">
                  {file ? file.name : 'Click to select or drag & drop your transcript file'}
                </div>
                <div className="file-upload-hint">
                  Only .txt files are supported (max 10MB)
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".txt"
                onChange={handleFileChange}
                style={{ display: 'none' }}
                disabled={loading}
              />

              {file && (
                <div className="mt-20">
                  <div className="form-group">
                    <label className="form-label">File Preview:</label>
                    <textarea
                      className="form-textarea"
                      value={textContent}
                      readOnly
                      placeholder="File content will appear here..."
                      style={{ minHeight: '200px' }}
                    />
                  </div>
                  
                  <div className="flex flex-gap-10">
                    <button
                      className="btn btn-success"
                      onClick={handleFileUpload}
                      disabled={loading}
                    >
                      {loading ? 'Uploading...' : 'Upload & Continue to Summary'}
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={clearForm}
                      disabled={loading}
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'text' && (
            <div>
              <div className="form-group">
                <label htmlFor="title" className="form-label">
                  Transcript Title (Optional)
                </label>
                <input
                  type="text"
                  id="title"
                  className="form-input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekly Team Meeting - March 15, 2024"
                  disabled={loading}
                />
              </div>

              <div className="form-group">
                <label htmlFor="content" className="form-label">
                  Transcript Content *
                </label>
                <textarea
                  id="content"
                  className="form-textarea large"
                  value={textContent}
                  onChange={(e) => setTextContent(e.target.value)}
                  placeholder="Paste your meeting transcript here...

Example:
[00:00] John: Good morning everyone, let's start with the project updates.
[00:30] Sarah: The frontend development is on track, we've completed 80% of the components.
[01:15] Mike: Backend API integration is done, we're now working on testing.
..."
                  disabled={loading}
                  required
                />
              </div>

              <div className="flex flex-gap-10">
                <button
                  className="btn btn-success"
                  onClick={handleTextSave}
                  disabled={loading || !textContent.trim()}
                >
                  {loading ? 'Saving...' : 'Save & Continue to Summary'}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={clearForm}
                  disabled={loading}
                >
                  Clear
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tips Section */}
      <div className="card mt-30">
        <div className="card-header">
          <h3>💡 Tips for Better Summaries</h3>
        </div>
        <div className="card-body">
          <ul style={{ paddingLeft: '20px', lineHeight: '1.8' }}>
            <li><strong>Include timestamps:</strong> Add time markers like [00:30] to help structure the summary</li>
            <li><strong>Speaker identification:</strong> Use names or roles (e.g., "John:", "Project Manager:") to identify speakers</li>
            <li><strong>Clear formatting:</strong> Use line breaks to separate different topics or speakers</li>
            <li><strong>Complete sentences:</strong> Ensure the transcript is readable and contains complete thoughts</li>
            <li><strong>Action items:</strong> Include any decisions, tasks, or follow-ups mentioned in the meeting</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default TranscriptUpload;
