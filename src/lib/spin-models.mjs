// Angular offsets in radians per microsecond for four equally weighted spin groups.
const echoOffsets = [-3, -1, 1, 3].map(n => n * Math.PI / 80);
export function echoPhases(time, withPulse) {
  const elapsed = withPulse && time >= 10 ? time - 20 : time;
  return echoOffsets.map(offset => offset * elapsed);
}
function transverseSignal(phases) {
  const x = phases.reduce((sum, phi) => sum + Math.cos(phi), 0);
  const y = phases.reduce((sum, phi) => sum + Math.sin(phi), 0);
  return 100 * Math.hypot(x, y) / phases.length;
}
// Values are ideal ensemble probabilities (%) except for the normalised CPP resistor model.
export function readings(id, setting) {
  const angle = setting * Math.PI / 180;
  const row = (label, value) => ({ label, value });
  const pair = (a, b, probability) => [row(a, probability * 100), row(b, (1 - probability) * 100)];
  switch (id) {
    case 'spin-transport': return [row('非局域信号 / 零间距外推值', 100 * Math.exp(-setting))];
    case 'measurement': return pair('沿测量轴 ↑', '沿测量轴 ↓', Math.cos(angle / 2) ** 2);
    case 'phase': return [row('沿 Z 测得 0', 50), row('沿 X 测得 +', 50 * (1 + Math.cos(angle)))];
    case 'entanglement': return [row('两端沿 Z 同号', 100), row('两端沿 X 同号', (100 + setting) / 2)];
    case 'quantum-dot': return pair('测得 |0⟩', '测得 |1⟩', Math.cos(Math.PI * setting / 100) ** 2);
    case 'magnetoresistance': return [row('平行排列 P', 2 * setting / (1 + setting)), row('反平行排列 AP', (1 + setting) / 2)];
    case 'spin-echo': return [row('自由演化信号', transverseSignal(echoPhases(setting, false))), row('回波序列信号', transverseSignal(echoPhases(setting, true)))];
    case 'tunneling': {
      const conductance = 1 + 0.25 * Math.cos(angle);
      return [row('相对电导 G/G₀', conductance), row('相对电阻 R/R₀', 1 / conductance)];
    }
    case 'density-matrix': return [row('测得 +x', (100 + setting) / 2), row('纯度', 50 * (1 + (setting / 100) ** 2))];
    case 'grover': return pair('读到目标 11', '读到其他结果', groverAmplitudes(setting)[3] ** 2);
    default: throw new Error(`Unknown demo: ${id}`);
  }
}

export function groverAmplitudes(rounds) {
  let amplitudes = [0.5, 0.5, 0.5, 0.5];
  for (let i = 0; i < rounds; i++) {
    amplitudes[3] *= -1;
    const mean = amplitudes.reduce((a, b) => a + b, 0) / 4;
    amplitudes = amplitudes.map(a => 2 * mean - a);
  }
  return amplitudes;
}
