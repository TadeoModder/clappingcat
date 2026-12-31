// Base de datos local de partidas (IndexedDB): se queda en el navegador de cada jugador.
interface Match { date: number; result: 'ganada' | 'perdida' | 'tablas'; color: string; opening: string; moves: string }
const GameDB = {
  run<T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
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
  add(m: Match) { return this.run('readwrite', s => s.put(m)) },
  all(): Promise<Match[]> { return this.run('readonly', s => s.getAll() as IDBRequest<Match[]>) }
}
