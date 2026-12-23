import Icon from './Icon'
export default function Toast({ message }) {
  if (!message) return null
  return (
    <div className="toast">
      <Icon name="heart" size={18} />
      <span>{message}</span>
    </div>
  )
}
