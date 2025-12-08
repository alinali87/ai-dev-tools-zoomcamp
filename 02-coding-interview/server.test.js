import request from 'supertest';
import { io as ioc } from 'socket.io-client';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

describe('Coding Interview Platform Integration Tests', () => {
  let app;
  let httpServer;
  let io;
  let sessions;
  let serverPort;

  beforeAll((done) => {
    app = express();
    httpServer = createServer(app);
    io = new Server(httpServer, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });

    app.use(cors());
    app.use(express.json());

    sessions = new Map();

    // Create a new session
    app.post('/api/sessions', (req, res) => {
      const sessionId = uuidv4();
      sessions.set(sessionId, {
        id: sessionId,
        code: '',
        language: 'javascript',
        createdAt: new Date(),
        participants: []
      });
      res.json({ sessionId });
    });

    // Get session info
    app.get('/api/sessions/:sessionId', (req, res) => {
      const { sessionId } = req.params;
      const session = sessions.get(sessionId);

      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }

      res.json(session);
    });

    // Socket.IO connection handling
    io.on('connection', (socket) => {
      socket.on('join-session', (sessionId) => {
        const session = sessions.get(sessionId);

        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        socket.join(sessionId);
        session.participants.push(socket.id);

        socket.emit('session-state', {
          code: session.code,
          language: session.language
        });

        socket.to(sessionId).emit('user-joined', {
          userId: socket.id,
          participantCount: session.participants.length
        });
      });

      socket.on('code-change', ({ sessionId, code }) => {
        const session = sessions.get(sessionId);

        if (session) {
          session.code = code;
          socket.to(sessionId).emit('code-update', { code });
        }
      });

      socket.on('language-change', ({ sessionId, language }) => {
        const session = sessions.get(sessionId);

        if (session) {
          session.language = language;
          io.to(sessionId).emit('language-update', { language });
        }
      });

      socket.on('disconnect', () => {
        sessions.forEach((session, sessionId) => {
          const index = session.participants.indexOf(socket.id);
          if (index > -1) {
            session.participants.splice(index, 1);
            socket.to(sessionId).emit('user-left', {
              userId: socket.id,
              participantCount: session.participants.length
            });
          }
        });
      });
    });

    httpServer.listen(0, () => {
      serverPort = httpServer.address().port;
      done();
    });
  });

  afterAll((done) => {
    io.close();
    httpServer.close(done);
  });

  beforeEach(() => {
    sessions.clear();
  });

  describe('REST API Tests', () => {
    test('POST /api/sessions should create a new session', async () => {
      const response = await request(httpServer)
        .post('/api/sessions')
        .expect(200);

      expect(response.body).toHaveProperty('sessionId');
      expect(typeof response.body.sessionId).toBe('string');
    });

    test('GET /api/sessions/:sessionId should return session details', async () => {
      const createResponse = await request(httpServer)
        .post('/api/sessions')
        .expect(200);

      const sessionId = createResponse.body.sessionId;

      const getResponse = await request(httpServer)
        .get(`/api/sessions/${sessionId}`)
        .expect(200);

      expect(getResponse.body).toHaveProperty('id', sessionId);
      expect(getResponse.body).toHaveProperty('code', '');
      expect(getResponse.body).toHaveProperty('language', 'javascript');
    });

    test('GET /api/sessions/:sessionId should return 404 for non-existent session', async () => {
      const response = await request(httpServer)
        .get('/api/sessions/non-existent-id')
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Session not found');
    });
  });

  describe('WebSocket Tests', () => {
    let clientSocket;
    let sessionId;

    beforeEach(async () => {
      const response = await request(httpServer)
        .post('/api/sessions')
        .expect(200);
      sessionId = response.body.sessionId;
    });

    afterEach(() => {
      if (clientSocket && clientSocket.connected) {
        clientSocket.disconnect();
      }
    });

    test('Client should connect and join a session', (done) => {
      clientSocket = ioc(`http://localhost:${serverPort}`);

      clientSocket.on('connect', () => {
        clientSocket.emit('join-session', sessionId);
      });

      clientSocket.on('session-state', (data) => {
        expect(data).toHaveProperty('code', '');
        expect(data).toHaveProperty('language', 'javascript');
        done();
      });
    });

    test('Multiple clients should receive code updates', (done) => {
      const client1 = ioc(`http://localhost:${serverPort}`);
      const client2 = ioc(`http://localhost:${serverPort}`);

      let client1Ready = false;
      let client2Ready = false;

      client1.on('connect', () => {
        client1.emit('join-session', sessionId);
      });

      client1.on('session-state', () => {
        client1Ready = true;
        checkBothReady();
      });

      client2.on('connect', () => {
        client2.emit('join-session', sessionId);
      });

      client2.on('session-state', () => {
        client2Ready = true;
        checkBothReady();
      });

      function checkBothReady() {
        if (client1Ready && client2Ready) {
          const testCode = 'console.log("Hello World");';

          client2.on('code-update', (data) => {
            expect(data.code).toBe(testCode);
            client1.disconnect();
            client2.disconnect();
            done();
          });

          client1.emit('code-change', { sessionId, code: testCode });
        }
      }
    });

    test('Language changes should be broadcast to all clients', (done) => {
      const client1 = ioc(`http://localhost:${serverPort}`);
      const client2 = ioc(`http://localhost:${serverPort}`);

      let client1Ready = false;
      let client2Ready = false;

      client1.on('connect', () => {
        client1.emit('join-session', sessionId);
      });

      client1.on('session-state', () => {
        client1Ready = true;
        checkBothReady();
      });

      client2.on('connect', () => {
        client2.emit('join-session', sessionId);
      });

      client2.on('session-state', () => {
        client2Ready = true;
        checkBothReady();
      });

      function checkBothReady() {
        if (client1Ready && client2Ready) {
          client2.on('language-update', (data) => {
            expect(data.language).toBe('python');
            client1.disconnect();
            client2.disconnect();
            done();
          });

          client1.emit('language-change', { sessionId, language: 'python' });
        }
      }
    });

    test('User join/leave events should be broadcast', (done) => {
      const client1 = ioc(`http://localhost:${serverPort}`);

      client1.on('connect', () => {
        client1.emit('join-session', sessionId);
      });

      client1.on('session-state', () => {
        const client2 = ioc(`http://localhost:${serverPort}`);

        client1.on('user-joined', (data) => {
          expect(data).toHaveProperty('userId');
          expect(data).toHaveProperty('participantCount');
          client1.disconnect();
          client2.disconnect();
          done();
        });

        client2.on('connect', () => {
          client2.emit('join-session', sessionId);
        });
      });
    });
  });
});
