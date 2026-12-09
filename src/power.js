export const MAX_POWER_RADIUS = 5.5;
const SPOT_PRESENCE = 3.05;
const DORMANT_AFTER = 11.7;
const clamp01 = n => Math.max(0, Math.min(1, n));
const approach = (x, target, dt, response) => target + (x - target) * Math.exp(-dt / response);

/**
 * Each house gets a local wake time, and each window has its own wake order
 * and bedtime. A fading house can be renewed without popping between states.
 */
export function createPowerGrid(houses, fixtures) {
  let previous = 0;
  const zones = [0, 0, 0];
  const zoneWeights = [0, 0, 0];
  const glow = new Float32Array(fixtures.length);
  const circuits = houses.map(h => ({ ...h, start: Infinity, lastCloud: -Infinity, light: 0, count: 0, energy: 0 }));
  for (const f of fixtures) {
    // The upper floors come on slightly later; some rooms stay up much later.
    f.delay = 0.12 + f.floor * .16 + Math.pow(f.seed, 2) * 1.65;
    f.bedtime = 2.65 + Math.pow((f.seed * 3.19) % 1, 2.15) * 6.70 + f.floor * .23;
    if (f.seed < .065) f.bedtime += 1.7;
  }

  function strike({ x, z }, now, energy = 1) {
    energy = clamp01(energy);
    const radius = 2.45 + (MAX_POWER_RADIUS - 2.45) * energy;
    for (const c of circuits) {
      const distance = Math.abs(c.x - x) + .13 * Math.abs(c.z - z);
      if (distance > radius) continue;
      const wakeAt = now + .12 + distance * .17 + c.seed * .36;
      c.start = now - c.lastCloud > DORMANT_AFTER ? wakeAt : Math.min(c.start, wakeAt);
      c.energy = now - c.lastCloud > DORMANT_AFTER ? energy : Math.max(c.energy, energy);
      c.lastCloud = now;
    }
  }

  function update(now, cloudX) {
    const dt = Math.max(0, now - previous);
    previous = now;
    zones.fill(0);
    zoneWeights.fill(0);
    for (const c of circuits) {
      if (now - c.lastCloud < DORMANT_AFTER && Math.abs(c.x - cloudX) < SPOT_PRESENCE) {
        c.lastCloud = now;
      }
      c.light = 0;
      c.count = 0;
    }
    for (let i = 0; i < fixtures.length; i++) {
      const f = fixtures[i];
      const c = circuits[f.house];
      const on = now >= c.start + f.delay && now < c.lastCloud + f.bedtime * (.66 + .34 * c.energy);
      glow[i] = approach(glow[i], on ? 1 : 0, dt, on ? .32 + f.seed * .14 : .54 + f.seed * .50);
      if (glow[i] < .001) glow[i] = 0;
      c.light += glow[i];
      c.count++;
    }
    for (const c of circuits) {
      if (!c.count) continue;
      c.light /= c.count;
      zones[c.zone] += c.light * c.count;
      zoneWeights[c.zone] += c.count;
    }
    for (let i = 0; i < zones.length; i++) zones[i] /= Math.max(1, zoneWeights[i]);
  }

  function reset(now = 0) {
    previous = now;
    glow.fill(0);
    zones.fill(0);
    for (const c of circuits) {
      c.start = Infinity;
      c.lastCloud = -Infinity;
      c.energy = 0;
      c.light = 0;
    }
  }

  return { strike, update, reset, glow, circuits, zones };
}
