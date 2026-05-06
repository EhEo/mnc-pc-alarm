#!/usr/bin/env node
// ELECTRON_RUN_AS_NODE를 환경에서 완전히 제거 후 electron-vite dev 실행
// (Claude Code 등 Electron 기반 IDE에서 실행 시 필요)
const { spawn } = require('child_process')
const env = { ...process.env }
delete env.ELECTRON_RUN_AS_NODE

const ps = spawn('node', ['node_modules/electron-vite/dist/cli.cjs', 'dev'], {
  stdio: 'inherit',
  env,
  shell: false
})
ps.on('close', (code) => process.exit(code ?? 0))
