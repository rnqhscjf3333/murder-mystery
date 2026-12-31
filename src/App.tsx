import { useState } from 'react'
import Editor from './screens/Editor.tsx'
import Library from './screens/Library.tsx'
import Play from './screens/Play.tsx'
import Stage from './screens/Stage.tsx'

export type Route = { name: 'library' } | { name: 'edit'; id: string } | { name: 'play'; id: string }

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'library' })
  if (new URLSearchParams(location.search).get('view') === 'stage') return <Stage />
  if (route.name === 'edit') return <Editor id={route.id} go={setRoute} />
  if (route.name === 'play') return <Play id={route.id} go={setRoute} />
  return <Library go={setRoute} />
}
