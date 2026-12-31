interface Props { counts: number[]; allowed?: number[]; onPick(d: number): void }

export function NumberPad({ counts, allowed, onPick }: Props) {
  return (
    <div className="pad">
      {Array.from({ length: 9 }, (_, k) => k + 1).map((d) => {
        const done = counts[d] >= 9
        const disabled = done || (allowed ? !allowed.includes(d) : false)
        return (
          <button key={d} className={disabled ? 'done' : ''} disabled={disabled} onClick={() => onPick(d)}>
            {d}
            <small>{done ? '' : 9 - counts[d]}</small>
          </button>
        )
      })}
    </div>
  )
}
