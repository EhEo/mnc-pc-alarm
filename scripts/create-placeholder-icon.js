/**
 * 개발용 임시 아이콘 생성 스크립트
 * npm install 후 node scripts/create-placeholder-icon.js 실행
 * 실제 배포 전 반드시 정식 아이콘으로 교체하세요
 */
const { createCanvas } = require('canvas')
const fs = require('fs')
const path = require('path')

function createIcon(size, color, outputPath) {
  const canvas = createCanvas(size, size)
  const ctx = canvas.getContext('2d')

  // 배경 원
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2)
  ctx.fill()

  // 시계 모양 (단순화)
  ctx.strokeStyle = 'white'
  ctx.lineWidth = size * 0.08
  ctx.beginPath()
  ctx.arc(size / 2, size / 2, size * 0.35, 0, Math.PI * 2)
  ctx.stroke()

  // 시침
  ctx.beginPath()
  ctx.moveTo(size / 2, size / 2)
  ctx.lineTo(size / 2, size * 0.2)
  ctx.stroke()

  const buffer = canvas.toBuffer('image/png')
  fs.writeFileSync(outputPath, buffer)
  console.log(`Created: ${outputPath}`)
}

const resourcesDir = path.join(__dirname, '../resources')
fs.mkdirSync(resourcesDir, { recursive: true })

// canvas 패키지가 없으면 안내 메시지 출력
try {
  createIcon(32, '#0078d4', path.join(resourcesDir, 'icon.png'))
  createIcon(32, '#999999', path.join(resourcesDir, 'icon-dnd.png'))
  console.log('\n아이콘 생성 완료. resources/ 폴더에서 확인하세요.')
  console.log('⚠️  배포 전 정식 아이콘(icon.ico, icon.png)으로 교체하세요.')
} catch (e) {
  console.log('canvas 패키지 없음. 수동으로 resources/icon.png 를 생성하세요.')
  console.log('또는: npm install canvas && node scripts/create-placeholder-icon.js')
}
