import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Logo from "../components/Logo";
import ProfileForm from "../components/ProfileForm";
import useAuthUser from "../hooks/useAuthUser";
import usePageTitle from "../hooks/usePageTitle";
import { completeOnboarding } from "../lib/api";
import { getErrorMessage } from "../lib/utils";

const OnboardingPage = () => {
  usePageTitle("Set up your profile");
  const { authUser } = useAuthUser();
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: completeOnboarding,
    onSuccess: () => {
      toast.success("Profile created");
      queryClient.invalidateQueries({ queryKey: ["authUser"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="min-h-screen bg-base-100 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <Logo />
        <div className="card bg-base-200 border border-base-300">
          <div className="card-body">
            <h1 className="text-xl font-semibold">Set up your profile</h1>
            <p className="text-sm opacity-70 mb-2">
              Your languages are used to suggest partners and to match you in random calls.
            </p>
            <ProfileForm initialValues={authUser || {}} submitLabel="Continue" isPending={isPending} onSubmit={mutate} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingPage;
