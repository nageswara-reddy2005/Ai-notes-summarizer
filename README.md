# AI-Powered Meeting Notes Summarizer & Sharer

A full-stack web application that uses AI to summarize meeting transcripts and share them via email.

## Features

- **User Authentication**: JWT-based signup and login
- **Transcript Upload**: Upload .txt files or paste text directly
- **AI Summarization**: Generate summaries with custom prompts using OpenAI API
- **Editable Summaries**: Review and edit AI-generated summaries
- **Email Sharing**: Send summaries to multiple recipients via email
- **Dashboard**: Overview of transcripts, summaries, and sent emails

## Tech Stack

### Backend
- Node.js with Express
- JWT for authentication
- OpenAI API for AI summarization
- Nodemailer for email sending
- Multer for file uploads
- MongoDB (optional) or in-memory storage

### Frontend
- React 18
- React Router for navigation
- Axios for API calls
- CSS for styling (no external frameworks)

## Project Structure

```
meeting-notes/
├── backend/
│   ├── models/
│   │   └── User.js
│   ├── middleware/
│   │   └── auth.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── transcript.js
│   │   ├── summary.js
│   │   └── email.js
│   ├── package.json
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth/
│   │   │   │   ├── Login.js
│   │   │   │   └── Register.js
│   │   │   ├── Dashboard/
│   │   │   │   └── Dashboard.js
│   │   │   ├── Email/
│   │   │   │   └── EmailShare.js
│   │   │   ├── Layout/
│   │   │   │   └── Navbar.js
│   │   │   ├── Summary/
│   │   │   │   └── SummaryGenerator.js
│   │   │   └── Transcript/
│   │   │       └── TranscriptUpload.js
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   └── apiService.js
│   │   ├── App.js
│   │   ├── App.css
│   │   └── index.js
│   └── package.json
└── README.md
```

## Installation & Setup

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- OpenAI API key (optional, for AI features)
- Email account with app password (optional, for email features)

### Backend Setup

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Environment Configuration:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` file with your configuration:
   ```env
   PORT=5000
   JWT_SECRET=your_secure_jwt_secret_here
   MONGODB_URI=mongodb://localhost:27017/meeting-notes  # Optional
   OPENAI_API_KEY=your_openai_api_key_here  # Optional
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password_here
   ```

4. **Start the backend server:**
   ```bash
   # Development mode
   npm run dev
   
   # Production mode
   npm start
   ```

   The backend will run on `http://localhost:5000`

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the development server:**
   ```bash
   npm start
   ```

   The frontend will run on `http://localhost:3000`

## Configuration Details

### OpenAI API Setup
1. Get an API key from [OpenAI](https://platform.openai.com/api-keys)
2. Add it to your `.env` file as `OPENAI_API_KEY`
3. Without this key, the app will use mock summaries for demonstration

### Email Configuration (Gmail Example)
1. Enable 2-factor authentication on your Gmail account
2. Generate an App Password:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a password for "Mail"
3. Use your Gmail address as `EMAIL_USER`
4. Use the generated app password as `EMAIL_PASS`

### MongoDB Setup (Optional)
- Install MongoDB locally or use MongoDB Atlas
- Update `MONGODB_URI` in your `.env` file
- Without MongoDB, the app uses in-memory storage (data resets on restart)

## Usage

### 1. User Registration/Login
- Create an account or use demo credentials:
  - Email: `demo@example.com`
  - Password: `demo123`

### 2. Upload Transcript
- Upload a `.txt` file or paste text directly
- Supports various transcript formats with timestamps and speaker identification

### 3. Generate Summary
- Choose from predefined templates or write custom prompts
- Examples:
  - "Summarize in bullet points for executives"
  - "Extract only action items and deadlines"
  - "Create a comprehensive summary with key decisions"

### 4. Edit Summary
- Review and modify the AI-generated summary
- Make any necessary adjustments before sharing

### 5. Share via Email
- Add multiple recipients
- Customize subject and content
- Send formatted HTML emails

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Transcripts
- `POST /api/transcript/upload` - Upload transcript file
- `POST /api/transcript/paste` - Save pasted transcript
- `GET /api/transcript/list` - Get user's transcripts
- `GET /api/transcript/:id` - Get specific transcript
- `DELETE /api/transcript/:id` - Delete transcript

### Summaries
- `POST /api/summary/generate` - Generate AI summary
- `PUT /api/summary/:id` - Update summary
- `GET /api/summary/list` - Get user's summaries
- `GET /api/summary/:id` - Get specific summary

### Email
- `POST /api/email/send` - Send summary via email
- `GET /api/email/sent` - Get sent emails
- `POST /api/email/test` - Test email configuration

## Deployment

### Backend Deployment (Heroku Example)

1. **Create Heroku app:**
   ```bash
   heroku create your-app-name-backend
   ```

2. **Set environment variables:**
   ```bash
   heroku config:set JWT_SECRET=your_jwt_secret
   heroku config:set OPENAI_API_KEY=your_openai_key
   heroku config:set EMAIL_USER=your_email
   heroku config:set EMAIL_PASS=your_password
   ```

3. **Deploy:**
   ```bash
   git subtree push --prefix backend heroku main
   ```

### Frontend Deployment (Netlify Example)

1. **Build the frontend:**
   ```bash
   cd frontend
   npm run build
   ```

2. **Deploy to Netlify:**
   - Drag and drop the `build` folder to Netlify
   - Or connect your Git repository for automatic deployments

3. **Environment Variables:**
   - Set `REACT_APP_API_URL` to your backend URL

### Alternative Deployment Options

#### Backend
- **Railway**: Simple deployment with automatic HTTPS
- **DigitalOcean App Platform**: Managed platform with database options
- **AWS Elastic Beanstalk**: Scalable deployment with AWS services
- **Vercel**: Serverless functions (requires code modifications)

#### Frontend
- **Vercel**: Automatic deployments from Git
- **GitHub Pages**: Free static hosting
- **AWS S3 + CloudFront**: Scalable static hosting
- **Firebase Hosting**: Google's hosting platform

## Development

### Running in Development Mode

1. **Start backend:**
   ```bash
   cd backend
   npm run dev
   ```

2. **Start frontend (in another terminal):**
   ```bash
   cd frontend
   npm start
   ```

### Testing the Application

1. **Register a new account** or use demo credentials
2. **Upload a sample transcript:**
   ```
   [00:00] John: Good morning everyone, let's start with the project updates.
   [00:30] Sarah: The frontend development is on track, we've completed 80% of the components.
   [01:15] Mike: Backend API integration is done, we're now working on testing.
   [02:00] John: Great work team. Let's schedule the next review for Friday.
   ```
3. **Generate a summary** with a custom prompt
4. **Edit the summary** as needed
5. **Test email sharing** (configure email settings first)

## Troubleshooting

### Common Issues

1. **CORS Errors:**
   - Ensure backend is running on port 5000
   - Check proxy setting in frontend package.json

2. **Email Not Sending:**
   - Verify email credentials in .env file
   - Check if 2FA is enabled and app password is used
   - Test email configuration using the test endpoint

3. **AI Summaries Not Working:**
   - Verify OpenAI API key is correct
   - Check API usage limits and billing
   - App will use mock summaries if API key is missing

4. **Database Connection Issues:**
   - Ensure MongoDB is running (if using MongoDB)
   - Check connection string in .env file
   - App will use in-memory storage as fallback

### Logs and Debugging

- Backend logs are displayed in the terminal
- Check browser console for frontend errors
- Use network tab to debug API calls

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

For support and questions:
- Check the troubleshooting section
- Review the API documentation
- Create an issue on GitHub

---

**Note:** This application is designed for demonstration purposes. For production use, implement additional security measures, error handling, and monitoring.
