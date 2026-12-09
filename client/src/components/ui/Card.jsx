export default function Card({ children, className = '', ...props }) {
  return (
    <div className={`bg-paper-50 border border-paper-300 rounded-lg ${className}`} {...props}>
      {children}
    </div>
  );
}
