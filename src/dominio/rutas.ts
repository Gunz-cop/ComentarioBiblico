export const rutasFijas = {
  inicio: "/",
  antiguo: "/antiguo-testamento/",
  nuevo: "/nuevo-testamento/",
  metodologia: "/metodologia/",
  fuentes: "/fuentes/",
  acercaDe: "/acerca-de/",
  noEncontrado: "/404.html",
} as const;

export const rutasBiblicas = {
  libro: (slug: string) => `/${slug}/`,
  capitulo: (slug: string, capitulo: number) => `/${slug}/${capitulo}/`,
  versiculo: (slug: string, capitulo: number, versiculo: number) =>
    `/${slug}/${capitulo}/${versiculo}/`,
  ancla: (slug: string, capitulo: number, versiculo: number) =>
    `/${slug}/${capitulo}/#v${versiculo}`,
};
