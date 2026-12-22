import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import {
  createCaseSchema,
  createProfileSchema,
  createProjectSchema,
  educationSchema,
  experienceSchema,
  skillSchema,
} from './content/schemas';

const profile = defineCollection({
  loader: file('src/content/profile.json'),
  schema: ({ image }) => createProfileSchema(image()),
});

const experience = defineCollection({
  loader: file('src/content/experience.json'),
  schema: experienceSchema,
});

const education = defineCollection({
  loader: file('src/content/education.json'),
  schema: educationSchema,
});

const skills = defineCollection({
  loader: file('src/content/skills.json'),
  schema: skillSchema,
});

const projects = defineCollection({
  loader: file('src/content/projects.json', {
    parser: (raw) => {
      const list = JSON.parse(raw) as { slug: string }[];
      return Object.fromEntries(list.map((project) => [project.slug, project]));
    },
  }),
  schema: ({ image }) => createProjectSchema(image()),
});

const cases = defineCollection({
  loader: glob({ base: 'src/content/cases', pattern: '*.json' }),
  schema: ({ image }) => createCaseSchema(image()),
});

export const collections = { profile, experience, education, skills, projects, cases };
