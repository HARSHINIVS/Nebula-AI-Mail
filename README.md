# Nebula AI Mail

An AI-powered Gmail web application that allows users to manage emails through a traditional mail interface and a natural-language AI assistant.

## Features

- Gmail integration using Gmail API
- Inbox
- Sent emails
- Email detail view
- Compose email
- Send real emails through Gmail
- AI-powered email search
- AI-powered email composition
- AI navigation
- AI open-email functionality
- Current email context awareness
- AI-powered email summarization
- AI-powered sender and content questions
- AI reply generation
- AI forward generation
- Automatic inbox synchronization
- Loading and error handling

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- CSS

### Backend

- Node.js
- Express.js
- Google Gmail API
- Google Gemini API

### Authentication

- Google OAuth 2.0

## Architecture

```text
React Frontend
      |
      | HTTP / REST
      v
Node.js + Express Backend
      |
      +-------------------+
      |                   |
      v                   v
 Gmail API           Gemini API
      |
      v
    Gmail