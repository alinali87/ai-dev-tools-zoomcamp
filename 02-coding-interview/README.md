# Coding Interview Platform

A real-time collaborative coding interview platform built with React, Express.js, and Socket.IO.

## Features

- Create shareable coding session links
- Real-time collaborative code editing
- Multi-user support with live updates
- Syntax highlighting for JavaScript and Python
- Code execution in browser using WebAssembly (Pyodide for Python, native eval for JavaScript)
- User presence indicators
- Copy-to-clipboard share functionality

## Technologies

### Frontend
- React
- Vite
- Socket.IO Client
- CodeMirror (React wrapper with @codemirror/lang-javascript and @codemirror/lang-python)
- React Router
- Pyodide (Python WASM runtime)

### Backend
- Express.js
- Socket.IO
- Node.js

## Prerequisites

- Node.js (v16 or higher)
- npm
- Docker (optional, for containerized deployment)

## Installation

1. Clone the repository and navigate to the project directory:
```bash
cd 02-coding-interview
```

2. Install backend dependencies:
```bash
npm install
```

3. Install frontend dependencies:
```bash
cd client
npm install
cd ..
```

## Running the Application

### Running Backend Only
```bash
npm run server
```
The server will start on http://localhost:3000

### Running Frontend Only
```bash
npm run client
```
The client will start on http://localhost:5173

### Running Both Client and Server (Recommended)
```bash
npm run dev
```
This uses `concurrently` to run both the backend and frontend simultaneously.

## Testing

Run the integration tests:
```bash
npm test
```

This will execute the Jest test suite that validates:
- Session creation API
- Session retrieval API
- WebSocket connections
- Real-time code synchronization
- Language switching
- User join/leave events

## Docker

### Building the Docker Image
```bash
docker build -t coding-interview-platform .
```

### Running with Docker
```bash
docker run -p 3000:3000 coding-interview-platform
```

The application will be available at http://localhost:3000

### Docker Details
- Base image: `node:18-alpine`
- Multi-stage build for optimized image size
- Frontend is built and served as static files by the backend in production mode

## Usage

1. Start the application using `npm run dev` (or Docker)
2. Open http://localhost:5173 in your browser (or http://localhost:3000 if using Docker)
3. Click "Create New Session" to generate a unique session
4. Share the session URL with other participants
5. Select a programming language (JavaScript or Python)
6. Write code collaboratively
7. Click "Run Code" to execute code in the browser

## Project Structure

```
02-coding-interview/
├── server.js              # Express server with Socket.IO
├── server.test.js         # Integration tests
├── package.json           # Backend dependencies and scripts
├── babel.config.json      # Babel configuration for Jest
├── Dockerfile             # Docker configuration
├── .dockerignore          # Docker ignore file
├── client/                # React frontend
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Home.jsx      # Landing page
│   │   │   └── Session.jsx   # Collaborative editor with code execution
│   │   ├── App.jsx        # Main app component
│   │   └── App.css        # Global styles
│   ├── package.json       # Frontend dependencies
│   └── vite.config.js     # Vite configuration
└── README.md              # This file
```

## API Endpoints

### REST API

- `POST /api/sessions` - Create a new coding session
  - Response: `{ sessionId: string }`

- `GET /api/sessions/:sessionId` - Get session details
  - Response: `{ id, code, language, createdAt, participants }`

### WebSocket Events

#### Client to Server
- `join-session` - Join a coding session
- `code-change` - Send code changes
- `language-change` - Change programming language

#### Server to Client
- `session-state` - Initial session state on join
- `code-update` - Code changes from other users
- `language-update` - Language changes
- `user-joined` - New user joined the session
- `user-left` - User left the session

## Code Execution

### JavaScript
- Executes using native JavaScript `eval()`
- Captures console.log output
- Runs entirely in the browser

### Python
- Uses Pyodide (Python compiled to WebAssembly)
- Loads Python runtime on first execution
- Runs entirely in the browser
- No server-side execution for security

## Deployment

### Deploy to Render (Recommended)

Render provides free tier deployment with Docker support. Follow these steps:

#### Option 1: Deploy from Dashboard (Easiest)

1. **Push your code to GitHub** (if not already done):
   ```bash
   git push origin main
   ```

2. **Sign up/Login to Render**: Go to https://render.com and create an account

3. **Create a New Web Service**:
   - Click "New +" → "Web Service"
   - Connect your GitHub repository
   - Select the `ai-dev-tools-zoomcamp` repository
   - Set the following:
     - **Name**: `coding-interview-platform` (or your preferred name)
     - **Region**: Choose closest to you
     - **Branch**: `main`
     - **Root Directory**: `02-coding-interview`
     - **Runtime**: `Docker`
     - **Plan**: `Free`

4. **Environment Variables** (Optional - already set in Dockerfile):
   - `NODE_ENV`: `production`
   - `PORT`: `3000`

5. **Click "Create Web Service"** - Render will automatically:
   - Build your Docker image
   - Deploy the application
   - Provide a URL like `https://coding-interview-platform.onrender.com`

6. **Wait for deployment** (5-10 minutes for first build)

#### Option 2: Deploy using render.yaml (Infrastructure as Code)

A `render.yaml` file is included in the project. Simply:

1. Push code to GitHub
2. In Render dashboard, click "New +" → "Blueprint"
3. Connect your repository
4. Render will auto-detect `render.yaml` and deploy

#### Important Notes for Render Deployment

- **Free tier sleeps after 15 minutes of inactivity** - first request after sleep takes ~30 seconds
- **CORS**: Update the Socket.IO CORS origin in `server.js` to your Render URL
- **WebSocket support**: Render fully supports WebSocket connections

### Other Deployment Options

#### Docker-based Platforms
- **Railway**: Supports Docker deployments
- **Fly.io**: Optimized for Docker containers
- **Google Cloud Run**: Serverless container platform
- **AWS ECS/Fargate**: Container orchestration

#### Platform-as-a-Service (PaaS)
- **Heroku**: Supports Node.js applications
- **Vercel**: For frontend (requires separate backend deployment)
- **Netlify**: For frontend (requires separate backend deployment)

### Manual Deployment Steps (Example for any VPS)
1. Build the Docker image
2. Push to a container registry
3. Pull and run on your server
4. Configure reverse proxy (nginx/Apache) if needed
5. Set up SSL certificates

## Environment Variables

- `NODE_ENV`: Set to `production` for production deployments
- `PORT`: Server port (default: 3000)

## Future Enhancements

- More language support (Java, C++, Go, etc.)
- User authentication
- Session persistence with database
- Chat functionality
- Video/audio calls
- Code formatting and linting
- Collaborative cursors
- Session recording and playback
