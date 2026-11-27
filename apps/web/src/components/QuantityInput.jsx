export default function QuantityInput({ value, onChange, step = 1, max }) {
  const set = (v) => {
    let n = Number.isFinite(v) ? Math.max(1, Math.floor(v)) : 1;
    if (max != null) n = Math.min(n, max);
    onChange(n);
  };
  return (
    <div className="qty">
      <button type="button" aria-label="Меньше" onClick={() => set(value - step)}>−</button>
      <input
        type="number"
        min="1"
        max={max}
        value={value}
        aria-label="Количество бутылок"
        onChange={(e) => set(parseInt(e.target.value, 10))}
      />
      <button type="button" aria-label="Больше" onClick={() => set(value + step)}>+</button>
    </div>
  );
}
