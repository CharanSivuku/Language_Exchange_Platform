import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import ProfileForm from "../components/ProfileForm";
import useAuthUser from "../hooks/useAuthUser";
import usePageTitle from "../hooks/usePageTitle";
import { updateUserProfile } from "../lib/api";
import { getErrorMessage } from "../lib/utils";

const ProfilePage = () => {
  usePageTitle("Profile");
  const { authUser } = useAuthUser();
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: updateUserProfile,
    onSuccess: () => {
      toast.success("Profile updated");
      queryClient.invalidateQueries({ queryKey: ["authUser"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="max-w-2xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Profile</h1>
        <p className="text-sm opacity-70">This is what other learners see on your card.</p>
      </div>
      <div className="card bg-base-200 border border-base-300">
        <div className="card-body">
          {/* key re-initialises the form after a successful save */}
          <ProfileForm
            key={authUser?.updatedAt}
            initialValues={authUser || {}}
            submitLabel="Save changes"
            isPending={isPending}
            onSubmit={mutate}
          />
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
