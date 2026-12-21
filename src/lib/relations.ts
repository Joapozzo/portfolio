interface Relations {
  projects: { slug: string; stack: string[] }[];
  skills: { id: string }[];
  experience: { id: string; projectSlugs: string[] }[];
}

/** Devuelve un mensaje por cada referencia rota o slug repetido. */
export function findRelationErrors({ projects, skills, experience }: Relations): string[] {
  const skillIds = new Set(skills.map((skill) => skill.id));
  const slugs = new Set<string>();
  const errors: string[] = [];

  for (const project of projects) {
    if (slugs.has(project.slug)) errors.push(`El slug "${project.slug}" está repetido`);
    slugs.add(project.slug);
    for (const id of project.stack) {
      if (!skillIds.has(id)) errors.push(`${project.slug}: el skill "${id}" no existe`);
    }
  }

  for (const job of experience) {
    for (const slug of job.projectSlugs) {
      if (!slugs.has(slug)) errors.push(`${job.id}: el proyecto "${slug}" no existe`);
    }
  }

  return errors;
}
