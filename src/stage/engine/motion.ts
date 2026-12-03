export function spring(omega: number, initial = 0) {
  let position = initial, velocity = 0;
  return (target: number, dt: number) => {
    const offset = position - target, rate = velocity + omega * offset;
    const decay = Math.exp(-omega * dt);
    position = target + (offset + rate * dt) * decay;
    velocity = (velocity - omega * rate * dt) * decay;
    if (Math.abs(position-target)<.02 && Math.abs(velocity)<.08) { position = target; velocity = 0; }
    return position;
  };
}

export const unit = (value: number) => Math.min(1, Math.max(-1, value));
