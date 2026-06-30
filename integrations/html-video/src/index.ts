import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { z } from "zod";

export const HtmlVideoSceneSchema = z.object({
  id: z.string().min(1),
  durationMs: z.number().int().positive().default(5000),
  html: z.string().min(1),
  voiceoverText: z.string().optional(),
  caption: z.string().optional(),
});

export const HtmlVideoRenderJobSchema = z.object({
  jobId: z.string().min(1),
  title: z.string().min(1),
  aspectRatio: z.enum(["9:16", "1:1", "16:9"]).default("9:16"),
  width: z.number().int().positive().default(1080),
  height: z.number().int().positive().default(1920),
  fps: z.number().int().positive().default(30),
  scenes: z.array(HtmlVideoSceneSchema).min(1),
  voiceoverUrl: z.string().url().optional(),
  outputPath: z.string().min(1),
});

export type HtmlVideoRenderJob = z.infer<typeof HtmlVideoRenderJobSchema>;

export async function writeStoryboard(job: HtmlVideoRenderJob, workspaceDir: string) {
  const parsedJob = HtmlVideoRenderJobSchema.parse(job);
  const storyboardPath = join(resolve(workspaceDir), `${parsedJob.jobId}.storyboard.json`);
  await mkdir(dirname(storyboardPath), { recursive: true });
  await writeFile(storyboardPath, JSON.stringify(parsedJob, null, 2));
  return storyboardPath;
}

export async function renderWithHtmlVideo(job: HtmlVideoRenderJob, workspaceDir: string) {
  const storyboardPath = await writeStoryboard(job, workspaceDir);
  const cliBin = process.env.HTML_VIDEO_CLI_BIN ?? "html-video";
  const args = ["render", "--input", storyboardPath, "--output", job.outputPath];

  await new Promise<void>((resolvePromise, reject) => {
    const child = spawn(cliBin, args, {
      env: process.env,
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolvePromise();
        return;
      }

      reject(new Error(`html-video render failed with exit code ${code}`));
    });
  });

  return {
    jobId: job.jobId,
    outputPath: job.outputPath,
    storyboardPath,
  };
}
