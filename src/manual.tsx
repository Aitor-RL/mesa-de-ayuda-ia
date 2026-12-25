import { useEffect, useRef } from 'react'
import { parseManual } from '../shared/manual'
import markdown from '../manual/soporte.md?raw'

const sections = parseManual(markdown)

export function Manual({ selected, onClose }: { selected: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    dialog.current?.showModal()
    dialog.current?.querySelector('details[open]')?.scrollIntoView({ block: 'nearest' })
  }, [])

  return <dialog ref={dialog} onClose={onClose} aria-labelledby="manual-title">
    <header>
      <h2 id="manual-title">Manual de soporte interno</h2>
      <button onClick={() => dialog.current?.close()}>Cerrar</button>
    </header>
    {sections.map(section => <details key={section.id} open={section.id === selected}>
      <summary>{section.title}</summary>
      <p>{section.body}</p>
    </details>)}
  </dialog>
}
