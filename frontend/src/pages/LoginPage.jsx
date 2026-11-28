import { useState } from "react";
import { Link } from "react-router";
import AuthLayout from "../components/AuthLayout";
import useLogin from "../hooks/useLogin";
import usePageTitle from "../hooks/usePageTitle";
import { getErrorMessage } from "../lib/utils";

const LoginPage = () => {
  usePageTitle("Log in");
  const [form, setForm] = useState({ email: "", password: "" });
  const { isPending, error, loginMutation } = useLogin();

  const handleSubmit = (e) => {
    e.preventDefault();
    loginMutation(form);
  };

  return (
    <AuthLayout title="Log in" subtitle="Welcome back. Log in to continue practicing.">
      {error && <div className="alert alert-error text-sm mb-4">{getErrorMessage(error)}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="form-control">
          <span className="label-text mb-1">Email</span>
          <input
            type="email"
            className="input input-bordered w-full"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoComplete="email"
            required
          />
        </label>

        <label className="form-control">
          <span className="label-text mb-1">Password</span>
          <input
            type="password"
            className="input input-bordered w-full"
            placeholder="Your password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="current-password"
            required
          />
        </label>

        <button type="submit" className="btn btn-primary w-full" disabled={isPending}>
          {isPending && <span className="loading loading-spinner loading-sm" />}
          Log in
        </button>
      </form>

      <p className="text-sm text-center mt-6 opacity-80">
        Don&apos;t have an account?{" "}
        <Link to="/signup" className="link link-primary">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
};

export default LoginPage;
