import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
export const collections = {
  lessons: defineCollection({ loader: glob({ pattern: '**/*.mdx', base: './src/content/lessons' }), schema: z.object({ title: z.string(), description: z.string() }) }),
  /** Pages to look things up in, outside the courses. `from`: the lessons ("course/lesson") that link to them. */
  dives: defineCollection({ loader: glob({ pattern: '**/*.mdx', base: './src/content/dives' }), schema: z.object({ title: z.string(), description: z.string(), topic: z.string(), from: z.array(z.string()).min(1) }) }),
};
