interface Props { counts: number[]; onPick(d: number): void }

export function NumberPad({ counts, onPick }: Props) {
  return (
    <div className="pad">
      {Array.from({ length: 9 }, (_, k) => k + 1).map((d) => {
        const done = counts[d] >= 9
        return (
          <button key={d} className={done ? 'done' : ''} onClick={() => onPick(d)}>
            {d}
            <small>{done ? '' : 9 - counts[d]}</small>
          </button>
        )
      })}
    </div>
  )
}
