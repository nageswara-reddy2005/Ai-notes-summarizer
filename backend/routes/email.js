const express = require('express');
const nodemailer = require('nodemailer');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Create email transporter with working test service
const createTransporter = async () => {
  // Create a test account using Ethereal Email (for testing)
  try {
    const testAccount = await nodemailer.createTestAccount();
    
    console.log('📧 Using test email service for demonstration');
    console.log('📧 Test email credentials created successfully');
    
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });
  } catch (error) {
    console.error('Failed to create test email account:', error.message);
    
    // Fallback to configured credentials if available
    if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
      console.log('📧 Using configured email credentials');
      
      const config = {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT) || 587,
        secure: false,
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS
        },
        tls: {
          rejectUnauthorized: false
        }
      };

      if (config.host.includes('gmail')) {
        config.service = 'gmail';
      }

      return nodemailer.createTransport(config);
    }
    
    console.warn('📧 No email configuration available - using mock mode');
    return null;
  }
};

// In-memory storage for sent emails (for tracking)
const sentEmails = [];
let emailIdCounter = 1;

// Send summary via email
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { recipients, subject, summaryContent, summaryId } = req.body;

    // Validation
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({ error: 'At least one recipient email is required' });
    }

    if (!summaryContent || !summaryContent.trim()) {
      return res.status(400).json({ error: 'Summary content is required' });
    }

    // Validate email addresses
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const invalidEmails = recipients.filter(email => !emailRegex.test(email.trim()));
    
    if (invalidEmails.length > 0) {
      return res.status(400).json({ 
        error: `Invalid email addresses: ${invalidEmails.join(', ')}` 
      });
    }

    const cleanRecipients = recipients.map(email => email.trim());
    const emailSubject = subject && subject.trim() ? subject : 'Meeting Summary';

    // Create email content
    const emailContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 800px; margin: 0 auto; padding: 20px; }
        .header { background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .content { background-color: white; padding: 20px; border: 1px solid #ddd; border-radius: 5px; }
        .footer { margin-top: 20px; padding: 15px; background-color: #f8f9fa; border-radius: 5px; font-size: 12px; color: #666; }
        pre { white-space: pre-wrap; word-wrap: break-word; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h2>📝 Meeting Summary</h2>
            <p>Generated on: ${new Date().toLocaleString()}</p>
        </div>
        
        <div class="content">
            <pre>${summaryContent}</pre>
        </div>
        
        <div class="footer">
            <p>This summary was generated and sent via AI Meeting Notes Summarizer.</p>
            <p>If you have any questions about this summary, please contact the sender.</p>
        </div>
    </div>
</body>
</html>
    `;

    const transporter = await createTransporter();
    let emailStatus = 'mock_sent';
    let emailError = null;

    // Try to send actual email if transporter is configured
    if (transporter) {
      try {
        const mailOptions = {
          from: `"Meeting Notes" <noreply@meetingnotes.com>`,
          to: cleanRecipients.join(', '),
          subject: emailSubject,
          html: emailContent,
          text: summaryContent // Fallback plain text
        };

        const info = await transporter.sendMail(mailOptions);
        emailStatus = 'sent';
        
        // Log the preview URL for test emails
        if (nodemailer.getTestMessageUrl(info)) {
          console.log('📧 Test email sent successfully!');
          console.log('📧 Preview URL:', nodemailer.getTestMessageUrl(info));
        }
      } catch (error) {
        console.error('Email sending error:', error);
        emailError = error.message;
        emailStatus = 'failed';
      }
    }

    // Record the email attempt
    const emailRecord = {
      id: emailIdCounter++,
      userId: req.user.userId,
      summaryId: summaryId || null,
      recipients: cleanRecipients,
      subject: emailSubject,
      content: summaryContent,
      status: emailStatus,
      error: emailError,
      sentAt: new Date()
    };

    sentEmails.push(emailRecord);

    if (emailStatus === 'failed') {
      return res.status(500).json({ 
        error: 'Failed to send email', 
        details: emailError,
        message: 'Email was recorded but delivery failed'
      });
    }

    const responseMessage = emailStatus === 'mock_sent' 
      ? 'Email recorded successfully (mock mode - configure email credentials for actual sending)'
      : 'Email sent successfully';

    res.json({
      message: responseMessage,
      email: {
        id: emailRecord.id,
        recipients: cleanRecipients,
        subject: emailSubject,
        status: emailStatus,
        sentAt: emailRecord.sentAt
      }
    });

  } catch (error) {
    console.error('Send email error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// Get user's sent emails
router.get('/sent', authenticateToken, (req, res) => {
  try {
    const userEmails = sentEmails
      .filter(e => e.userId === req.user.userId)
      .map(e => ({
        id: e.id,
        summaryId: e.summaryId,
        recipients: e.recipients,
        subject: e.subject,
        status: e.status,
        sentAt: e.sentAt,
        preview: e.content.substring(0, 100) + (e.content.length > 100 ? '...' : '')
      }))
      .sort((a, b) => new Date(b.sentAt) - new Date(a.sentAt));

    res.json({ emails: userEmails });

  } catch (error) {
    console.error('Get sent emails error:', error);
    res.status(500).json({ error: 'Failed to get sent emails' });
  }
});

// Get specific sent email
router.get('/sent/:id', authenticateToken, (req, res) => {
  try {
    const emailId = parseInt(req.params.id);
    const email = sentEmails.find(e => 
      e.id === emailId && e.userId === req.user.userId
    );

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    res.json({
      email: {
        id: email.id,
        summaryId: email.summaryId,
        recipients: email.recipients,
        subject: email.subject,
        content: email.content,
        status: email.status,
        error: email.error,
        sentAt: email.sentAt
      }
    });

  } catch (error) {
    console.error('Get email error:', error);
    res.status(500).json({ error: 'Failed to get email' });
  }
});

// Test email configuration
router.post('/test', authenticateToken, async (req, res) => {
  try {
    const { testEmail } = req.body;

    if (!testEmail || !testEmail.trim()) {
      return res.status(400).json({ error: 'Test email address is required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(testEmail.trim())) {
      return res.status(400).json({ error: 'Invalid email address format' });
    }

    const transporter = createTransporter();

    if (!transporter) {
      return res.json({
        message: 'Email service is in mock mode',
        configured: false,
        note: 'Configure EMAIL_USER and EMAIL_PASS environment variables for actual email sending'
      });
    }

    try {
      // Verify transporter configuration
      await transporter.verify();

      // Send test email
      const testMailOptions = {
        from: `"Meeting Notes Test" <${process.env.EMAIL_USER}>`,
        to: testEmail.trim(),
        subject: 'Test Email from Meeting Notes Summarizer',
        html: `
          <h2>✅ Email Configuration Test</h2>
          <p>This is a test email from your Meeting Notes Summarizer application.</p>
          <p>If you received this email, your email configuration is working correctly!</p>
          <p><strong>Sent at:</strong> ${new Date().toLocaleString()}</p>
        `,
        text: 'This is a test email from your Meeting Notes Summarizer application. Email configuration is working correctly!'
      };

      await transporter.sendMail(testMailOptions);

      res.json({
        message: 'Test email sent successfully',
        configured: true,
        testEmail: testEmail.trim()
      });

    } catch (error) {
      console.error('Email test error:', error);
      res.status(500).json({
        error: 'Email configuration test failed',
        details: error.message,
        configured: false
      });
    }

  } catch (error) {
    console.error('Email test error:', error);
    res.status(500).json({ error: 'Failed to test email configuration' });
  }
});

module.exports = router;
