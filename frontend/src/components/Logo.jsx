import { MessagesSquareIcon } from "lucide-react";

const Logo = ({ className = "" }) => (
  <div className={`flex items-center gap-2 ${className}`}>
    <div className="size-8 rounded-lg bg-primary text-primary-content flex items-center justify-center">
      <MessagesSquareIcon className="size-4" />
    </div>
    <span className="text-lg font-semibold tracking-tight">Verba</span>
  </div>
);

export default Logo;
