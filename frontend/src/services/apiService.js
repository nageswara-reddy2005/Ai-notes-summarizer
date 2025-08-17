import api from './authService';

export const transcriptService = {
  // Upload transcript file
  uploadFile: async (file) => {
    try {
      const formData = new FormData();
      formData.append('transcript', file);
      
      const response = await api.post('/transcript/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to upload transcript');
    }
  },

  // Save pasted transcript
  saveText: async (content, title) => {
    try {
      const response = await api.post('/transcript/paste', { content, title });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to save transcript');
    }
  },

  // Get user's transcripts
  getTranscripts: async () => {
    try {
      const response = await api.get('/transcript/list');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get transcripts');
    }
  },

  // Get specific transcript
  getTranscript: async (id) => {
    try {
      const response = await api.get(`/transcript/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get transcript');
    }
  },

  // Delete transcript
  deleteTranscript: async (id) => {
    try {
      const response = await api.delete(`/transcript/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to delete transcript');
    }
  }
};

export const summaryService = {
  // Generate summary
  generateSummary: async (transcriptContent, customPrompt, transcriptId) => {
    try {
      const response = await api.post('/summary/generate', {
        transcriptContent,
        customPrompt,
        transcriptId
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to generate summary');
    }
  },

  // Update summary
  updateSummary: async (id, editedContent) => {
    try {
      const response = await api.put(`/summary/${id}`, { editedContent });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to update summary');
    }
  },

  // Get user's summaries
  getSummaries: async () => {
    try {
      const response = await api.get('/summary/list');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get summaries');
    }
  },

  // Get specific summary
  getSummary: async (id) => {
    try {
      const response = await api.get(`/summary/${id}`);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get summary');
    }
  }
};

export const emailService = {
  // Send email
  sendEmail: async (recipients, subject, summaryContent, summaryId) => {
    try {
      const response = await api.post('/email/send', {
        recipients,
        subject,
        summaryContent,
        summaryId
      });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to send email');
    }
  },

  // Get sent emails
  getSentEmails: async () => {
    try {
      const response = await api.get('/email/sent');
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to get sent emails');
    }
  },

  // Test email configuration
  testEmail: async (testEmail) => {
    try {
      const response = await api.post('/email/test', { testEmail });
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.error || 'Failed to test email');
    }
  }
};
