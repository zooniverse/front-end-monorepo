import { oneOfType, number, string } from 'prop-types'

function PolygonIcon({ className, color, size = 24 }) {
  const stroke = color || 'currentColor'
  return (
    <svg
      aria-hidden='true'
      className={className}
      fill='none'
      height={size}
      role='img'
      viewBox='0 0 16 12'
      width={size}
      xmlns='http://www.w3.org/2000/svg'
    >
      <path d='M2 9.9L5.9 1.9L14.1 3.4L11.4 10.1Z' fill={stroke} fillOpacity='0.2' stroke={stroke} />
      <circle cx='2' cy='9.9' r='1.37476' fill={stroke} stroke={stroke} />
      <circle cx='5.9' cy='1.9' r='1.37476' fill={stroke} stroke={stroke} />
      <circle cx='14.1' cy='3.4' r='1.37476' fill={stroke} stroke={stroke} />
      <circle cx='11.4' cy='10.1' r='1.37476' fill={stroke} stroke={stroke} />
    </svg>
  )
}

PolygonIcon.propTypes = {
  className: string,
  color: string,
  size: oneOfType([number, string])
}

export default PolygonIcon
