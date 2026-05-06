#!/usr/bin/env node
/**
 * 시계 모양 PNG 아이콘 생성기
 * Node.js 내장 zlib만 사용 (추가 패키지 없음)
 */
const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

// ── CRC32 ──────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256)
  for (let i = 0; i < 256; i++) {
    let c = i
    for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[i] = c
  }
  return t
})()

function crc32(buf) {
  let c = 0xffffffff
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const t = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])))
  return Buffer.concat([len, t, data, crcBuf])
}

function encodePNG(width, height, rgba) {
  // rgba: Uint8Array, RGBA row-major
  const rows = []
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 4)
    row[0] = 0 // filter: None
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4
      row[1 + x * 4]     = rgba[s]
      row[1 + x * 4 + 1] = rgba[s + 1]
      row[1 + x * 4 + 2] = rgba[s + 2]
      row[1 + x * 4 + 3] = rgba[s + 3]
    }
    rows.push(row)
  }
  const compressed = zlib.deflateSync(Buffer.concat(rows), { level: 9 })
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8; ihdr[9] = 6 // 8-bit RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ])
}

// ── 픽셀 그리기 유틸 ─────────────────────────────────────────
function blend(rgba, idx, r, g, b, a) {
  const aa = a / 255
  const ia = 1 - aa
  rgba[idx]     = Math.round(rgba[idx]     * ia + r * aa)
  rgba[idx + 1] = Math.round(rgba[idx + 1] * ia + g * aa)
  rgba[idx + 2] = Math.round(rgba[idx + 2] * ia + b * aa)
  rgba[idx + 3] = Math.min(255, rgba[idx + 3] + a)
}

function drawCircle(rgba, W, cx, cy, r, R, G, B, A = 255) {
  // 안티앨리어싱 원 그리기 (r: 반지름)
  for (let y = Math.floor(cy - r - 1); y <= Math.ceil(cy + r + 1); y++) {
    for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
      if (x < 0 || x >= W || y < 0 || y >= W) continue
      const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2)
      const edge = r - dist
      const alpha = Math.max(0, Math.min(1, edge + 0.5))
      if (alpha <= 0) continue
      blend(rgba, (y * W + x) * 4, R, G, B, Math.round(A * alpha))
    }
  }
}

function drawLine(rgba, W, x1, y1, x2, y2, thick, R, G, B) {
  const dx = x2 - x1, dy = y2 - y1
  const len = Math.sqrt(dx * dx + dy * dy)
  if (len === 0) return
  const steps = Math.ceil(len * 4)
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const px = x1 + dx * t, py = y1 + dy * t
    drawCircle(rgba, W, px, py, thick, R, G, B)
  }
}

// ── 시계 아이콘 생성 ──────────────────────────────────────────
function makeClockIcon(size, dnd = false) {
  const rgba = new Uint8Array(size * size * 4) // all transparent
  const cx = (size - 1) / 2
  const cy = (size - 1) / 2
  const outerR   = size / 2 - 1.5
  const borderW  = Math.max(2, outerR * 0.10)
  const faceR    = outerR - borderW

  // 테두리 (파란색 원)
  const [bR, bG, bB] = dnd ? [180, 60, 60] : [0, 120, 212]
  drawCircle(rgba, size, cx, cy, outerR, bR, bG, bB)

  // 시계 면 (흰색)
  drawCircle(rgba, size, cx, cy, faceR, 255, 255, 255)

  // 시침 방향: 10시 방향 (약 -120°)
  // 분침 방향: 12시 방향 (-90°)
  const minAngle = -Math.PI / 2
  const hrAngle  = -Math.PI / 2 - (Math.PI * 2 / 12) * 2 // 2칸 뒤 (10시)

  const handThick = Math.max(0.8, size / 64)
  const minLen    = faceR * 0.72
  const hrLen     = faceR * 0.50
  const dotR      = handThick * 1.6

  // 시침
  drawLine(rgba, size,
    cx, cy,
    cx + Math.cos(hrAngle) * hrLen,
    cy + Math.sin(hrAngle) * hrLen,
    handThick * 1.4, bR, bG, bB)

  // 분침
  drawLine(rgba, size,
    cx, cy,
    cx + Math.cos(minAngle) * minLen,
    cy + Math.sin(minAngle) * minLen,
    handThick, bR, bG, bB)

  // 중심 점
  drawCircle(rgba, size, cx, cy, dotR, bR, bG, bB)

  // 12시 눈금
  if (size >= 32) {
    const tickOuter = faceR * 0.94
    const tickInner = faceR * 0.78
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2
      const tw = i % 3 === 0 ? handThick * 0.9 : handThick * 0.5
      drawLine(rgba, size,
        cx + Math.cos(a) * tickInner, cy + Math.sin(a) * tickInner,
        cx + Math.cos(a) * tickOuter, cy + Math.sin(a) * tickOuter,
        tw, bR, bG, bB)
    }
  }

  return rgba
}

// ── 파일 저장 ─────────────────────────────────────────────────
const resourcesDir = path.join(__dirname, '../resources')

const sizes = [16, 32, 64, 256]
const mainSize = 256

// icon.png (256px — 앱/트레이용)
const iconData = makeClockIcon(mainSize, false)
fs.writeFileSync(
  path.join(resourcesDir, 'icon.png'),
  encodePNG(mainSize, mainSize, iconData)
)
console.log('✓ icon.png (256x256)')

// icon-dnd.png (빨간 시계)
const dndData = makeClockIcon(mainSize, true)
fs.writeFileSync(
  path.join(resourcesDir, 'icon-dnd.png'),
  encodePNG(mainSize, mainSize, dndData)
)
console.log('✓ icon-dnd.png (256x256)')

// 트레이용 소형 아이콘도 생성 (16px)
const tray16 = makeClockIcon(16, false)
fs.writeFileSync(
  path.join(resourcesDir, 'icon-16.png'),
  encodePNG(16, 16, tray16)
)
console.log('✓ icon-16.png (16x16)')

const trayDnd16 = makeClockIcon(16, true)
fs.writeFileSync(
  path.join(resourcesDir, 'icon-dnd-16.png'),
  encodePNG(16, 16, trayDnd16)
)
console.log('✓ icon-dnd-16.png (16x16)')

console.log('아이콘 생성 완료!')
