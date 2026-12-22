export default function Stepper({ id, label, value, min, max, step = 1, bigStep, suffix, hint, onChange }) {
  const num = value === '' ? min : Number(value)
  const clamp = (v) => Math.min(max, Math.max(min, v))

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        <button
          type="button"
          aria-label={`${label} 줄이기`}
          disabled={num <= min}
          onClick={() => onChange(clamp(num - step))}
        >
          −
        </button>
        <div className="stepper-value">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            value={value}
            onChange={(e) => onChange(e.target.value === '' ? '' : Number(e.target.value))}
            onBlur={() => onChange(clamp(num))}
          />
          <span>{suffix}</span>
        </div>
        <button
          type="button"
          aria-label={`${label} 늘리기`}
          disabled={num >= max}
          onClick={() => onChange(clamp(num + step))}
        >
          +
        </button>
      </div>
      {bigStep && (
        <div className="stepper-quick">
          <button
            type="button"
            aria-label={`${label} ${bigStep}${suffix} 줄이기`}
            disabled={num <= min}
            onClick={() => onChange(clamp(num - bigStep))}
          >
            −{bigStep}
            {suffix}
          </button>
          <button
            type="button"
            aria-label={`${label} ${bigStep}${suffix} 늘리기`}
            disabled={num >= max}
            onClick={() => onChange(clamp(num + bigStep))}
          >
            +{bigStep}
            {suffix}
          </button>
        </div>
      )}
      {hint && <div className="hint">{hint}</div>}
    </div>
  )
}
