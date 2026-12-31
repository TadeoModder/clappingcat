
// Base de datos local de partidas (IndexedDB): se queda en el navegador de cada jugador.
                                                                                                                        
const GameDB = {
  run   (mode                    , job                                      )             {
    return new Promise((ok, no) => {
      const open = indexedDB.open('clappingcat', 1)
      open.onupgradeneeded = () => open.result.createObjectStore('matches', { keyPath: 'date' })
      open.onerror = () => no(open.error)
      open.onsuccess = () => {
        const req = job(open.result.transaction('matches', mode).objectStore('matches'))
        req.onsuccess = () => { ok(req.result); open.result.close() }
        req.onerror = () => no(req.error)
      }
    })
  },
  add(m       ) { return this.run('readwrite', s => s.put(m)) },
  all()                   { return this.run('readonly', s => s.getAll()                       ) }
}
