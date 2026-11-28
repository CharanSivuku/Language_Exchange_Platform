import { MessageSquareIcon, UsersIcon, VideoIcon } from "lucide-react";
import Logo from "./Logo";
import ThemeSelector from "./ThemeSelector";

const FEATURES = [
  { icon: UsersIcon, text: "Find partners who speak the language you are learning" },
  { icon: MessageSquareIcon, text: "Chat in real time with typing indicators and reactions" },
  { icon: VideoIcon, text: "1-on-1 and group video calls with screen sharing" },
];

// Two-column layout used by the login and signup pages.
const AuthLayout = ({ title, subtitle, children }) => (
  <div className="min-h-screen bg-base-100 flex flex-col">
    <header className="flex items-center justify-between px-6 h-16">
      <Logo />
      <ThemeSelector />
    </header>

    <div className="flex-1 flex items-center justify-center px-4 pb-12">
      <div className="w-full max-w-4xl grid lg:grid-cols-2 rounded-box border border-base-300 bg-base-200 overflow-hidden">
        <div className="p-8 sm:p-10">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm opacity-70 mt-1 mb-6">{subtitle}</p>
          {children}
        </div>

        <div className="hidden lg:flex flex-col justify-center gap-6 p-10 bg-base-300/40 border-l border-base-300">
          <div>
            <h2 className="text-lg font-semibold">Practice languages with native speakers</h2>
            <p className="text-sm opacity-70 mt-1">
              Teach your native language and learn a new one through conversation.
            </p>
          </div>
          <ul className="space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-start gap-3 text-sm">
                <span className="size-8 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Icon className="size-4" />
                </span>
                <span className="pt-1.5">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  </div>
);

export default AuthLayout;
