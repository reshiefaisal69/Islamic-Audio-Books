import { createAzureProvider } from "./providers/azure";
import { edgeProvider } from "./providers/edge";
import { createGoogleProvider } from "./providers/google";
import { mockProvider } from "./providers/mock";
import type { ProviderId, TtsProvider } from "./types";

type Env = Record<string, string | undefined>;

/**
 * Picks the voice service from environment variables.
 * TTS_PROVIDER wins; otherwise the first service with a key, otherwise the free Edge voices.
 */
export function resolveProvider(env: Env = process.env): TtsProvider {
  const wanted = (env.TTS_PROVIDER?.trim().toLowerCase() || "") as ProviderId | "";
  const azureKey = env.AZURE_SPEECH_KEY?.trim();
  const googleKey = env.GOOGLE_TTS_API_KEY?.trim();
  const region = env.AZURE_SPEECH_REGION?.trim() || "centralindia";

  switch (wanted) {
    case "azure":
      if (!azureKey) throw new Error("TTS_PROVIDER is azure but AZURE_SPEECH_KEY is empty.");
      return createAzureProvider(azureKey, region);
    case "google":
      if (!googleKey) throw new Error("TTS_PROVIDER is google but GOOGLE_TTS_API_KEY is empty.");
      return createGoogleProvider(googleKey);
    case "mock":
      return mockProvider;
    case "edge":
      return edgeProvider;
    case "":
      if (azureKey) return createAzureProvider(azureKey, region);
      if (googleKey) return createGoogleProvider(googleKey);
      return edgeProvider;
    default:
      throw new Error(`Unknown TTS_PROVIDER "${wanted}". Use edge, azure, google or mock.`);
  }
}
