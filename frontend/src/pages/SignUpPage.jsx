import { useState } from "react";
import { Link } from "react-router";
import AuthLayout from "../components/AuthLayout";
import useSignUp from "../hooks/useSignUp";
import usePageTitle from "../hooks/usePageTitle";
import { getErrorMessage } from "../lib/utils";

const SignUpPage = () => {
  usePageTitle("Sign up");
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const { isPending, error, signupMutation } = useSignUp();

  const handleSubmit = (e) => {
    e.preventDefault();
    signupMutation(form);
  };

  return (
    <AuthLayout title="Create an account" subtitle="It takes a minute. You'll set up your languages next.">
      {error && <div className="alert alert-error text-sm mb-4">{getErrorMessage(error)}</div>}

      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="form-control">
          <span className="label-text mb-1">Full name</span>
          <input
            type="text"
            className="input input-bordered w-full"
            placeholder="Your name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            autoComplete="name"
            required
          />
        </label>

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
            placeholder="At least 6 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>

        <button type="submit" className="btn btn-primary w-full" disabled={isPending}>
          {isPending && <span className="loading loading-spinner loading-sm" />}
          Create account
        </button>
      </form>

      <p className="text-sm text-center mt-6 opacity-80">
        Already have an account?{" "}
        <Link to="/login" className="link link-primary">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
};

export default SignUpPage;
