// Speed on a virtual flat road from power, because a trainer's own speed in ERG mode mostly
// shows the gear. Kinetic energy grows by the rider's work and shrinks by the resistances.
export const DEFAULT_WEIGHT_KG = 75;

const BIKE_KG = 8;
const GRAVITY = 9.81;
const ROLLING_RESISTANCE = 0.004;
/** Half the air density times the drag area of a rider on the hoods (0.32 m²). */
const DRAG = 0.5 * 1.225 * 0.32;
const STEPS_PER_SECOND = 10;

/** Speed in km/h one second later. */
export function nextSpeedKmh(speedKmh: number, powerW: number, riderKg: number): number {
  const mass = riderKg + BIKE_KG;
  const rolling = ROLLING_RESISTANCE * mass * GRAVITY;
  let v = speedKmh / 3.6;
  for (let i = 0; i < STEPS_PER_SECOND; i++) {
    const net = powerW - (rolling + DRAG * v * v) * v;
    const energy = (mass * v * v) / 2 + net / STEPS_PER_SECOND;
    v = Math.sqrt(Math.max(0, (2 * energy) / mass));
  }
  return v * 3.6;
}
