import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { libraryStatus } from "@/lib/library/store";
import { MAX_AUDIO_BYTES } from "@/lib/library/validate";

export const runtime = "nodejs";

/**
 * Hands the browser a short-lived token to upload one MP3 straight to Vercel Blob,
 * so large audiobooks skip the 4.5 MB request limit of serverless functions.
 */
export async function POST(request: Request) {
  const status = libraryStatus();
  if (status.mode !== "blob" || !status.saving) {
    return Response.json({ error: "Saving new audiobooks is closed for now." }, { status: 403 });
  }
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!/^library\/audio\/[a-z0-9_-]{1,60}\.mp3$/.test(pathname)) throw new Error("Unexpected file name.");
        return {
          allowedContentTypes: ["audio/mpeg"],
          maximumSizeInBytes: MAX_AUDIO_BYTES,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
