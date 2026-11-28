const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="card bg-base-200 border border-base-300">
    <div className="card-body items-center text-center py-10">
      {Icon && <Icon className="size-8 opacity-40" />}
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="text-sm opacity-70 max-w-sm">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  </div>
);

export default EmptyState;
