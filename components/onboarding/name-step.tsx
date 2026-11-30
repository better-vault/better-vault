import { Camera01Icon } from "@hugeicons/core-free-icons";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Icon } from "@/components/icon";
import { initials, updateProfile, useProfile } from "@/lib/db/profile";
import { avatarFromFile } from "@/lib/profile/avatar";
import { cn } from "@/lib/utils";

/** The question over the vault's door; on phones, the picture too. */
export function NameStep({ name }: { name: string }) {
  const { t } = useTranslation("common");
  return (
    <div className="flex items-start justify-between gap-4 px-6 pt-[6vh] sm:justify-center">
      <h1 className="onboarding-title text-[2.75rem] sm:text-6xl">{t("onboarding.name.title")}</h1>
      <Picture className="flex flex-col items-center gap-1.5 sm:hidden">
        <span className="flex size-13 items-center justify-center overflow-hidden rounded-2xl bg-pad font-pixel text-2xl text-on-pad">
          <Face name={name} />
        </span>
        <span className="text-sm">{t("onboarding.name.picture")}</span>
      </Picture>
    </div>
  );
}

/** What is drawn on the vault's wall: the sign to write on, and the framed picture. */
function Sign({
  name,
  onName,
  onDone,
}: {
  name: string;
  onName: (name: string) => void;
  onDone: () => void;
}) {
  const { t } = useTranslation("common");
  return (
    <>
      <input
        autoFocus
        autoComplete="name"
        spellCheck={false}
        maxLength={24}
        value={name}
        placeholder={t("onboarding.name.placeholder")}
        aria-label={t("onboarding.name.label")}
        onChange={(event) => onName(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && onDone()}
        className="onboarding-sign"
      />
      <Picture className="onboarding-frame hidden sm:block">
        <span className="flex size-full items-center justify-center overflow-hidden font-pixel text-[4cqw] text-on-pad">
          <Face name={name} />
        </span>
        <span className="absolute top-full left-1/2 mt-[1.6cqw] -translate-x-1/2 text-base font-medium whitespace-nowrap">
          {t("onboarding.name.picture")}
        </span>
      </Picture>
    </>
  );
}

NameStep.Sign = Sign;

function Face({ name }: { name: string }) {
  const profile = useProfile();
  if (profile?.avatar)
    return <img src={profile.avatar} alt="" className="size-full object-cover" />;
  const letters = initials(name);
  return letters ? <>{letters}</> : <Icon icon={Camera01Icon} size={24} />;
}

/** A button that asks for a picture. */
function Picture({ className, children }: { className?: string; children: React.ReactNode }) {
  const { t } = useTranslation("common");
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label={t("onboarding.name.picture")}
        onClick={() => input.current?.click()}
        className={cn(
          "cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-bird-cyan",
          className,
        )}
      >
        {children}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file)
            void avatarFromFile(file)
              .then((avatar) => updateProfile({ avatar }))
              .catch(() => toast.error(t("onboarding.name.pictureFailed")));
        }}
      />
    </>
  );
}
