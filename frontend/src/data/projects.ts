// Projetos exibidos no site. Os textos ficam em locales/*/translation.json (projects.<key>).
export const projectKeys = ['sapo', 'plp', 'prp', 'cineReserve', 'crowdless', 'miniShell', 'fitTrack'] as const;

export type ProjectKey = (typeof projectKeys)[number];

/** Resolve o slug de /projects/:slug para a chave do projeto (sem diferenciar maiúsculas). */
export const findProjectKey = (slug: string | undefined): ProjectKey | undefined =>
    projectKeys.find((key) => key.toLowerCase() === slug?.toLowerCase());
