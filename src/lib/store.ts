import type { Game } from './types.ts'

// 게임 내용(글·그림)은 이 브라우저의 IndexedDB에만 저장한다.
let dbPromise: Promise<IDBDatabase> | undefined

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('murder-mystery', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('games', { keyPath: 'id' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('games', mode)
    const req = op(tx.objectStore('games'))
    tx.oncomplete = () => resolve(req.result)
    tx.onabort = () => reject(tx.error)
  })
}

export const listGames = () => run<Game[]>('readonly', (s) => s.getAll())
export const getGame = (id: string) => run<Game | undefined>('readonly', (s) => s.get(id))
export const saveGame = (game: Game) => run('readwrite', (s) => s.put(game))
export const deleteGame = (id: string) => run('readwrite', (s) => s.delete(id))
