/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/renderer/src/**/*.{js,ts,jsx,tsx}', './src/renderer/index.html'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Segoe UI Variable"', 'Pretendard', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        DEFAULT: '8px'
      },
      colors: {
        // opacity 수식어(/40 등)를 지원하려면 RGB 채널 함수 형태로 정의해야 함
        accent: ({ opacityValue }) =>
          opacityValue !== undefined
            ? `rgba(0, 120, 212, ${opacityValue})`
            : '#0078d4'
      }
    }
  },
  plugins: []
}
