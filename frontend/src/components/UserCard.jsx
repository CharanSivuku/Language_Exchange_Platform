import { MapPinIcon } from "lucide-react";
import UserAvatar from "./UserAvatar";
import LanguageBadges from "./LanguageBadges";

// Card for a learner. `actions` is rendered at the bottom (connect / chat / call buttons).
const UserCard = ({ user, actions, note }) => (
  <div className="card bg-base-200 border border-base-300">
    <div className="card-body p-5 gap-3">
      <div className="flex items-center gap-3">
        <UserAvatar user={user} size="lg" />
        <div className="min-w-0">
          <h3 className="font-semibold truncate">{user.fullName}</h3>
          {user.location && (
            <p className="text-xs opacity-60 flex items-center gap-1 truncate">
              <MapPinIcon className="size-3" />
              {user.location}
            </p>
          )}
        </div>
        {note && <span className="badge badge-primary badge-sm ml-auto shrink-0">{note}</span>}
      </div>

      <LanguageBadges user={user} />

      {user.bio && <p className="text-sm opacity-75 line-clamp-2">{user.bio}</p>}

      {actions && <div className="card-actions mt-auto pt-1">{actions}</div>}
    </div>
  </div>
);

export default UserCard;
