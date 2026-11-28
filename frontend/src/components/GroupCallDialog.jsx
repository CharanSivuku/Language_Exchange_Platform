import { useState } from "react";
import UserAvatar from "./UserAvatar";

const MAX_INVITES = 7; // 8 people including the caller

// Lets the user pick partners to invite to a group video call.
const GroupCallDialog = ({ open, friends, isStarting, onStart, onClose }) => {
  const [selected, setSelected] = useState([]);

  if (!open) return null;

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const close = () => {
    setSelected([]);
    onClose();
  };

  return (
    <div className="modal modal-open" role="dialog">
      <div className="modal-box max-w-md">
        <h3 className="font-semibold text-lg">Start a group call</h3>
        <p className="text-sm opacity-70 mt-1">
          Select up to {MAX_INVITES} partners. They will get an invite to join.
        </p>

        <ul className="mt-4 max-h-72 overflow-y-auto divide-y divide-base-300">
          {friends.map((friend) => {
            const checked = selected.includes(friend._id);
            return (
              <li key={friend._id}>
                <label className="flex items-center gap-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="checkbox checkbox-primary checkbox-sm"
                    checked={checked}
                    disabled={!checked && selected.length >= MAX_INVITES}
                    onChange={() => toggle(friend._id)}
                  />
                  <UserAvatar user={friend} size="sm" />
                  <span className="text-sm">{friend.fullName}</span>
                </label>
              </li>
            );
          })}
        </ul>

        <div className="modal-action">
          <button className="btn btn-ghost btn-sm" onClick={close}>
            Cancel
          </button>
          <button
            className="btn btn-primary btn-sm"
            disabled={selected.length < 2 || isStarting}
            onClick={() => onStart(selected)}
          >
            {isStarting && <span className="loading loading-spinner loading-xs" />}
            Start call ({selected.length})
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={close} />
    </div>
  );
};

export default GroupCallDialog;
