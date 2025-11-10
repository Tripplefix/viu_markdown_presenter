# VIU Marp WebSocket Server

WebSocket server for real-time collaboration in the VIU Marp Presentation Editor.

## Features

- Real-time document synchronization using Yjs CRDT
- Presence awareness (see who's online)
- Conflict-free collaborative editing
- Automatic reconnection handling

## Deployment

### Option 1: Railway (Recommended)

1. Install Railway CLI:
   ```bash
   npm install -g @railway/cli
   ```

2. Login and deploy:
   ```bash
   railway login
   railway init
   railway up
   ```

3. Get your deployment URL (e.g., `wss://your-app.railway.app`)

4. Update your main app's `.env` with the production WebSocket URL

### Option 2: Render

1. Create a new Web Service on [render.com](https://render.com)
2. Connect your GitHub repository
3. Set the following:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Root Directory:** `websocket-server`
4. Deploy and get your URL

### Option 3: Heroku

1. Create a new Heroku app
2. Deploy:
   ```bash
   heroku create your-app-name
   git subtree push --prefix websocket-server heroku main
   ```

## Environment Variables

- `WS_PORT` - Port to run on (default: 1234)
  - On Railway/Render, this is set automatically via `PORT`
  - The server checks for `PORT` first, then falls back to `WS_PORT`, then 1234

## Local Development

```bash
npm install
npm start
```

Server will be available at `ws://localhost:1234`

## Health Check

The server also runs an HTTP endpoint for health checks:

```bash
curl http://localhost:1234
# Returns: Yjs WebSocket Server Running
```

## Usage

Connect to the WebSocket server from your client:

```javascript
import { WebsocketProvider } from 'y-websocket'
import * as Y from 'yjs'

const doc = new Y.Doc()
const provider = new WebsocketProvider(
  'wss://your-server.railway.app',
  'document-name',
  doc
)
```

## Monitoring

Watch server logs to see connections:

```
✅ New connection: document-name
👋 Connection closed: document-name
```

## Production Considerations

- The server stores documents in memory only
- Documents persist as long as at least one client is connected
- When all clients disconnect, the document is cleared from memory
- For persistence, consider adding database storage (not included)

## Support

For issues, check:
1. WebSocket connection is using `wss://` (secure) in production
2. CORS is configured if needed
3. Server logs for error messages
