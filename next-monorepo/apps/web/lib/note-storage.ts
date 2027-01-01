import "server-only"
import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  S3Client,
} from "@aws-sdk/client-s3"

const env = process.env
// Vercel has its own AWS runtime variables. Keep Neon's storage credentials separate.
export const storage = new S3Client({
  forcePathStyle: true,
  region: env.LOT_AWS_REGION ?? env.AWS_REGION,
  endpoint: env.LOT_AWS_ENDPOINT_URL_S3 ?? env.AWS_ENDPOINT_URL_S3,
  credentials: {
    accessKeyId: env.LOT_AWS_ACCESS_KEY_ID ?? env.AWS_ACCESS_KEY_ID!,
    secretAccessKey:
      env.LOT_AWS_SECRET_ACCESS_KEY ?? env.AWS_SECRET_ACCESS_KEY!,
  },
})
export const noteFolder = (owner: string) => "visits/" + owner + "/"

export async function deleteNotes(owner: string) {
  for (;;) {
    const { Contents, IsTruncated } = await storage.send(
      new ListObjectsV2Command({ Bucket: "uploads", Prefix: noteFolder(owner) })
    )
    const files = (Contents ?? []).flatMap((f) =>
      f.Key ? [{ Key: f.Key }] : []
    )
    if (!files.length) return
    const { Errors } = await storage.send(
      new DeleteObjectsCommand({
        Bucket: "uploads",
        Delete: { Objects: files },
      })
    )
    if (Errors?.length) throw new Error("Note export deletion failed")
    if (!IsTruncated) return
  }
}
