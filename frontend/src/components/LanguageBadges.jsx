import { LANGUAGE_TO_FLAG } from "../constants";
import { capitalize } from "../lib/utils";

export const LanguageFlag = ({ language }) => {
  const code = LANGUAGE_TO_FLAG[language?.toLowerCase()];
  if (!code) return null;
  return (
    <img
      src={`https://flagcdn.com/24x18/${code}.png`}
      alt=""
      className="h-3 w-4 rounded-sm object-cover"
    />
  );
};

// "Native: X · Learning: Y" badges shown on user cards.
const LanguageBadges = ({ user }) => (
  <div className="flex flex-wrap gap-1.5 text-xs">
    {user.nativeLanguage && (
      <span className="badge badge-ghost gap-1.5">
        <LanguageFlag language={user.nativeLanguage} />
        Native: {capitalize(user.nativeLanguage)}
      </span>
    )}
    {user.learningLanguage && (
      <span className="badge badge-outline gap-1.5">
        <LanguageFlag language={user.learningLanguage} />
        Learning: {capitalize(user.learningLanguage)}
      </span>
    )}
  </div>
);

export default LanguageBadges;
