export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: { 50:'#eef2ff', 100:'#e0e7ff', 200:'#c7d2fe', 300:'#a5b4fc', 400:'#818cf8', 500:'#6366f1', 600:'#1a3a6b', 700:'#152f58', 800:'#0f2040', 900:'#0a1428', DEFAULT:'#1a3a6b' },
        gold: { DEFAULT:'#c8a84b', light:'#f0d080', dark:'#8a6e20' },
      },
      animation: {
        'slide-up': 'slideUp 0.3s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'pulse-live': 'pulseLive 2s ease-in-out infinite',
      },
      keyframes: {
        slideUp: { from:{opacity:0,transform:'translateY(20px)'}, to:{opacity:1,transform:'translateY(0)'} },
        fadeIn: { from:{opacity:0}, to:{opacity:1} },
        pulseLive: { '0%,100%':{opacity:1}, '50%':{opacity:0.5} },
      }
    }
  },
  plugins: [],
}
