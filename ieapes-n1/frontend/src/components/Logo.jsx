// Logo oficial IEAPES - recortado circular sin fondo blanco
export default function Logo({ size = 40, className = '', circle = true }) {
  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: circle ? '50%' : '16%',
        overflow: 'hidden',
        flexShrink: 0,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#1a3a6b',   // azul igual al fondo del logo
      }}
    >
      <img
        src="/logo.jpg"
        alt="Logo IEAPES"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          display: 'block',
        }}
        draggable={false}
      />
    </div>
  );
}
