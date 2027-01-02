import { useEffect, useState } from 'react'
import type { Route } from '../App.tsx'
import { pack } from '../lib/pack.ts'
import { clearProgress, loadProgress } from '../lib/run.ts'
import { seedLocalGames } from '../lib/seed.ts'
import { deleteGame, listGames, saveGame } from '../lib/store.ts'
import { newGame, parseGame, type Game } from '../lib/types.ts'

function download(game: Game) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(pack(game))], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${game.title.replace(/[\\/:*?"<>|]/g, '_') || 'game'}.mmgame.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Library({ go }: { go: (r: Route) => void }) {
  const [games, setGames] = useState<Game[]>()
  const progress = loadProgress()
  const refresh = () => listGames().then(setGames)

  useEffect(() => {
    void seedLocalGames().then(refresh)
  }, [])

  const create = async () => {
    const game = newGame()
    await saveGame(game)
    go({ name: 'edit', id: game.id })
  }

  const importFile = async (file: File) => {
    try {
      await saveGame(parseGame(JSON.parse(await file.text())))
      await refresh()
    } catch (e) {
      alert(`불러오지 못했습니다. ${e instanceof Error ? e.message : ''}`)
    }
  }

  return (
    <main className="page">
      <header>
        <h2>머더미스터리 진행 도우미</h2>
        <button className="primary" onClick={() => void create()}>새 게임 만들기</button>
        <label className="file">
          파일 불러오기
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void importFile(file)
              e.target.value = ''
            }}
          />
        </label>
      </header>

      {games?.length === 0 && <p className="dim">등록한 게임이 없습니다. 새 게임을 만들거나 내보낸 파일을 불러오세요.</p>}
      {games?.map((game) => (
        <div className="card row" key={game.id}>
          {game.cover && <img className="thumb" src={game.cover} alt="" />}
          <strong>{game.title}</strong>
          {progress?.gameId === game.id && progress.index > 0 ? (
            <>
              <button className="primary" onClick={() => go({ name: 'play', id: game.id })}>이어하기</button>
              <button onClick={() => { clearProgress(); go({ name: 'play', id: game.id }) }}>처음부터</button>
            </>
          ) : (
            <button className="primary" onClick={() => { clearProgress(); go({ name: 'play', id: game.id }) }}>진행</button>
          )}
          <button onClick={() => go({ name: 'edit', id: game.id })}>편집</button>
          <button onClick={() => download(game)}>내보내기</button>
          <button
            onClick={() => {
              if (confirm(`'${game.title}'을(를) 삭제할까요? 되돌릴 수 없습니다.`)) void deleteGame(game.id).then(refresh)
            }}
          >
            삭제
          </button>
        </div>
      ))}
      <p className="dim">게임 내용은 이 브라우저에만 저장됩니다. 브라우저 데이터를 지우면 사라지니 '내보내기'로 백업해 두세요.</p>
    </main>
  )
}
