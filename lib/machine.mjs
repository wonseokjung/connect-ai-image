// "당신의 컴퓨터는?" What this computer has for drawing: OS, chip or graphics card, memory, free disk.
// Read-only: runs system_profiler (Mac) or nvidia-smi / rocm-smi if they exist. Sends nothing anywhere.
import fs from 'node:fs';
import os from 'node:os';
import {spawnSync} from 'node:child_process';

const sh = (cmd, args, timeout = 8000) => { try { const r = spawnSync(cmd, args, {encoding: 'utf8', timeout, windowsHide: true}); return r.status === 0 ? r.stdout : ''; } catch { return ''; } };
const GB = 2 ** 30;

export function machine({home = os.homedir()} = {}) {
  const m = {os: `${os.type()} ${os.release()}`, platform: process.platform, arch: process.arch, cpu: os.cpus()?.[0]?.model?.trim() || 'unknown', cores: os.cpus()?.length || 0, ramGB: Math.round(os.totalmem() / GB), gpu: null, kind: 'cpu', vramGB: 0};
  try { const s = fs.statfsSync(home); m.freeDiskGB = Math.round((s.bavail * s.bsize) / GB); } catch { m.freeDiskGB = null; }
  if (process.platform === 'darwin') {
    m.os = 'macOS ' + (sh('sw_vers', ['-productVersion']).trim() || os.release());
    if (process.arch === 'arm64') {
      const chip = sh('sysctl', ['-n', 'machdep.cpu.brand_string']).trim() || m.cpu;
      let cores = null;
      try { const j = JSON.parse(sh('system_profiler', ['SPDisplaysDataType', '-json'], 15000) || '{}'); cores = j.SPDisplaysDataType?.[0]?.sppci_cores || null; } catch {}
      m.gpu = `${chip}${cores ? `, ${cores}-core GPU` : ''}`;
      m.kind = 'apple';
      // unified memory: the GPU shares the RAM. Leave room for macOS and your apps.
      m.vramGB = Math.round(m.ramGB * 0.7);
    }
  } else {
    const nv = sh('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits']);
    if (nv.trim()) {
      const [name, mem] = nv.trim().split('\n')[0].split(',').map((s) => s.trim());
      Object.assign(m, {gpu: name, kind: 'nvidia', vramGB: Math.round(Number(mem) / 1024)});
    } else {
      const amd = sh('rocm-smi', ['--showproductname', '--showmeminfo', 'vram', '--json']);
      if (amd.trim()) {
        try {
          const j = JSON.parse(amd); const c = Object.values(j)[0] || {};
          Object.assign(m, {gpu: c['Card series'] || c['Card SKU'] || 'AMD GPU', kind: 'amd', vramGB: Math.round(Number(c['VRAM Total Memory (B)'] || 0) / GB)});
        } catch {}
      }
    }
  }
  m.budgetGB = m.kind === 'cpu' ? Math.round(m.ramGB * 0.5) : m.vramGB;
  m.tier = m.kind === 'cpu' ? 'cpu' : m.budgetGB >= 40 ? 'large' : m.budgetGB >= 20 ? 'medium' : m.budgetGB >= 10 ? 'small' : 'tiny';
  return m;
}

export function describe(m) {
  const lines = [
    `${m.os} · ${m.arch}`,
    m.kind === 'apple' ? `${m.gpu} · ${m.ramGB} GB unified memory (about ${m.vramGB} GB for drawing)` : m.gpu ? `${m.gpu} · ${m.vramGB} GB VRAM · ${m.ramGB} GB RAM` : `${m.cpu} · no graphics card found · ${m.ramGB} GB RAM (drawing on the CPU is very slow)`,
    m.freeDiskGB != null ? `${m.freeDiskGB} GB free disk` : 'free disk unknown',
  ];
  return lines;
}
