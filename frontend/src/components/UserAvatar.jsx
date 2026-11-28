import { useIsOnline } from "../store/usePresenceStore";

const SIZES = { sm: "size-8", md: "size-10", lg: "size-12", xl: "size-24" };

// Avatar with a real online indicator (driven by socket presence).
const UserAvatar = ({ user, size = "md", showStatus = true }) => {
  const isOnline = useIsOnline(user?._id);

  return (
    <div className="relative shrink-0">
      <img
        src={user?.profilePic}
        alt={user?.fullName || "avatar"}
        className={`${SIZES[size]} rounded-full bg-base-300 object-cover`}
      />
      {showStatus && isOnline && (
        <span
          className="absolute bottom-0 right-0 size-3 rounded-full bg-success ring-2 ring-base-100"
          title="Online"
        />
      )}
    </div>
  );
};

export default UserAvatar;
