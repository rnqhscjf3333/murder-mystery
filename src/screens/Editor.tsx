import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Route } from '../App.tsx'
import { stageActors } from '../lib/actors.ts'
import { readImage } from '../lib/image.ts'
import { clearProgress, loadProgress } from '../lib/run.ts'
import { getGame, saveGame } from '../lib/store.ts'
import { EFFECTS, FULL, newEnding, newPhase, newScene, uid, type Effect, type Game, type Scale, type Scene, type Token } from '../lib/types.ts'
import StageView from './StageView.tsx'

type Item = { id: string }

function ImageField({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  return (
    <div className="image-field">
      {value && <img src={value} alt="" />}
      <label className="file">
        {value ? '그림 바꾸기' : '그림 넣기'}
        <input
          type="file"
          accept="image/*"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) readImage(file).then(onChange, () => alert('그림을 읽지 못했습니다.'))
            e.target.value = ''
          }}
        />
      </label>
      {value && <button onClick={() => onChange(undefined)}>그림 빼기</button>}
    </div>
  )
}

/** 순서 변경·삭제가 되는 목록 */
function List<T extends Item>({ items, onChange, children }: {
  items: T[]
  onChange: (fn: (items: T[]) => T[]) => void
  children: (item: T, update: (patch: Partial<T>) => void) => ReactNode
}) {
  const swap = (i: number, j: number) =>
    onChange((list) => {
      const next = [...list]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  return items.map((item, i) => (
    <div className="card" key={item.id}>
      <div className="row">
        <strong>{i + 1}</strong>
        <span className="spacer" />
        <button disabled={i === 0} onClick={() => swap(i, i - 1)}>↑</button>
        <button disabled={i === items.length - 1} onClick={() => swap(i, i + 1)}>↓</button>
        <button onClick={() => confirm('이 항목을 삭제할까요?') && onChange((list) => list.filter((x) => x.id !== item.id))}>삭제</button>
      </div>
      {children(item, (patch) => onChange((list) => list.map((x) => (x.id === item.id ? { ...x, ...patch } : x))))}
    </div>
  ))
}

function Staging({ scene, cast, update }: { scene: Scene; cast?: Token[]; update: (patch: Partial<Scene>) => void }) {
  const focus = scene.focus ?? FULL
  const effects = scene.effects ?? []
  const slider = (label: string, key: 'x' | 'y' | 'zoom', min: number, max: number) => (
    <label>
      {label} <input type="range" min={min} max={max} step={0.01} value={focus[key]} onChange={(e) => update({ focus: { ...focus, [key]: Number(e.target.value) } })} />
    </label>
  )
  return (
    <details>
      <summary>연출 (비출 위치, 효과)</summary>
      <div className="preview">
        <StageView state={{ kind: 'scene', key: scene.id, text: scene.text, image: scene.image, focus, effects, typing: false, replay: 0, board: scene.board, spot: scene.spot, cast, ...stageActors(scene, cast) }} />
      </div>
      {scene.image && (
        <div className="row">
          {slider('확대', 'zoom', 1, 4)}
          {slider('좌우', 'x', 0, 1)}
          {slider('상하', 'y', 0, 1)}
        </div>
      )}
      <div className="row">
        {(Object.keys(EFFECTS) as Effect[]).map((name) => (
          <label key={name}>
            <input
              type="checkbox"
              checked={effects.includes(name)}
              onChange={(e) => update({ effects: e.target.checked ? [...effects, name] : effects.filter((x) => x !== name) })}
            />{' '}
            {EFFECTS[name]}
          </label>
        ))}
      </div>
    </details>
  )
}

function Dialogue({ scene, cast, update }: { scene: Scene; cast: Token[]; update: (patch: Partial<Scene>) => void }) {
  const actors = scene.actors ?? []
  const people = cast.filter((t) => t.sprite)
  return (
    <div className="row">
      <label>
        말하는 사람{' '}
        <select
          value={scene.speaker ?? ''}
          onChange={(e) => {
            const speaker = e.target.value || undefined
            update({ speaker, actors: speaker && !actors.includes(speaker) ? [...actors, speaker] : actors })
          }}
        >
          <option value="">없음 (해설)</option>
          {people.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </label>
      <span className="dim">화면에 서 있는 사람:</span>
      {people.map((t) => (
        <label key={t.id}>
          <input
            type="checkbox"
            checked={actors.includes(t.id)}
            onChange={(e) => update({ actors: e.target.checked ? [...actors, t.id] : actors.filter((a) => a !== t.id) })}
          />{' '}
          {t.name}
        </label>
      ))}
    </div>
  )
}

function Scenes({ scenes, cast, onChange }: { scenes: Scene[]; cast?: Token[]; onChange: (fn: (s: Scene[]) => Scene[]) => void }) {
  return (
    <>
      <List items={scenes} onChange={onChange}>
        {(scene, update) => (
          <>
            <ImageField value={scene.image} onChange={(image) => update({ image })} />
            <textarea rows={4} placeholder="TV에 나올 글" value={scene.text} onChange={(e) => update({ text: e.target.value })} />
            {scene.board && <p className="dim">관계도 장면입니다. 글만 고칠 수 있습니다.</p>}
            {cast?.some((t) => t.sprite) && <Dialogue scene={scene} cast={cast} update={update} />}
            <Staging scene={scene} cast={cast} update={update} />
            <button
              onClick={() =>
                onChange((list) => list.flatMap((x) => (x.id === scene.id ? [x, { ...x, id: uid(), text: '' }] : [x])))
              }
            >
              같은 그림으로 장면 추가
            </button>
          </>
        )}
      </List>
      <div className="row">
        <button onClick={() => onChange((s) => [...s, newScene()])}>+ 장면</button>
        <label className="file">
          + 그림 여러 장 한 번에
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => {
              const files = [...(e.target.files ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'ko', { numeric: true }))
              Promise.all(files.map(readImage)).then(
                (images) => onChange((s) => [...s, ...images.map(newScene)]),
                () => alert('그림을 읽지 못했습니다.'),
              )
              e.target.value = ''
            }}
          />
        </label>
      </div>
    </>
  )
}

export default function Editor({ id, go }: { id: string; go: (r: Route) => void }) {
  const [game, setGame] = useState<Game>()
  const [error, setError] = useState(false)
  const loaded = useRef<Game>(undefined)

  useEffect(() => {
    void getGame(id).then((g) => {
      loaded.current = g
      setGame(g)
    })
  }, [id])

  // 고칠 때마다 저장
  useEffect(() => {
    if (!game || game === loaded.current) return
    saveGame(game).then(() => setError(false), () => setError(true))
    // 내용이 바뀌면 진행 중이던 위치는 맞지 않을 수 있다.
    if (loadProgress()?.gameId === game.id) clearProgress()
  }, [game])

  if (!game) return <main className="page">불러오는 중…</main>

  // 그림 변환처럼 나중에 끝나는 작업이 그사이의 수정을 덮지 않도록 항상 최신 값에 적용한다.
  const patch = (fn: (g: Game) => Game) => setGame((g) => g && fn(g))

  return (
    <main className="page">
      <header>
        <button onClick={() => go({ name: 'library' })}>← 목록</button>
        <input className="title" value={game.title} onChange={(e) => patch((g) => ({ ...g, title: e.target.value }))} />
        <span className={error ? 'error' : 'dim'}>{error ? '저장 실패! 저장 공간을 확인하세요' : '자동 저장'}</span>
      </header>

      <h3>타이틀 그림</h3>
      <ImageField value={game.cover} onChange={(cover) => patch((g) => ({ ...g, cover }))} />

      <h3>1. 줄거리</h3>
      <Scenes scenes={game.intro} cast={game.cast} onChange={(fn) => patch((g) => ({ ...g, intro: fn(g.intro) }))} />

      <h3>2. 진행 단계</h3>
      <List items={game.phases} onChange={(fn) => patch((g) => ({ ...g, phases: fn(g.phases) }))}>
        {(phase, update) => (
          <>
            <div className="row">
              <input placeholder="단계 이름" value={phase.name} onChange={(e) => update({ name: e.target.value })} />
              <input
                type="number"
                min={0}
                value={phase.minutes}
                onChange={(e) => update({ minutes: Math.max(0, Number(e.target.value)) })}
              />
              분 (0이면 타이머 없음)
              <select value={phase.scale ?? 'fixed'} onChange={(e) => update({ scale: e.target.value as Scale })}>
                <option value="fixed">그대로</option>
                <option value="player">× 인원수</option>
                <option value="turns">한 사람씩 돌아가며</option>
              </select>
            </div>
            <label>
              <input type="checkbox" checked={!!phase.profiles} onChange={(e) => update({ profiles: e.target.checked })} /> 인물 소개 카드 보여주기
            </label>
            <textarea rows={2} placeholder="안내 문구" value={phase.guide} onChange={(e) => update({ guide: e.target.value })} />
            <ImageField value={phase.image} onChange={(image) => update({ image })} />
            <details>
              <summary>이 단계 전에 보여줄 장면 {phase.scenes?.length ? `(${phase.scenes.length})` : ''}</summary>
              <Scenes scenes={phase.scenes ?? []} cast={game.cast} onChange={(fn) => update({ scenes: fn(phase.scenes ?? []) })} />
            </details>
          </>
        )}
      </List>
      <button onClick={() => patch((g) => ({ ...g, phases: [...g.phases, newPhase()] }))}>+ 단계</button>

      <h3>3. 엔딩 분기</h3>
      <p className="dim">분기 이름은 진행자 화면에만 보입니다.</p>
      <List items={game.endings} onChange={(fn) => patch((g) => ({ ...g, endings: fn(g.endings) }))}>
        {(ending, update) => (
          <>
            <input placeholder="분기 이름" value={ending.name} onChange={(e) => update({ name: e.target.value })} />
            <div className="row">
              <label>
                <input type="checkbox" checked={!!ending.extra} onChange={(e) => update({ extra: e.target.checked })} /> 끝난 뒤 원할 때만 보여주기
              </label>
            </div>
            {game.endings.length > 1 && !ending.extra && (
              <div className="row">
                <span className="dim">이 뒤에 이어서 고를 분기:</span>
                {game.endings.filter((x) => x.id !== ending.id && !x.extra).map((x) => (
                  <label key={x.id}>
                    <input
                      type="checkbox"
                      checked={!!ending.next?.includes(x.id)}
                      onChange={(e) =>
                        update({ next: e.target.checked ? [...(ending.next ?? []), x.id] : (ending.next ?? []).filter((n) => n !== x.id) })
                      }
                    />{' '}
                    {x.name}
                  </label>
                ))}
              </div>
            )}
            <Scenes
              cast={game.cast}
              scenes={ending.scenes}
              onChange={(fn) =>
                patch((g) => ({
                  ...g,
                  endings: g.endings.map((x) => (x.id === ending.id ? { ...x, scenes: fn(x.scenes) } : x)),
                }))
              }
            />
          </>
        )}
      </List>
      <button onClick={() => patch((g) => ({ ...g, endings: [...g.endings, newEnding('새 엔딩')] }))}>+ 엔딩 분기</button>

      <h3>4. 어떤 엔딩이든 끝난 뒤</h3>
      <Scenes scenes={game.outro ?? []} cast={game.cast} onChange={(fn) => patch((g) => ({ ...g, outro: fn(g.outro ?? []) }))} />
    </main>
  )
}
