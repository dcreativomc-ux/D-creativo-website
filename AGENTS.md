<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Reglas de Trabajo y Flujo — D-CREATIVO

1. **Solo en local (prohibido hacer commits o subir sin orden):** Todo el desarrollo y pruebas se quedan únicamente en local. **Nunca hacer `git commit`**, `git push`, despliegues a producción ni publicar cambios hasta que el usuario dé la orden explícita.
2. **Seguridad y secretos:** Nunca subir llaves, tokens, credenciales ni archivos `.env*` al repositorio ni a la web.
3. **Revisión estricta de dependencias:** Nunca instalar paquetes ni ejecutar `npm install` / `pnpm install` a ciegas. Antes de instalar o actualizar cualquier dependencia, revisar `package.json`, el lockfile y qué paquetes se están agregando o modificando.
4. **Flujo profesional de Git:**
   - Nunca trabajar ni hacer commits directo en `main` sin orden explícita; crear ramas por tarea (`feat/...`, `fix/...`, `style/...`, `docs/...`). Actualmente trabajando en `feat/ui-polish-and-validation`.
   - **Nunca ejecutar `git commit` sin instrucción explícita del usuario.** Cuando el usuario autorice commitear, hacer **commits atómicos** (un cambio lógico por commit, nunca todo junto) y documentarlos usando **Conventional Commits** (`tipo(alcance): descripción corta`).
5. **Identidad de diseño y rendimiento:**
   - Paleta principal: fondo oscuro `#141314`, superficies `#191819` / `#1c1b1c`, acento `#e6d4be`, texto `#eeeeee` / `#ffffff` (y fondo claro editorial `#f4f3ef` en páginas como `/servicios` manteniendo `<FooterSection />` oscuro).
   - Usar esquinas rectas de 90° (`rounded-none`, sin píldoras `rounded-full`) en botones y etiquetas.
   - Cuidar rendimiento 60fps: en animaciones usar solo propiedades de compositor GPU (`transform`, `opacity`), evitar `filter`/`shadowBlur` costosos y evitar re-renders innecesarios sobre los canvas ASCII.
   - Ver más detalles en `docs/LOCAL_WORKFLOW.md`.
