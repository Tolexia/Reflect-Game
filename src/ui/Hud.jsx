import { useEffect, useRef } from 'react'
import { levels } from '../engine/levels.js'
import { printSvg } from './print.js'
import { t } from '../i18n.js'

const icons = {
  sheets: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3z',
  on: 'M4 9v6h4l5 4V5L8 9zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  off: 'M4 9v6h4l5 4V5L8 9zM16.5 9.5l5 5M21.5 9.5l-5 5',
  close: 'M5 5l14 14M19 5L5 19'
}

function IconButton({ icon, label, ...props }) {
  return (
    <button className="icon" aria-label={label} title={label} {...props}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={icons[icon]} />
      </svg>
    </button>
  )
}

export function Hud({ index, won, muted, hinted, showGesture, onSheets, onHint, onMute, onNext }) {
  const last = index === levels.length - 1
  return (
    <div className={`hud${won ? ' won' : ''}`}>
      <header>
        <div>
          <h1>{t.title}</h1>
          <p className="level">
            {index + 1}/{levels.length} <span>{t.names[index]}</span>
          </p>
        </div>
        <nav>
          <IconButton icon="hint" label={t.hint} onClick={onHint} disabled={won || hinted} />
          <IconButton icon={muted ? 'off' : 'on'} label={muted ? t.soundOn : t.soundOff} onClick={onMute} />
          <IconButton icon="sheets" label={t.sheets} onClick={onSheets} />
        </nav>
      </header>
      <footer>
        {won ? (
          <button className="next" onClick={onNext} autoFocus>
            {last ? t.see : t.next}
          </button>
        ) : (
          <p className="tip" key={index}>
            {showGesture && <i className="gesture" aria-hidden="true" />}
            {t.tips[levels[index].id]}
          </p>
        )}
      </footer>
      <p className="sr" role="status">
        {won ? `${t.sheet} ${index + 1}: ${t.done}` : ''}
      </p>
    </div>
  )
}

export function Prints({ index, progress, onPick, onClose }) {
  const dialog = useRef()
  useEffect(() => {
    dialog.current.showModal()
  }, [])
  const complete = levels.every((l) => progress[l.id])
  return (
    <dialog ref={dialog} className="prints" onClose={onClose} aria-labelledby="wall-title">
      <div className="head">
        <div>
          <h2 id="wall-title">{t.wall}</h2>
          <p>{complete ? t.allDone : t.wallText}</p>
        </div>
        <IconButton icon="close" label={t.close} onClick={() => dialog.current.close()} />
      </div>
      <ol>
        {levels.map((level, i) => (
          <li key={level.id}>
            <button className={progress[level.id] ? 'done' : ''} aria-current={i === index || undefined} onClick={() => onPick(i)}>
              <span className="sheet" dangerouslySetInnerHTML={{ __html: printSvg(level, progress[level.id]) }} />
              <span className="name">
                {i + 1}. {t.names[i]}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <a href="https://github.com/Tolexia/Reflect-Game" target="_blank" rel="noreferrer">
        {t.credits}
      </a>
    </dialog>
  )
}
