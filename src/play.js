const limit = (n, min = 0, max = 1) => Math.max(min, Math.min(max, n));

export const FULL_CHARGE_SECONDS = 2.7;
export const MIN_HOLD_SECONDS = .12;
export const START_CLOUD_X = -8.55;
export const CHARGE_RATE = 1 / FULL_CHARGE_SECONDS;

export function chargeStep(charge, dt, steady) {
  return limit(charge + dt * (steady ? CHARGE_RATE : -.24));
}

export function strikeEnergy(charge, tapped = false) {
  return charge*wakeScale + baseSpark * (charge > 0 || tapped ? 1 : 0);
}
const baseSpark = .15, wakeScale = 1 - baseSpark;

export function targetFor(x, energy, collectors) {
  if (energy <= 0) return null;
  const reach = 1.86 + 1.84 * energy;
  let target = null, best = reach;
  for (const collector of collectors) {
    const distance = Math.abs(collector.tip.x - x);
    if (distance <= best) { best = distance; target = collector; }
  }
  return target;
}

const START = -8.95, END = 12.33;
const GATES = [START, -3.35, 5.41];
const NAMES = ['waitStation', 'waitMarket', 'waitBridge'];

export function createTramRoute() {
  let nextGate = 0;
  const result = {x: START, speed: 0, moving: false, arrived: false, status: NAMES[0]};

  function update(dt, zones) {
    const gate = GATES[nextGate];
    if (gate !== undefined && result.x >= gate - .002 && zones[nextGate] > .10) nextGate++;
    const stopAt = GATES[nextGate] ?? END;
    const remaining = Math.max(0, stopAt - result.x);
    const targetSpeed = Math.min(2.65, Math.sqrt(2 * 2.7 * remaining));
    result.speed += (targetSpeed - result.speed) * (1 - Math.exp(-dt * 5.0));
    result.x = Math.min(stopAt, result.x + result.speed * dt);
    if (remaining < .002) result.speed = 0;
    result.arrived = result.x >= END - .002;
    result.moving = result.speed > .037;
    result.status = result.arrived ? 'arrived'
      : result.moving ? ['goMarket', 'goBridge', 'goHarbor'][Math.max(0, nextGate - 1)]
        : NAMES[nextGate] ?? 'goHarbor';
    return result;
  }

  function reset() {
    nextGate = 0;
    Object.assign(result, {x: START, speed: 0, moving: false, arrived: false, status: NAMES[0]});
  }

  return {result, update, reset};
}

export const WEATHER = {
  rain: { rain: .42, haze: .15, wind: .46, swell: .60 },
  storm: { rain: 1, haze: .08, wind: 1, swell: 1 },
  fog: { rain: .17, haze: .9, wind: .27, swell: .43 },
};

/** Schedules occasional sky flashes only after a spell without input. */
export function createIdleLightning(random = Math.random) {
  let nextFlash = null;
  return function tick(time, enabled) {
    if (!enabled) {
      nextFlash = null;
      return false;
    }
    if (nextFlash === null) nextFlash = time + 3.6 + random() * 3.2;
    if (time < nextFlash) return false;
    nextFlash = time + 6.2 + random() * 6.1;
    return true;
  };
}
