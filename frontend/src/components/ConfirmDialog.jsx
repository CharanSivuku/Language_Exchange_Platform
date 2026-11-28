const ConfirmDialog = ({ open, title, message, confirmLabel = "Confirm", loading, onConfirm, onCancel }) => {
  if (!open) return null;

  return (
    <div className="modal modal-open" role="dialog">
      <div className="modal-box max-w-sm">
        <h3 className="font-semibold text-lg">{title}</h3>
        <p className="py-3 text-sm opacity-80">{message}</p>
        <div className="modal-action">
          <button className="btn btn-ghost btn-sm" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="btn btn-error btn-sm" onClick={onConfirm} disabled={loading}>
            {loading && <span className="loading loading-spinner loading-xs" />}
            {confirmLabel}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={loading ? undefined : onCancel} />
    </div>
  );
};

export default ConfirmDialog;
