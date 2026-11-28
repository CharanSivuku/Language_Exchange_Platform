import { useState } from "react";
import { ShuffleIcon } from "lucide-react";
import UserAvatar from "./UserAvatar";
import { AVATAR_STYLES, LANGUAGES } from "../constants";
import { dicebearUrl, randomSeed } from "../lib/utils";

const PRESET_SEEDS = ["Liam", "Sophia", "Kenji", "Maria", "Amara", "Lucas"];

// Shared by onboarding and the profile page.
const ProfileForm = ({ initialValues, submitLabel, isPending, onSubmit }) => {
  const [form, setForm] = useState({
    fullName: initialValues.fullName || "",
    bio: initialValues.bio || "",
    nativeLanguage: initialValues.nativeLanguage || "",
    learningLanguage: initialValues.learningLanguage || "",
    location: initialValues.location || "",
    profilePic: initialValues.profilePic || dicebearUrl("avataaars", PRESET_SEEDS[0]),
  });
  const [style, setStyle] = useState(AVATAR_STYLES[0].value);
  const [error, setError] = useState("");

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (form.nativeLanguage === form.learningLanguage) {
      setError("Native and learning language must be different.");
      return;
    }
    setError("");
    onSubmit(form);
  };

  const presets = PRESET_SEEDS.map((seed) => dicebearUrl(style, seed));

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Avatar */}
      <section className="space-y-3">
        <div className="flex items-center gap-4">
          <UserAvatar user={form} size="xl" showStatus={false} />
          <div className="space-y-2">
            <select
              className="select select-bordered select-sm"
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              aria-label="Avatar style"
            >
              {AVATAR_STYLES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn-sm btn-outline gap-2 w-full"
              onClick={() => setForm({ ...form, profilePic: dicebearUrl(style, randomSeed()) })}
            >
              <ShuffleIcon className="size-4" />
              Random
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => setForm({ ...form, profilePic: url })}
              className={`rounded-full ring-2 ${form.profilePic === url ? "ring-primary" : "ring-transparent"}`}
            >
              <img src={url} alt="avatar option" className="size-11 rounded-full bg-base-300" />
            </button>
          ))}
        </div>
      </section>

      {/* Details */}
      <section className="grid gap-4 sm:grid-cols-2">
        <label className="form-control sm:col-span-2">
          <span className="label-text mb-1">Full name</span>
          <input className="input input-bordered" value={form.fullName} onChange={update("fullName")} required />
        </label>

        <label className="form-control">
          <span className="label-text mb-1">Native language</span>
          <select
            className="select select-bordered"
            value={form.nativeLanguage}
            onChange={update("nativeLanguage")}
            required
          >
            <option value="" disabled>
              Select language
            </option>
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang.toLowerCase()}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <label className="form-control">
          <span className="label-text mb-1">Learning language</span>
          <select
            className="select select-bordered"
            value={form.learningLanguage}
            onChange={update("learningLanguage")}
            required
          >
            <option value="" disabled>
              Select language
            </option>
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang.toLowerCase()}>
                {lang}
              </option>
            ))}
          </select>
        </label>

        <label className="form-control sm:col-span-2">
          <span className="label-text mb-1">Location</span>
          <input
            className="input input-bordered"
            placeholder="City, Country"
            value={form.location}
            onChange={update("location")}
            required
          />
        </label>

        <label className="form-control sm:col-span-2">
          <span className="label-text mb-1">Bio</span>
          <textarea
            className="textarea textarea-bordered h-24"
            placeholder="A few lines about yourself and what you like to talk about"
            value={form.bio}
            onChange={update("bio")}
            required
          />
        </label>
      </section>

      {error && <div className="alert alert-error text-sm">{error}</div>}

      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={isPending}>
        {isPending && <span className="loading loading-spinner loading-sm" />}
        {submitLabel}
      </button>
    </form>
  );
};

export default ProfileForm;
