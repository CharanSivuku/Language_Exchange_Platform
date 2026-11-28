import { Link } from "react-router";
import { CheckIcon, InboxIcon, UserPlusIcon } from "lucide-react";

// Request button for a learner card: send / already sent / they already sent me one.
const ConnectButton = ({ isPending, isIncoming, isSending, onClick }) => {
  if (isIncoming) {
    return (
      <Link to="/notifications" className="btn btn-sm btn-outline w-full">
        <InboxIcon className="size-4" />
        Respond to request
      </Link>
    );
  }

  if (isPending) {
    return (
      <button className="btn btn-sm w-full" disabled>
        <CheckIcon className="size-4" />
        Request sent
      </button>
    );
  }

  return (
    <button className="btn btn-sm btn-primary w-full" onClick={onClick} disabled={isSending}>
      {isSending ? <span className="loading loading-spinner loading-xs" /> : <UserPlusIcon className="size-4" />}
      Send request
    </button>
  );
};

export default ConnectButton;
