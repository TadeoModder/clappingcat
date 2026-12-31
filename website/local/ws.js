// Conexión local con forma de WebSocket: el "servidor" es el motor en un Web Worker. No sale a internet.
class LocalWS {
  onmessage                                         = null
  onerror                      = null
          worker        
  constructor() {
    this.worker = new Worker('engine.js')
    this.worker.onmessage = e => this.onmessage?.({ data: JSON.stringify(e.data) })
    this.worker.onerror = () => this.onerror?.()
  }
  send(data        ) { this.worker.postMessage(JSON.parse(data)) }
  close() { this.worker.terminate() }
}
