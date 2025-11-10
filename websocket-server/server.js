#!/usr/bin/env node

/**
 * Simple y-websocket server for local development
 * Based on the official y-websocket server implementation
 */

const ws = require('ws')
const http = require('http')
const Y = require('yjs')
const syncProtocol = require('y-protocols/sync')
const awarenessProtocol = require('y-protocols/awareness')
const encoding = require('lib0/encoding')
const decoding = require('lib0/decoding')
const map = require('lib0/map')

// Port configuration (for Railway, Render, Heroku, etc.)
const PORT = process.env.PORT || process.env.WS_PORT || 1234

const wsReadyStateConnecting = 0
const wsReadyStateOpen = 1

// Document storage
const docs = new Map()

const messageSync = 0
const messageAwareness = 1

/**
 * Get or create a Yjs document
 */
const getYDoc = (docname) => map.setIfUndefined(docs, docname, () => {
  const doc = new Y.Doc()
  doc.gc = true // Enable garbage collection
  return doc
})

/**
 * Send message to a WebSocket client
 */
const send = (conn, encoder) => {
  if (conn.readyState === wsReadyStateConnecting || conn.readyState === wsReadyStateOpen) {
    conn.send(encoding.toUint8Array(encoder))
  }
}

/**
 * Handle incoming WebSocket message
 */
const messageListener = (conn, doc, message) => {
  try {
    const encoder = encoding.createEncoder()
    const decoder = decoding.createDecoder(new Uint8Array(message))
    const messageType = decoding.readVarUint(decoder)
    
    switch (messageType) {
      case messageSync:
        encoding.writeVarUint(encoder, messageSync)
        syncProtocol.readSyncMessage(decoder, encoder, doc, conn)
        if (encoding.length(encoder) > 1) {
          send(conn, encoder)
        }
        break
      case messageAwareness: {
        awarenessProtocol.applyAwarenessUpdate(
          conn.awareness,
          decoding.readVarUint8Array(decoder),
          conn
        )
        break
      }
    }
  } catch (err) {
    console.error('Error handling message:', err)
  }
}

/**
 * Setup WebSocket connection
 */
const setupWSConnection = (conn, docName) => {
  conn.binaryType = 'arraybuffer'
  const doc = getYDoc(docName)
  
  // Create awareness instance for this document
  const awareness = new awarenessProtocol.Awareness(doc)
  conn.awareness = awareness

  // Handle awareness updates
  const awarenessChangeHandler = ({ added, updated, removed }, _origin) => {
    const changedClients = added.concat(updated).concat(removed)
    const encoder = encoding.createEncoder()
    encoding.writeVarUint(encoder, messageAwareness)
    encoding.writeVarUint8Array(encoder, awarenessProtocol.encodeAwarenessUpdate(awareness, changedClients))
    send(conn, encoder)
  }
  awareness.on('update', awarenessChangeHandler)

  // Handle document updates
  const updateHandler = (update, origin) => {
    const encoder = encoding.createEncoder()
    encoding.writeVarUint(encoder, messageSync)
    syncProtocol.writeUpdate(encoder, update)
    send(conn, encoder)
  }
  doc.on('update', updateHandler)

  // Handle incoming messages
  conn.on('message', /** @param {ArrayBuffer} message */ (message) =>
    messageListener(conn, doc, message)
  )

  // Send sync step 1
  const encoder = encoding.createEncoder()
  encoding.writeVarUint(encoder, messageSync)
  syncProtocol.writeSyncStep1(encoder, doc)
  send(conn, encoder)

  // Send awareness states
  const awarenessStates = awareness.getStates()
  if (awarenessStates.size > 0) {
    const encoder = encoding.createEncoder()
    encoding.writeVarUint(encoder, messageAwareness)
    encoding.writeVarUint8Array(
      encoder,
      awarenessProtocol.encodeAwarenessUpdate(awareness, Array.from(awarenessStates.keys()))
    )
    send(conn, encoder)
  }

  // Cleanup on close
  conn.on('close', () => {
    doc.off('update', updateHandler)
    awareness.off('update', awarenessChangeHandler)
    awareness.destroy()
  })
}

// Create HTTP server
const server = http.createServer((request, response) => {
  response.writeHead(200, { 'Content-Type': 'text/plain' })
  response.end('Yjs WebSocket Server Running\n')
})

// Create WebSocket server
const wss = new ws.Server({ server })

wss.on('connection', (conn, req) => {
  const url = new URL(req.url || '/', `http://${req.headers.host}`)
  const docName = url.pathname.slice(1) || 'default'
  console.log(`[${new Date().toISOString()}] ✅ New connection: ${docName}`)
  
  setupWSConnection(conn, docName)
  
  conn.on('close', () => {
    console.log(`[${new Date().toISOString()}] 👋 Connection closed: ${docName}`)
  })

  conn.on('error', (error) => {
    console.error(`[${new Date().toISOString()}] ❌ Connection error:`, error)
  })
})

wss.on('error', (error) => {
  console.error('[WebSocket Server Error]', error)
})

// Start server
server.listen(PORT, () => {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('🚀 Yjs WebSocket Server Running')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`📡 WebSocket: ws://localhost:${PORT}`)
  console.log(`🌐 HTTP:      http://localhost:${PORT}`)
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log('✅ Ready for collaboration connections')
  console.log('💡 Tip: Use Ctrl+C to stop')
  console.log('')
})

process.on('SIGINT', () => {
  console.log('\n👋 Shutting down WebSocket server...')
  wss.close(() => {
    server.close(() => {
      console.log('✅ Server closed')
      process.exit(0)
    })
  })
})
