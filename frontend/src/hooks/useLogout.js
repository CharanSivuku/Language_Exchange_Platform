import { useMutation, useQueryClient } from "@tanstack/react-query";
import { logout } from "../lib/api";

const useLogout = () => {
  const queryClient = useQueryClient();

  const { mutate: logoutMutation, isPending } = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // Setting authUser to null makes App redirect to /login.
      queryClient.setQueryData(["authUser"], null);
      // Drop cached data from the previous session (but keep the authUser entry App is observing).
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== "authUser" });
    },
  });

  return { logoutMutation, isPending };
};

export default useLogout;
