import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import siteJson from '@/content/site.json';
import projectsJson from '@/content/projects.json';
import experienceJson from '@/content/experience.json';
import educationJson from '@/content/education.json';
import skillsJson from '@/content/skills.json';
import { siteSchema } from '@/content/schemas';
import { findRelationErrors } from './relations';

export type Project = CollectionEntry<'projects'>['data'];
export type Chapter = CollectionEntry<'cases'>['data']['chapters'][number];
export type Visual = NonNullable<Chapter['visual']>;
export type Skill = CollectionEntry<'skills'>['data'];

export const site = siteSchema.parse(siteJson);

const relationErrors = findRelationErrors({
  projects: projectsJson,
  skills: skillsJson,
  experience: experienceJson,
});
if (relationErrors.length > 0) {
  throw new Error(`Contenido inválido:\n- ${relationErrors.join('\n- ')}`);
}

/** getCollection no garantiza el orden: se respeta el del archivo JSON. */
function inFileOrder<T extends { id: string }>(entries: T[], ids: string[]): T[] {
  return entries.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

export async function getProfile() {
  const entry = await getEntry('profile', 'main');
  if (!entry) throw new Error('Falta la entrada "main" en src/content/profile.json');
  return entry.data;
}

export async function getProjects() {
  const entries = await getCollection('projects');
  const ids = projectsJson.map((project) => project.slug);
  return inFileOrder(entries, ids).map((entry) => entry.data);
}

export async function getChapters(slug: string) {
  return (await getEntry('cases', slug))?.data.chapters ?? [];
}

export async function getExperience() {
  const entries = await getCollection('experience');
  const ids = experienceJson.map((job) => job.id);
  return inFileOrder(entries, ids).map((entry) => entry.data);
}

export async function getEducation() {
  const entries = await getCollection('education');
  const ids = educationJson.map((item) => item.id);
  return inFileOrder(entries, ids).map((entry) => entry.data);
}

export async function getSkills() {
  const entries = await getCollection('skills');
  const ids = skillsJson.map((skill) => skill.id);
  return inFileOrder(entries, ids).map((entry) => entry.data);
}

export async function getSkillNames(ids: string[]) {
  const names = new Map((await getSkills()).map((skill) => [skill.id, skill.name]));
  return ids.map((id) => names.get(id) ?? id);
}
