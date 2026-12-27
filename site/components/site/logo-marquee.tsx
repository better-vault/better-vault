import { Grok02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { BrandLogo } from "./brand-logo";

const providers = [
  ["openai", "OpenAI"], ["claude", "Claude"], ["googlegemini", "Gemini"],
  ["openrouter", "OpenRouter"], ["vercel", "Vercel AI Gateway"], ["kimi", "Kimi"], ["deepseek", "DeepSeek"],
  ["opencode", "OpenCode"], ["ollama", "Ollama"], ["lmstudio", "LM Studio"],
  ["elevenlabs", "ElevenLabs"],
] as const;

const models = [
  ["mistralai", "Mistral"], ["meta", "Llama"], ["qwen", "Qwen"], ["grok", "Grok"],
  ["minimax", "MiniMax"], ["nvidia", "Nemotron"], ["perplexity", "Perplexity"],
  ["huggingface", "Hugging Face"], ["moonshotai", "Moonshot"],
] as const;

function LogoRow({ items, duplicate }: {
  items: readonly (readonly [string, string])[];
  duplicate?: boolean;
}) {
  return (
    <ul className={duplicate ? "logo-row logo-row-copy" : "logo-row"} aria-hidden={duplicate}>
      {items.map(([logo, label]) => (
        <li key={logo}>
          {logo === "grok" ? <HugeiconsIcon icon={Grok02Icon} size={36} aria-hidden="true" /> : <BrandLogo name={logo} />}
          {label}
        </li>
      ))}
    </ul>
  );
}

export function LogoMarquee() {
  return (
    <div className="logo-marquee" role="group" aria-label="Models and providers">
      {[providers, models].map((items, index) => (
        <div className="logo-track" key={index}>
          <LogoRow items={items} />
          <LogoRow items={items} duplicate />
        </div>
      ))}
    </div>
  );
}
